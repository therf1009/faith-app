// Accounts and sessions. Passwords are stored as scrypt hashes and session tokens as
// digests, so a copy of the database signs nobody in. Nothing here writes to a log.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const derive = promisify(scrypt)
const MINUTE = 60_000
const COST = { N: 131072, r: 8, p: 1, length: 64, maxmem: 256 * 1024 * 1024 }
export const PASSWORD = { min: 12, max: 128 }

/** An error the visitor may read. `field` names the input it belongs to. */
export class Refusal extends Error {
  constructor(status, message, { field, wait } = {}) {
    super(message)
    Object.assign(this, { status, field, wait })
  }
}

const digest = token => createHash('sha256').update(token).digest('hex')
const normalEmail = text => text.normalize('NFC').trim().toLowerCase()
/** The same accented letter is typed differently on macOS and Windows. */
const normalPassword = text => text.normalize('NFKC')

async function hash(password, { N, r, p, length, maxmem }) {
  const salt = randomBytes(16)
  const key = await derive(normalPassword(password), salt, length, { N, r, p, maxmem })
  return ['scrypt', N, r, p, salt.toString('base64url'), key.toString('base64url')].join('$')
}
async function verify(password, stored) {
  const [, N, r, p, salt, key] = stored.split('$')
  const expected = Buffer.from(key, 'base64url')
  const found = await derive(normalPassword(password), Buffer.from(salt, 'base64url'), expected.length, { N: Number(N), r: Number(r), p: Number(p), maxmem: COST.maxmem })
  return timingSafeEqual(found, expected)
}

/** Each hash takes 128 MB for a moment, so only a few run at once and only some may wait. */
function gate(active, waiting) {
  let running = 0
  const queue = []
  return async work => {
    if (running >= active) {
      if (queue.length >= waiting) throw new Refusal(503, 'Too many people are signing in right now. Try again in a moment.', { wait: 5 })
      await new Promise(go => queue.push(go))
    } else running++
    try {
      return await work()
    } finally {
      // The place passes straight to the next in line.
      const next = queue.shift()
      if (next) next()
      else running--
    }
  }
}

/** Counts attempts in memory. One running app is the only one that counts them. */
function limiter(max, span, now) {
  const seen = new Map()
  return {
    take(key) {
      const at = now()
      if (seen.size >= 10_000) for (const [k, v] of seen) if (v.until <= at || seen.size >= 10_000) seen.delete(k)
      let entry = seen.get(key)
      if (!entry || entry.until <= at) seen.set(key, (entry = { count: 0, until: at + span }))
      if (++entry.count <= max) return
      const wait = Math.ceil((entry.until - at) / 1000)
      throw new Refusal(429, `Too many attempts. Try again in ${Math.ceil(wait / 60)} minute${wait > 60 ? 's' : ''}.`, { wait })
    },
    clear: key => seen.delete(key),
  }
}

function credentials(data, registering = false) {
  const allowed = registering ? ['email', 'password', 'role'] : ['email', 'password']
  const wrong = !data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).some(k => !allowed.includes(k))
  if (wrong || typeof data.email !== 'string' || typeof data.password !== 'string') throw new Refusal(400, 'Send an email and a password.')
  return { email: normalEmail(data.email), password: data.password }
}

export function createAuth(storage, { now = Date.now, cost = {}, sessionMs = 7 * 24 * 60 * MINUTE, limits = {} } = {}) {
  const price = { ...COST, ...cost }
  const slot = gate(2, 12)
  const { login = 10, loginPerEmail = 60, loginPerAddress = 60, register = 20 } = limits
  const tries = {
    pair: limiter(login, 15 * MINUTE, now),
    email: limiter(loginPerEmail, 15 * MINUTE, now),
    address: limiter(loginPerAddress, 15 * MINUTE, now),
    register: limiter(register, 60 * MINUTE, now),
  }
  // An unknown address costs as much time as a wrong password.
  const nobody = hash(randomBytes(24).toString('base64url'), price)
  nobody.catch(() => {})

  /** Always a new token, and the one the browser had before stops working. */
  function start(user, old) {
    if (old) storage.dropSession(digest(old))
    const token = randomBytes(32).toString('base64url')
    const expiresAt = now() + sessionMs
    storage.addSession(digest(token), user.id, expiresAt)
    return { token, seconds: Math.floor(sessionMs / 1000), account: { email: user.email, expiresAt } }
  }

  return {
    async register(data, { address, token }) {
      const { email, password } = credentials(data, true)
      const { role = 'explorer' } = data
      if (!['explorer', 'creator'].includes(role)) throw new Refusal(400, 'Choose a creator or explorer account.')
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Refusal(400, 'Enter an email address, such as name@example.com.', { field: 'email' })
      const length = [...password].length
      if (length < PASSWORD.min) throw new Refusal(400, `Use at least ${PASSWORD.min} characters.`, { field: 'password' })
      if (length > PASSWORD.max) throw new Refusal(400, `Use at most ${PASSWORD.max} characters.`, { field: 'password' })
      if (normalPassword(password).toLowerCase() === email) throw new Refusal(400, 'Choose a password that is not your email address.', { field: 'password' })
      tries.register.take(address)
      const taken = () => new Refusal(409, 'This email already has an account. Sign in instead.', { field: 'email' })
      if (storage.user(email)) throw taken()
      const user = storage.addUser(email, await slot(() => hash(password, price)), role)
      if (!user) throw taken()
      return start(user, token)
    },

    async login(data, { address, token }) {
      const { email, password } = credentials(data)
      const pair = address + ' ' + email
      tries.address.take(address)
      tries.email.take(email.slice(0, 254))
      tries.pair.take(pair.slice(0, 320))
      const user = storage.user(email)
      // Only a sign-in credential can start a session. Walkthrough fixtures
      // have no such credential and take the ordinary unknown-address path.
      const enabled = user?.password_hash?.startsWith('scrypt$')
      const stored = enabled ? user.password_hash : await nobody
      const right = [...password].length <= PASSWORD.max && await slot(() => verify(password, stored))
      if (!enabled || !right) throw new Refusal(401, 'The email or the password is not right.')
      tries.pair.clear(pair.slice(0, 320))
      return start(user, token)
    },

    owner: token => token && storage.session(digest(token))?.id,
    account(token) {
      const found = token && storage.session(digest(token))
      return found ? { email: found.email, expiresAt: found.expires_at } : null
    },
    logout: token => { if (token) storage.dropSession(digest(token)) },
  }
}
