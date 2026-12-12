import { clamp } from './basics.js'
import { EMPTY, choices, pick, range } from './directory.js'
import * as views from './views.js'

/**
 * Sign-in, the directory and the review, all in ordinary HTML. The 3D map is loaded by
 * unfold(), the first time somebody opens the islands. Everything else works without it.
 */

const $ = selector => document.querySelector(selector)
const ui = $('#ui')

/** Everything that belongs to one person. Signing out replaces all of it. */
const blank = () => ({
  user: null, people: null, choices: null, stage: 'start', id: null, step: 0,
  result: null, pick: null, reviewed: false, pending: false, leaving: false, error: null, retry: null, news: null,
  filters: { ...EMPTY, sort: 'name' }, more: false, place: { y: 0, key: null },
  look: { level: 0, region: null, id: null }, island: null, from: '#list',
  registration: false, notice: null,
})
let state = blank()
let sequence = 0
let controller = null
/** The map, from openMap() in map.js, once it has been opened. */
let isle = null

const person = () => state.people?.find(p => p.id === state.id)
const creatorOpen = () => state.stage === 'profile' || state.stage === 'inside'

/* ---------------------------------------------------------------- requests */

/** The header cannot be sent by a page from another site. */
async function send(path, body, signal = AbortSignal.timeout(20000)) {
  const res = await fetch(path, { signal, credentials: 'same-origin', ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-FAITH-Request': '1' }, body: JSON.stringify(body) }) })
  return { status: res.status, ok: res.ok, data: await res.json() }
}

/** One private request at a time. A newer one, or signing out, makes the older one irrelevant. */
async function request(path, body) {
  const seq = ++sequence
  controller?.abort()
  const mine = (controller = new AbortController())
  const timer = setTimeout(() => mine.abort(), 12000)
  Object.assign(state, { pending: true, error: null })
  paint()
  try {
    const { status, ok, data } = await send(path, body, mine.signal)
    if (seq !== sequence) return null
    if (status === 401) return signedOut('Your session has ended. Sign in again.', data.registration)
    if (!ok) throw new Error(data.error)
    state.pending = false
    return data
  } catch {
    if (seq !== sequence) return null
    Object.assign(state, { pending: false, error: 'That did not go through. Check the connection to FAITH.' })
    paint()
    return null
  } finally {
    clearTimeout(timer)
  }
}

function cancel() {
  sequence++
  controller?.abort()
  Object.assign(state, { pending: false, error: null, retry: null })
}

/* ---------------------------------------------------------------- session */

let expiry = 0
let newsTimer = 0

function wipe() {
  cancel()
  clearTimeout(expiry)
  clearTimeout(newsTimer)
  const info = $('#info')
  if (info.open) info.close()
  info.replaceChildren()
  hint.hidden = true
  hint.textContent = $('#status').textContent = ''
  isle?.close()
  isle = null
  state = blank()
}

function signedOut(notice = null, registration = state.registration) {
  wipe()
  Object.assign(state, { notice, registration: Boolean(registration) })
  route('#signin')
  return null
}

async function enter(account, hash = '#list') {
  wipe()
  state.user = account
  watch()
  history.replaceState(null, '', hash)
  await load()
}

async function load() {
  state.stage = 'loading'
  const people = await request('/api/cases')
  if (!people) return
  state.people = people
  state.choices = choices(people)
  route(location.hash)
}

/** Asks again who is signed in: at expiry, and whenever the page comes back into view. */
async function verify() {
  if (!state.user) return
  const before = state.user
  const { status, data } = await send('/api/auth/me').catch(() => ({}))
  if (state.user !== before) return
  if (status === 401) signedOut('Your session has ended. Sign in again.', data.registration)
  else if (status === 200 && data.email !== before.email) await enter(data)
  else if (status === 200) {
    state.user = data
    watch()
  }
}
function watch() {
  clearTimeout(expiry)
  expiry = setTimeout(verify, clamp(state.user.expiresAt - Date.now() + 1000, 30000, 2 ** 31 - 1))
}

/** Who is here decides what is loaded, so this comes before anything else. */
async function begin() {
  wipe()
  paint()
  const { status, data } = await send('/api/auth/me').catch(() => ({}))
  if (status === 200) return enter(data, location.hash || '#list')
  if (status === 401) {
    state.registration = data.registration
    return route(location.hash, false)
  }
  Object.assign(state, { stage: 'failed' })
  paint()
}

async function leave() {
  if (state.leaving) return
  cancel()
  state.leaving = true
  paint()
  const { ok } = await send('/api/auth/logout', {}).catch(() => ({}))
  if (ok) return signedOut()
  Object.assign(state, { leaving: false, error: 'You are still signed in, because FAITH did not answer.', retry: leave })
  paint()
}

/* ---------------------------------------------------------------- sign-in form */

const invalid = (input, yes) => (yes ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid'))
function mark(field, text) {
  $(`#${field}-error`).textContent = text
  invalid($('#' + field), text)
}

/** The form is never drawn again while it is being filled in, so a mistake costs no typing. */
async function enrol(form) {
  if (form.ariaBusy === 'true') return
  const fresh = state.stage === 'create'
  const email = form.elements.email.value.trim()
  const password = form.elements.password.value
  const problems = {
    email: !email ? 'Enter your email.' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Enter an email address, such as name@example.com.' : '',
    password: !password ? (fresh ? 'Choose a password.' : 'Enter your password.') : fresh && [...password].length < views.PASSWORD_MIN ? `Use at least ${views.PASSWORD_MIN} characters.` : '',
  }
  $('#auth-error').textContent = ''
  for (const [field, text] of Object.entries(problems)) mark(field, text)
  const first = Object.keys(problems).find(k => problems[k])
  if (first) return form.elements[first].focus()

  const label = form.querySelector('[type="submit"] span')
  const before = label.textContent
  form.ariaBusy = 'true'
  label.textContent = fresh ? 'Creating account' : 'Signing in'
  const { ok, data } = await send(form.getAttribute('action'), { email, password }).catch(() => ({}))
  // The visitor may have moved on to the other form while waiting.
  if (ok) return enter(data)
  if (!form.isConnected) return
  form.ariaBusy = 'false'
  label.textContent = before
  if (data?.field) {
    mark(data.field, data.error)
    form.elements[data.field].focus()
  } else {
    $('#auth-error').textContent = data?.error ?? 'FAITH did not answer. Check the connection and try again.'
    form.elements.password.focus()
  }
}

/* ---------------------------------------------------------------- review */

/** Nothing on screen changes until the new analysis has arrived. */
async function analyze(changes = {}) {
  const before = state.result
  const { promotion = 'exclude', prompt = 'keep' } = before?.rules ?? {}
  const data = await request('/api/analyze', {
    id: state.id, consent: true, decisions: { promotion, prompt }, excludeGenerated: before?.excludeGenerated ?? true, ...changes,
  })
  if (!data) {
    if (state.error) {
      state.retry = before ? () => analyze(changes) : ACTIONS.start
      paint()
    }
    return null
  }
  state.retry = null
  const changed = before && JSON.stringify(before) !== JSON.stringify(data)
  state.result = data
  if (!before) state.pick = data.suggested
  if (changed) {
    const signed = state.reviewed
    state.reviewed = false
    if (changes.decisions) state.pick = data.suggested
    const score = views.change(before) === views.change(data) ? `Comments per post: still ${views.change(data)}` : `Comments per post: ${views.change(before)} → ${views.change(data)}`
    tell(score + (signed ? '. Sign off again' : ''))
  }
  paint()
  return data
}

function tell(text) {
  state.news = text
  $('#status').textContent = text
  clearTimeout(newsTimer)
  newsTimer = setTimeout(() => {
    state.news = null
    paint()
  }, 4000)
}

/** Leaving a creator discards everything that was decided there. */
function forget() {
  cancel()
  clearTimeout(newsTimer)
  Object.assign(state, { id: null, result: null, pick: null, reviewed: false, news: null, step: 0 })
}

/* ---------------------------------------------------------------- islands */

/** Loads the 3D code on request. Whoever goes elsewhere meanwhile is not called back. */
async function unfold() {
  if (isle || state.island === 'loading') return
  const mine = state
  mine.island = 'loading'
  paint()
  try {
    const { openIsland } = await import('./island.js')
    const opened = await openIsland({ people: mine.people, visit, lost })
    if (mine !== state) return opened.close()
    isle = opened
    mine.island = 'ready'
  } catch (error) {
    mine.island = error.constructor.name === 'NoWebGL' ? 'none' : 'failed'
    if (mine !== state) return
  }
  if (state.stage !== 'map') return
  paint()
  if (document.activeElement === document.body) ui.querySelector('h1')?.focus({ preventScroll: true })
}

/** The graphics card dropped the map. The rest of the page goes on. */
function lost() {
  isle.close()
  isle = null
  state.island = 'failed'
  if (state.stage === 'map') paint()
}

/** Where `#map/region/creator` is on the map. Unknown parts lead to the place above them. */
function spot(region, id) {
  const who = state.people.find(p => p.id === id && p.region)
  const at = who?.region ?? state.people.find(p => p.region === region)?.region ?? null
  return { level: who ? 2 : at ? 1 : 0, region: at, id: who?.id ?? null }
}

/* ---------------------------------------------------------------- routes */

const steps = views.STEPS.map(s => s.id)
const address = () => (state.stage === 'inside' ? `#${state.id}/${steps[state.step]}` : state.stage === 'profile' ? '#' + state.id : state.stage === 'map' ? ['#map', state.look.region, state.look.id].filter(Boolean).join('/') : '#' + state.stage)

function route(hash, moveFocus = true) {
  const [id, step, third] = hash.replace(/^#/, '').split('/')
  const last = state.stage
  const before = address()
  if (last === 'list') state.place = { y: scrollY, key: 'row-' + id }
  if (!state.user) {
    state.stage = id === 'create' && state.registration ? 'create' : 'signin'
    if (last === 'signin' || last === 'create') state.notice = null
  }
  else if (!state.people) return
  else if (id === 'map' || !state.people.some(p => p.id === id)) {
    if (state.id) forget()
    state.stage = id === 'map' ? 'map' : 'list'
    if (id === 'map') state.look = spot(step, third)
  } else {
    if (id !== state.id) {
      forget()
      state.id = id
      // The way back leads to the list or to the place on the map this person was opened from.
      state.from = last === 'map' ? before : '#list'
    }
    // The plan needs a choice that both people signed off.
    const n = steps.indexOf(step)
    const allowed = n < 4 || (state.reviewed && state.pick !== null)
    state.stage = state.result && n >= 0 ? 'inside' : 'profile'
    if (state.stage === 'inside') state.step = allowed ? n : 3
  }
  if (address() !== location.hash) history.replaceState(null, '', address())
  if (state.stage === 'map' && !isle) unfold()
  paint()
  const back = state.stage === 'list' && last !== 'list' && last !== 'loading'
  const row = back && state.place.key && $(`[data-key="${CSS.escape(state.place.key)}"]`)
  if (moveFocus || row) (row || (state.user ? $('#view h1') : $('#email')))?.focus({ preventScroll: true })
  if (address() !== painted) scrollTo(0, back ? state.place.y : 0)
  painted = address()
}
let painted = ''

const visit = hash => {
  if (location.hash === hash) route(hash)
  else location.hash = hash
}

/* ---------------------------------------------------------------- page */

let held = null
const drawn = new WeakMap()
const replace = (node, html) => {
  if (drawn.get(node) === html) return
  const focused = document.activeElement
  if (node.contains(focused)) held = focused.closest('[data-key]')?.dataset.key ?? null
  node.innerHTML = html
  drawn.set(node, html)
  // A control is disabled while its request runs, so its focus is held until it returns.
  if (held && document.activeElement === document.body) node.querySelector(`[data-key="${CSS.escape(held)}"]:not(:disabled)`)?.focus({ preventScroll: true })
}

const TITLES = { start: 'Opening', failed: 'No answer', loading: 'Creators', signin: 'Sign in', create: 'Create account', list: 'Creators', map: 'Islands' }

function body() {
  if (state.stage === 'start') return views.loading('Opening FAITH')
  if (state.stage === 'failed') return views.failed('FAITH did not answer. Check that it is running.')
  if (state.stage === 'loading') return state.error ? views.failed(state.error) : views.loading('Loading creators')
  if (!state.user) return views.sign(state)
  if (state.stage === 'list') return views.list(state)
  if (state.stage === 'map') return isle ? isle.view(state.look) : views.islands(state.island)
  if (state.stage === 'profile') return views.profile(state, person())
  return views[steps[state.step]](state, person())
}

function paint() {
  document.body.dataset.stage = state.stage
  document.body.dataset.step = state.stage === 'inside' ? steps[state.step] : ''
  const key = [state.stage, state.id, state.step, ...(state.stage === 'map' ? Object.values(state.look) : [])].join()
  const main = $('#view')
  if (main.dataset.view !== key) held = null
  main.classList.toggle('same', main.dataset.view === key)
  main.dataset.view = key
  replace($('#bar'), views.bar(state))
  replace($('#pill'), state.stage === 'loading' ? '' : views.pill(state, creatorOpen() ? person() : null))
  replace(main, body())
  if (state.stage === 'list') refresh()
  if (state.stage === 'map') isle?.show(state.look)
  else isle?.hide()
  const who = creatorOpen() ? person().name : state.stage === 'map' && state.look.level && `${state.people.find(p => p.id === state.look.id)?.name ?? views.regionName(state.look.region)}, Islands`
  document.title = (state.stage === 'inside' ? `${views.STEPS[state.step].label}, ${who}` : who || TITLES[state.stage]) + ' | FAITH Engine'
}

/** Draws the rows, the count and the active filters. The form itself stays as it is. */
function refresh() {
  const { filters: f, people, choices: c } = state
  const { low, high, error, field } = range(f)
  const found = pick(people, f, f.sort)
  const items = [
    f.query.trim() && ['query', `“${f.query.trim()}”`], f.platform && ['platform', f.platform], f.region && ['region', views.regionName(f.region)], f.city && ['city', f.city],
    low !== null && ['min', `From ${views.num(low)} followers`], high !== null && ['max', `Up to ${views.num(high)} followers`],
    f.quality && ['quality', 'Default result: ' + f.quality], f.traffic && ['traffic', 'Traffic needs review'],
  ].filter(Boolean)
  replace($('#found'), views.found(found))
  replace($('#active'), views.active(items))
  const total = views.many(people.length, 'creator')
  const text = found.length === people.length ? total : `${found.length} of ${total}`
  if ($('#count').textContent !== text) $('#count').textContent = text
  if ($('#range-error').textContent !== (error ?? '')) $('#range-error').textContent = error ?? ''
  for (const id of ['min', 'max']) invalid($('#f-' + id), error && (field === id || field === 'both'))
  // On a phone the menus are folded away, so the button says how many of them are in use.
  const inside = items.filter(([key]) => key !== 'query').length
  $('.more-button').textContent = inside ? `Filters (${inside})` : 'Filters'
}

/** Changes the filters from outside the form, which is then drawn again. */
function refilter(changes) {
  Object.assign(state.filters, changes)
  // What was typed or chosen since is only in the fields, so the form is always drawn afresh.
  drawn.delete($('#view'))
  paint()
  if (!document.activeElement || document.activeElement === document.body) ui.querySelector('h1').focus({ preventScroll: true })
}

/* ---------------------------------------------------------------- actions */

const ACTIONS = {
  step: arg => visit(`#${state.id}/${steps[arg]}`),
  async start() {
    const id = state.id
    if ((state.result || await analyze()) && state.id === id) visit(`#${id}/${steps[0]}`)
  },
  visit: hash => visit('#' + hash),
  zoom: way => isle?.zoom(way),
  unfold,
  /** Straight from an island to the analysis. The profile shows the progress, and any problem. */
  async analysis(id) {
    history.pushState(null, '', '#' + id)
    route('#' + id)
    await ACTIONS.start()
  },
  rule: (group, value) => analyze({ decisions: { promotion: state.result.rules.promotion, prompt: state.result.rules.prompt, [group]: value } }),
  defaults: () => analyze({ decisions: {} }),
  pick(i) {
    state.pick = Number(i)
    state.reviewed = false
    paint()
  },
  // The brief is only printed if a fresh analysis still matches what was signed off.
  async print() {
    const signed = JSON.stringify(state.result)
    const data = await analyze()
    if (data && state.reviewed && JSON.stringify(data) === signed) print()
  },
  retry: () => (state.stage === 'failed' ? begin() : state.stage === 'loading' ? load() : state.retry?.()),
  help: () => modal(views.help()),
  formula: () => modal(views.formula(state.result)),
  close: () => $('#info').close(),
  signout: leave,
  drop: key => refilter({ [key]: EMPTY[key] }),
  clear: () => refilter({ ...EMPTY }),
  more() {
    state.more = !state.more
    $('#more').classList.toggle('open', state.more)
    $('.more-button').ariaExpanded = String(state.more)
  },
  peek() {
    const input = $('#password')
    const shown = input.type === 'password'
    input.type = shown ? 'text' : 'password'
    const button = $('[data-do="peek"]')
    button.textContent = shown ? 'Hide' : 'Show'
    button.ariaLabel = shown ? 'Hide password' : 'Show password'
    button.ariaPressed = String(shown)
  },
}

function modal(html) {
  const info = $('#info')
  info.innerHTML = html
  info.showModal()
}

document.addEventListener('click', event => {
  const button = event.target.closest('[data-do]')
  if (!button || button.disabled) {
    if (event.target === $('#info')) $('#info').close()
    return
  }
  const [name, ...args] = button.dataset.do.split(':')
  ACTIONS[name](...args)
})
document.addEventListener('submit', event => {
  event.preventDefault()
  if (event.target.id === 'auth') enrol(event.target)
  // The results are already up to date. On a phone this puts the keyboard away.
  if (event.target.id === 'filters') document.activeElement.blur()
})
ui.addEventListener('input', ({ target }) => {
  if (target.form?.id === 'auth') {
    if (target.hasAttribute('aria-invalid')) mark(target.id, '')
    return
  }
  if (!(target.name in state.filters) || state.stage !== 'list') return
  state.filters[target.name] = target.type === 'checkbox' ? target.checked : target.value
  refresh()
})
ui.addEventListener('change', ({ target }) => {
  if (target.id === 'signed') {
    state.reviewed = target.checked
    paint()
  } else if (target.id === 'generated') {
    const excludeGenerated = target.checked
    target.checked = state.result.excludeGenerated
    analyze({ excludeGenerated })
  }
})
/** Shortcuts exist only in the signed-in pages and never while something is being typed. */
document.addEventListener('keydown', event => {
  if (!state.user || $('#info').open || event.ctrlKey || event.metaKey || event.altKey || event.target.closest('input, select, textarea')) return
  if (event.key === '/' && state.stage === 'list') {
    event.preventDefault()
    $('#query').focus()
  }
  if (event.key === 'Escape' && creatorOpen()) visit(state.from)
})

addEventListener('hashchange', () => {
  hint.hidden = true
  if (!['start', 'failed', 'loading'].includes(state.stage)) route(location.hash)
})
// A page that the browser kept in memory is hidden until its session has been checked.
addEventListener('pagehide', () => { if (state.user) ui.hidden = true })
addEventListener('pageshow', async ({ persisted }) => {
  if (persisted) await verify()
  ui.hidden = false
})
document.addEventListener('visibilitychange', () => { if (!document.hidden) verify() })
history.scrollRestoration = 'manual'

/* ---------------------------------------------------------------- chart tips */

const hint = $('#tip')
/** Every mark of a chart says what it stands for, under a mouse, a finger or a pen. */
function explain(event) {
  const mark = event.target.closest?.('[data-tip]')
  hint.hidden = !mark
  if (!mark) return
  hint.textContent = mark.dataset.tip
  hint.style.translate = `${clamp(event.clientX - hint.offsetWidth / 2, 8, innerWidth - hint.offsetWidth - 8)}px ${event.clientY > hint.offsetHeight + 30 ? event.clientY - hint.offsetHeight - 18 : event.clientY + 22}px`
}
addEventListener('pointermove', explain)
addEventListener('pointerdown', explain)
addEventListener('scroll', () => { hint.hidden = true }, { passive: true })

begin()
