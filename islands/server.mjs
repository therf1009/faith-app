// The product server: sign-in, the directory, the feed, the real channel and the shared analysis.
// No packages. Everything it remembers is in the data folder, see storage.mjs.
import { readFile, readdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { extname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { analyze } from '../engine.mjs'
import { Refusal, createAuth } from './auth.mjs'
import { feed } from './feed.mjs'
import { openStorage } from './storage.mjs'
import { providerStatus } from './providers.mjs'
import { staticAssets } from './assets.mjs'

const ROOT = new URL('./public/', import.meta.url)
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' }
const KEYS = new Set(['id', 'consent', 'decisions', 'excludeGenerated'])
const LIMIT = 4096

// Only files that exist at startup are served, so a crafted path reaches nothing else.
const files = new Map()
for (const entry of await readdir(ROOT, { recursive: true })) {
  const path = entry.replaceAll('\\', '/')
  if (TYPES[extname(path)]) files.set('/' + path, path)
}
files.set('/', 'index.html')
// Only these deliberately fictional files may be downloaded as JSON.
const replyExamples = new Set(['reply-example.json', 'reply-disclosure-example.json','topic-example.json'])
for (const name of replyExamples) files.set('/'+name, name)

/** A picture named after a creator in public/faces is shown as their photo. */
function pictured(p) {
  const photo = ['jpg', 'png', 'webp'].map(type => `/faces/${p.id}.${type}`).find(path => files.has(path))
  return photo ? { ...p, photo } : p
}

const HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
}

const loopback = name => /^(localhost|127(\.\d{1,3}){3}|\[?::1\]?|::ffff:127(\.\d{1,3}){3})$/i.test(name ?? '')
/** Keep the accepted body bounded. Drain a small overrun before sending 413,
 * so a socket close cannot overtake the response on a still-running upload.
 * Never allocate or wait for an arbitrarily large body. */
async function read(req, limit = LIMIT) {
  const declared = Number(req.headers['content-length'])
  const drainLimit = limit + 64 * 1024
  if (declared > drainLimit) return null
  const parts = []
  let size = 0
  for await (const part of req.iterator({ destroyOnReturn: false })) {
    size += part.length
    if (size > drainLimit) return null
    if (size <= limit && !(declared > limit)) parts.push(part)
  }
  return size > limit ? null : Buffer.concat(parts).toString('utf8')
}

/**
 * Without `origin` the app is for this computer only: plain HTTP on a loopback address.
 * With `origin` it is a deployment behind HTTPS, and only pages from there may send data.
 * The other options are for tests.
 */
export function createApp({ dataDir, origin = null, registration = null, trustProxy = false, seedDir, now, providers = providerStatus(), fictionalOnly = false, temporary = false, ...options } = {}) {
  // The self-contained fictional walkthrough has no historical module or
  // research files. Even in the full checkout its startup must not read them.
  const history = !fictionalOnly && existsSync(new URL('./real.mjs', import.meta.url))
    ? () => import('./real.mjs') : null
  const storage = openStorage({ dir: dataDir, seedDir, now })
  const { studio } = storage.workspace
  // Only process a request the owner submitted. Each stage commits before
  // yielding to HTTP. No timer, third-party worker or scheduled account scans.
  const queue = new Set()
  let turn
  function resume(user) {
    queue.add(user)
    if (!turn) turn = setImmediate(drain)
  }
  function drain() {
    turn = null
    const user = queue.values().next().value
    queue.delete(user)
    try {
      if (studio.advance(user)?.state === 'preparing') queue.add(user)
    } catch {
      // A transient storage failure leaves the last committed stage resumable.
      console.warn('An island request was interrupted. Open Creator tools to resume.')
    }
    if (queue.size) turn = setImmediate(drain)
  }
  const assets = staticAssets(ROOT)
  const auth = createAuth(storage, { now, ...options })
  const secure = Boolean(origin?.startsWith('https:'))
  // The prefix makes browsers refuse this cookie unless it is Secure and tied to one host.
  const cookie = secure ? '__Host-faith' : temporary ? 'faith-demo' : 'faith'
  const headers = secure ? { ...HEADERS, 'Strict-Transport-Security': 'max-age=31536000' } : HEADERS

  const local = req => loopback(req.socket.remoteAddress) && loopback(req.headers.host?.replace(/:\d+$/, ''))
  /** A foreign name that points at this computer is refused, and so is a page from elsewhere. */
  const trusted = req => Boolean(origin) || local(req)
  const sameOrigin = req => req.headers.origin === (origin ?? 'http://' + req.headers.host) && req.headers['x-faith-request'] === '1'
  const open = req => registration ?? (!origin && local(req))
  const tokenOf = req => req.headers.cookie?.split(';').map(c => c.trim()).find(c => c.startsWith(cookie + '='))?.slice(cookie.length + 1)
  const addressOf = req => (trustProxy && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress
  const bake = (token, seconds) => `${cookie}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${seconds}${secure ? '; Secure' : ''}`

  async function api(req, route, json) {
    const token = tokenOf(req)
    const signIn = () => json(401, { error: 'Sign in to continue.', registration: open(req), ...(temporary ? {temporary} : {}) })
    if (!trusted(req)) return json(403, { error: 'Open FAITH from its own address.' })

    if (req.method === 'GET') {
      if (['/api/studio','/api/studio/example','/api/collab'].includes(route)) {
        const user = auth.owner(token)
        if (!user) return signIn()
        if (route === '/api/studio/example') return json(200,studio.example(user),
          {'Content-Disposition':'attachment; filename="faith-topics.json"'})
        return json(200,route === '/api/collab' ? studio.collab(user) : studio.read(user))
      }
      if (route === '/api/forum') {
        const user = auth.owner(token)
        const query = new URLSearchParams(req.url.slice(route.length))
        return user ? json(200, storage.forum.list(user, query)) : signIn()
      }
      if (route === '/api/members') {
        const user = auth.owner(token)
        const query = new URLSearchParams(req.url.slice(route.length))
        return user ? json(200, storage.workspace.members.list(user, query)) : signIn()
      }
      if (route === '/api/workspace') {
        const user = auth.owner(token)
        return user ? json(200, { ...storage.workspace.read(user), providers }) : signIn()
      }
      const report = history && route.startsWith('/api/channel/') ? route.slice('/api/channel/'.length) : null
      const reports = report ? (await history()).reports : null
      if (!['/api/auth/me', '/api/cases', '/api/feed'].includes(route) && !(report && Object.hasOwn(reports, report))) return json(404, { error: 'Not found.' })
      const account = auth.account(token)
      if (!account) return signIn()
      if (temporary && route === '/api/auth/me') return json(200, { ...account, temporary })
      if (report) return json(200, reports[report])
      if (route === '/api/feed') return json(200, feed)
      // The real channel stands beside the invented creators. It is not in the database or the engine.
      if (route !== '/api/cases') return json(200, account)
      const extra = history ? (await history()).real : []
      return json(200, [...storage.directory(), ...extra].map(pictured))
    }

    const known = ['/api/auth/register', '/api/auth/login', '/api/auth/logout', '/api/analyze', '/api/workspace', '/api/workspace/review', '/api/members/follow', '/api/forum','/api/studio','/api/collab']
    if (req.method !== 'POST' || !known.includes(route)) return json(404, { error: 'Not found.' })
    if (!route.startsWith('/api/auth/') && !auth.owner(token)) return signIn()
    if (!sameOrigin(req)) return json(403, { error: 'Open FAITH from its own address.' })
    if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') return json(415, { error: 'Send JSON.' })
    const text = await read(req, route === '/api/workspace' ? 1024 * 1024 : route === '/api/studio' ? 32768 : LIMIT)
    if (text === null) return json(413, { error: 'That is too much data.' }, { Connection: 'close' })

    if (route === '/api/auth/logout') {
      auth.logout(token)
      return json(200, { ok: true, registration: open(req) }, { 'Set-Cookie': bake('', 0) })
    }
    let data
    try { data = JSON.parse(text) } catch { return json(400, { error: 'Invalid JSON.' }) }
    // Re-check the session after the request body arrives. It may have expired
    // or been revoked while the upload was in flight.
    if (route === '/api/studio' || route === '/api/collab') {
      const user = auth.owner(token)
      if (!user) return signIn()
      if (route === '/api/collab') return json(200,studio.collab(user,data))
      const result = studio.change(user,data)
      if (data.action === 'prepare') resume(user)
      return json(200,result)
    }
    if (route === '/api/forum') {
      const user = auth.owner(token)
      return user ? json(200, storage.forum.change(user, data)) : signIn()
    }
    if (route === '/api/members/follow') {
      const user = auth.owner(token)
      return user ? json(200, storage.workspace.members.follow(user, data)) : signIn()
    }
    if (route === '/api/workspace' || route === '/api/workspace/review') {
      const user = auth.owner(token)
      if (!user) return signIn()
      if (route === '/api/workspace/review') return json(200, storage.workspace.review(user, data))
      return json(200, { ...storage.workspace.update(user, data), providers })
    }
    if (route === '/api/analyze') return analysis(data, json)
    if (route === '/api/auth/register' && !open(req)) return json(403, { error: 'New accounts are closed here.' })
    const work = route === '/api/auth/register' ? auth.register : auth.login
    const session = await work(data, { address: addressOf(req), token })
    return json(route === '/api/auth/register' ? 201 : 200, session.account, { 'Set-Cookie': bake(session.token, session.seconds) })
  }

  function analysis(data, json) {
    if (!data || typeof data !== 'object' || Object.keys(data).some(k => !KEYS.has(k))) return json(400, { error: 'Only fictional cases and review decisions are supported.' })
    const profile = typeof data.id === 'string' ? storage.profile(data.id) : null
    let result
    // What the engine refuses is about the controls that were sent, so its reason is shown.
    try { result = analyze(data, profile ? [profile] : []) } catch (error) { return json(400, { error: error.message }) }
    return json(200, result)
  }

  const server = createServer(async (req, res) => {
    const json = (status, data, more) => {
      res.writeHead(status, { ...headers, ...more, 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify(data))
    }
    const route = req.url.split('?')[0]
    try {
      if (route.startsWith('/api/')) return await api(req, route, json)
      if (history && req.method === 'GET' && route.startsWith('/reports/')) {
        if (!trusted(req)) return json(403, { error: 'Open FAITH from its own address.' })
        const { papers } = await history()
        if (!papers.has(route)) return json(404, { error: 'Not found.' })
        if (!auth.account(tokenOf(req))) return json(401, { error: 'Sign in to continue.' })
        res.writeHead(200, { ...headers, 'Content-Type': 'application/pdf' })
        return res.end(await readFile(papers.get(route)))
      }
      if (!['GET', 'HEAD'].includes(req.method) || !files.has(route)) return json(404, { error: 'Not found.' })
      const path = files.get(route)
      const type = replyExamples.has(path) ? 'application/json' : TYPES[extname(path)]
      return await assets(req, res, path, type, headers)
    } catch (error) {
      if (res.headersSent) return res.destroy()
      if (error instanceof Refusal) return json(error.status, { error: error.message, field: error.field }, error.wait ? { 'Retry-After': error.wait } : {})
      console.error(`${req.method} ${files.has(route) ? route : 'request'} failed: ${error.code ?? 'server error'}`)
      json(500, { error: 'Something went wrong on the server.' })
    }
  })
  server.headersTimeout = 10_000
  server.requestTimeout = 15_000
  server.once('listening', () => studio.pending().forEach(resume))
  server.on('close', () => {
    if (turn) clearImmediate(turn)
    queue.clear()
    storage.close()
  })
  return server
}

/** Reads the environment and refuses a combination that would send passwords in the clear. */
export function settings(env = process.env) {
  const host = env.HOST || '127.0.0.1'
  let origin = null
  if (env.FAITH_ORIGIN) {
    const url = URL.canParse(env.FAITH_ORIGIN) ? new URL(env.FAITH_ORIGIN) : null
    if (!url || url.protocol !== 'https:' || url.pathname !== '/' || url.search || url.hash) throw new Error('FAITH_ORIGIN must be an https address without a path, such as https://faith.example.com.')
    origin = url.origin
  }
  if (!origin && !loopback(host)) throw new Error('Other devices can only reach FAITH over HTTPS. Set FAITH_ORIGIN to its https address, or leave HOST out to use it on this computer.')
  if (!['', 'on', 'off', undefined].includes(env.FAITH_REGISTRATION)) throw new Error('FAITH_REGISTRATION must be on or off.')
  if (!['', 'on', 'off', undefined].includes(env.FAITH_FICTIONAL_ONLY)) throw new Error('FAITH_FICTIONAL_ONLY must be on or off.')
  return {
    host, port: Number(env.PORT || 4318),
    app: {
      providers: providerStatus(env), fictionalOnly: env.FAITH_FICTIONAL_ONLY === 'on',
      origin, trustProxy: env.FAITH_TRUST_PROXY === 'on',
      registration: env.FAITH_REGISTRATION ? env.FAITH_REGISTRATION === 'on' : null,
      dataDir: env.FAITH_DATA_DIR ? resolve(env.FAITH_DATA_DIR) : undefined,
    },
  }
}

function serverUrl(server) {
  const socket = server.address()
  const host = socket.family === 'IPv6' ? '[' + socket.address + ']' : socket.address
  return 'http://' + host + ':' + socket.port
}

// A fixed delay can open an older checkout when a second server fails
// to start on the same port. Use the socket that actually bound.
export function openWhenReady(server, hash = '', open = openWindowsBrowser) {
  server.once('listening', () => {
    if (loopback(server.address()?.address)) open(serverUrl(server) + '/' + hash)
  })
}

function openWindowsBrowser(url) {
  if (process.platform !== 'win32' || process.env.FAITH_NO_BROWSER) return
  const child = spawn('explorer.exe', [url], { windowsHide:true, stdio:'ignore' })
  child.once('error', () => console.warn('Open ' + url + ' in your browser.'))
  child.unref()
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { host, port, app } = settings()
    const server = createApp(app)
    server.on('error', error => {
      console.error(error.code === 'EADDRINUSE' ? `Port ${port} is in use. Phase 3 did not start. Stop the previous FAITH window with Ctrl+C and try again, or choose another PORT.` : error.message)
      server.emit('close')
      process.exitCode = 1
    })
    if (!app.origin && process.argv.includes('--open')) openWhenReady(server)
    server.listen(port, host, () => {
      const base = app.origin ?? serverUrl(server)
      console.log(`FAITH Phase 3 · ${base}`)
      console.log(`After sign-in and profile setup, open My space > Creator tools or ${base}/#studio`)
      console.log('Stop with Ctrl+C.')
    })
    // Closing the server closes the database, so the data folder can be moved afterwards.
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => {
      server.close(() => process.exit(0))
      server.closeAllConnections()
    })
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
