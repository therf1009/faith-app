import { clamp } from './basics.js'
import * as channel from './channel.js'
import { EMPTY, choices, pick, range } from './directory.js'
import { NO_FORUM, attempt, forumPage, loadFeed } from './forum-data.js'
import * as talk from './forum.js'
import { lens } from './lens.js'
import { LOOKS } from './looks.js'
import { REGIONS } from './regions.js'
import * as views from './views.js'
import * as space from './workspace.js'
import * as studio from './studio.js'
import * as members from './members.js'
import { closePrints, showPrints } from './member-display.js'

/**
 * Sign-in, the feed, the directory, the profiles and the analysis, all in ordinary HTML. The
 * glass and the scene behind it are drawn in 3D, which unfold() loads after signing in.
 * Everything but the map works without it.
 */

const $ = selector => document.querySelector(selector)
const ui = $('#ui')

/** Everything that belongs to one person. Signing out replaces all of it. */
const blank = () => ({
  user: null, people: null, choices: null, stage: 'start', id: null, step: 0,
  result: null, pick: null, reviewed: false, pending: false, leaving: false, error: null, retry: null, news: null,
  filters: { ...EMPTY, sort: 'name' }, more: false, place: { y: 0, key: null },
  look: { level: 0, region: null, id: null }, island: null, from: '#feed',
  feed: null, forum: null, following: false, sent: null, drafts: new Map(), editing: new Set(), open: new Set(), post: null, scroll: 0, photos: {},
  registration: false, notice: null,
  home: null, selected: null, preview: null, trying: null,
  memberId: null, group: null, memberFilters: members.defaults(),
  tool: 'topics', tools: studio.blank(),
})
let state = blank()
let sequence = 0
let controller = null
/** The map, from openMap() in map.js, once it has been opened. */
let isle = null

const person = () => state.people?.find(p => p.id === state.id)
const creatorOpen = () => state.stage === 'profile' || state.stage === 'inside'
/** Invented creators and the real channel have their own steps. */
const pages = () => (person()?.real ? channel : views)
const steps = () => pages().STEPS.map(s => s.id)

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
    if (!ok) {
      Object.assign(state, { pending: false, error: data.error || 'That request did not go through.' })
      paint()
      return null
    }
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
  clearTimeout(toolTimer)
  const info = $('#info')
  if (info.open) info.close()
  info.replaceChildren()
  if (finder.open) finder.close()
  $('#seek').value = ''
  $('#hits').replaceChildren()
  hint.hidden = true
  hint.textContent = $('#status').textContent = ''
  isle?.close()
  closePrints()
  isle = null
  state = { ...blank(), temporary:state.temporary }
}

function signedOut(notice, registration) {
  wipe()
  Object.assign(state, { notice, registration: Boolean(registration) })
  route('#signin')
  return null
}

async function enter(account, hash = '') {
  wipe()
  state.user = account
  watch()
  history.replaceState(null, '', hash || '#home')
  await load()
}

async function load() {
  state.stage = 'loading'
  const people = await request('/api/cases')
  if (!people) return
  const feed = await loadFeed(request)
  if (!feed) return
  const home = await request('/api/workspace')
  if (!home) return
  const forum = await request(forumPage(1, state.following))
  if (!forum) return
  Object.assign(state, { home, forum })
  // Somebody who was removed from the database is not in the feed either.
  const known = new Set(people.map(p => p.id))
  state.feed = {
    posts: feed.posts.filter(p => known.has(p.by)).map(p => ({ ...p, reviews: p.reviews.filter(r => known.has(r.by)) })),
    people: feed.people.filter(id => known.has(id)), plans: feed.plans.filter(p => known.has(p.by)),
  }
  for (const p of people) {
    let saved = null
    try { saved = localStorage.getItem(PHOTO + p.id) } catch { /* storage is off */ }
    if (saved || p.photo) state.photos[p.id] = saved || p.photo
  }
  state.people = people
  state.choices = choices(people)
  route(location.hash === '#home' ? (home.role === 'creator' ? '#me' : '#feed') : location.hash)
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
  state.temporary = Boolean(data?.temporary)
  if (status === 200) return enter(data, location.hash)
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
  const { ok, data } = await send('/api/auth/logout', {}).catch(() => ({}))
  if (ok) return signedOut(null, data.registration)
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
  const role = fresh ? form.elements.role.value : undefined
  const { ok, data } = await send(form.getAttribute('action'), { email, password, role }).catch(() => ({}))
  // The visitor may have moved on to the other form while waiting.
  if (ok) return enter(data)
  if (!form.isConnected) return
  form.ariaBusy = 'false'
  label.textContent = before
  if (data?.field && ['email', 'password'].includes(data.field)) {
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
  if (person().real) return report()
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
    const score = views.change(before) === views.change(data) ? `Responses per post: still ${views.change(data)}` : `Responses per post: ${views.change(before)} → ${views.change(data)}`
    tell(score + (signed ? '. Sign off again' : ''))
  }
  paint()
  return data
}

/** A real channel has a finished report. There is nothing to decide and nothing to send. */
async function report() {
  const data = await request('/api/channel/' + state.id)
  state.retry = data ? null : ACTIONS.start
  if (data) state.result = data
  if (data || state.error) paint()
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

/** Every signed-in page has glass, and the wall or an island behind it. */
const signedIn = () => Boolean(state.user && state.people)
const scenes = () => import('./island.js')
const localPrint = async () => (await scenes()).printModule()

/** Loads the 3D code after signing in. Until it is there the page stands on a picture of the wall. */
async function unfold() {
  if (isle || state.island === 'loading') return
  const mine = state
  mine.island = 'loading'
  paint()
  try {
    const { openIsland } = await scenes()
    const opened = await openIsland({ people: mine.people, visit, lost })
    if (mine !== state) return opened.close()
    isle = opened
    for (const [id, source] of Object.entries(state.photos)) isle.face(id, source).catch(() => {})
    mine.island = 'ready'
  } catch (error) {
    mine.island = error.constructor.name === 'NoWebGL' ? 'none' : 'failed'
    if (mine !== state) return
  }
  paint()
  if (state.stage === 'map' && document.activeElement === document.body) ui.querySelector('h1')?.focus({ preventScroll: true })
}

/** The graphics card dropped the map. The rest of the page goes on. */
function lost() {
  isle.close()
  isle = null
  state.island = 'failed'
  paint()
}

/** Where `#map/region/creator` is on the map. Unknown parts lead to the place above them. */
function spot(region, id) {
  const who = state.people.find(p => p.id === id && p.region)
  const at = who?.region ?? state.people.find(p => p.region === region)?.region ?? null
  // A region with a single island opens on that island.
  const only = who?.id ?? REGIONS.find(r => r.id === at)?.home ?? null
  return { level: only ? 2 : at ? 1 : 0, region: at, id: only }
}

/* ---------------------------------------------------------------- routes */

const address = () => (state.stage === 'studio' ? '#studio' + (state.tool === 'topics' ? '' : '/' + state.tool) : state.stage === 'members' && state.memberId ? '#members/' + state.memberId : state.stage === 'inside' ? `#${state.id}/${steps()[state.step]}` : state.stage === 'profile' ? '#' + state.id : state.stage === 'feed' ? '#feed' + (state.post ? '/' + state.post : '') : state.stage === 'map' ? ['#map', state.look.region, state.look.id].filter(Boolean).join('/') : '#' + state.stage)

/** `#forum` and `#` are the addresses of the first version. */
const PLACES = { me: 'me', studio: 'studio', members: 'members', feed: 'feed', forum: 'feed', list: 'list', map: 'map', intro: 'intro' }

function route(hash, moveFocus = true) {
  const [id, step, third] = hash.replace(/^#/, '').split('/')
  const last = state.stage
  const previousMember = state.memberId
  if (last === 'members') {
    cancel()
    state.group = null
    state.memberId = null
  }
  if (last === 'me' && id !== 'me') {
    state.preview = state.trying = null
    if ($('#info').open) $('#info').close()
  }
  const before = address()
  if (last === 'list') state.place = { y: scrollY, key: 'row-' + id }
  if (!state.user) {
    state.stage = id === 'create' && state.registration ? 'create' : 'signin'
    if (last === 'signin' || last === 'create') state.notice = null
  }
  else if (!state.people) return
  else if (Object.hasOwn(PLACES, id) || !state.people.some(p => p.id === id)) {
    if (state.id) forget()
    state.stage = Object.hasOwn(PLACES, id) ? PLACES[id] : 'feed'
    state.post = state.stage === 'feed' && state.feed.posts.some(p => p.id === step) ? step : null
    if (state.stage === 'map') state.look = spot(step, third)
    if (state.stage === 'studio') state.tool = Object.hasOwn(studio.SECTIONS, step ?? '') ? step : 'topics'
    if (state.stage === 'members') state.memberId = members.isMemberId(step) ? step : null
  } else {
    if (id !== state.id) {
      forget()
      state.id = id
      // The way back leads to the page this person was opened from, also after a second person.
      if (['feed', 'list', 'map'].includes(last)) state.from = last === 'feed' ? '#feed' : before
    }
    // The plan needs a choice that both people signed off.
    const n = steps().indexOf(step)
    const allowed = n < 4 || person().real || (state.reviewed && state.pick !== null)
    state.stage = state.result && n >= 0 ? 'inside' : 'profile'
    if (state.stage === 'inside') state.step = allowed ? n : 3
  }
  if (address() !== location.hash) history.replaceState(null, '', address())
  if (signedIn() && !isle && (state.stage === 'map' || (!state.island && needsScene()))) unfold()
  paint()
  // Others may have posted or left since, so the saved posts are asked for again.
  if (state.stage === 'feed' && !['feed', 'loading'].includes(last)) turnTo()
  const back = last !== state.stage && last !== 'loading' && !state.post
  const row = back && state.stage === 'list' && state.place.key && $(`[data-key="${CSS.escape(state.place.key)}"]`)
  if (moveFocus || row) (row || (state.user ? $('#view h1') : $('#email')))?.focus({ preventScroll: true })
  if (address() !== painted) scrollTo(0, !back ? 0 : state.stage === 'list' ? state.place.y : state.stage === 'feed' ? state.scroll : 0)
  painted = address()
  if (state.post) callUp(state.post)
  if (state.stage === 'members') findMembers(state.memberFilters, previousMember)
  if (state.stage === 'studio') loadTools()
  else clearTimeout(toolTimer)
  if (state.stage === 'me' && !['me', 'loading'].includes(last)) renewHome()
}
/** Brings one post to the middle of the screen, for links and search results. */
function callUp(id) {
  const post = $('#post-' + CSS.escape(id))
  post.scrollIntoView({ block: post.offsetHeight > innerHeight * 0.8 ? 'start' : 'center' })
  post.classList.remove('called')
  requestAnimationFrame(() => post.classList.add('called'))
  post.querySelector('a')?.focus({ preventScroll: true })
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

const TITLES = { start: 'Opening', failed: 'No answer', loading: 'Opening', signin: 'Sign in', create: 'Create account', me: 'My space', studio: 'Creator tools', members: 'Member islands', feed: 'Feed', list: 'Creators', map: 'Islands', intro: 'Who’s really here?' }

// Keep the full wall on capable devices. A still is instant on lighter pages
// for reduced motion and software rendering. The map is always available.
const needsScene = () => !['me', 'members', 'studio'].includes(state.stage) &&
  (creatorOpen() || state.stage === 'intro' || (!calm.matches && !softwareGraphics()))
let software
function softwareGraphics() {
  if (software !== undefined) return software
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
  software = !gl
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  return software
}

function body() {
  if (state.stage === 'start') return views.loading('Opening FAITH')
  if (state.stage === 'failed') return views.failed('FAITH did not answer. Check that it is running.')
  if (state.stage === 'loading') return state.error ? views.failed(state.error) : views.loading('Opening your feed')
  if (!state.user) return views.sign(state)
  if (state.stage === 'me') return space.workspace(state, members.portrait(space.shown(state)))
  if (state.stage === 'studio') return studio.page(state, state.tool === 'island' && state.home.profile ? members.portrait(studio.design(state)) : '')
  if (state.stage === 'members') return members.browse(state)
  if (state.stage === 'feed') return talk.feed(state)
  if (state.stage === 'intro') return views.intro()
  if (state.stage === 'list') return views.list(state)
  if (state.stage === 'map') return isle ? isle.view(state.look, state.photos) : views.islands(state.island)
  if (state.stage === 'profile') return views.profile(state, person()) + still()
  return pages()[steps()[state.step]](state, person()) + still()
}
/** The picture of the island holds its place until the figures can walk on it. */
const still = () => `<div class="still">${talk.stamp(person(), 'huge')}</div>`

function paint() {
  document.body.dataset.stage = state.stage
  document.body.dataset.step = state.stage === 'inside' ? steps()[state.step] : ''
  document.body.dataset.flat = String(['none', 'failed'].includes(state.island))
  document.documentElement.style.setProperty('--accent', (creatorOpen() && LOOKS[state.id]?.accent) || '#c6ff1a')
  const key = [state.stage, state.id, state.step, ...(state.stage === 'map' ? Object.values(state.look) : state.stage === 'studio' ? [state.tool] : [])].join()
  const main = $('#view')
  if (main.dataset.view !== key) held = null
  const same = main.dataset.view === key
  main.classList.toggle('same', same)
  main.dataset.view = key
  replace($('#bar'), views.bar(state))
  replace($('#pill'), state.stage === 'loading' ? '' : views.pill(state, creatorOpen() ? person() : null, pages().STEPS))
  measure()
  // The feed keeps what is being written in it, so it is only drawn again on purpose.
  if (!same || state.stage !== 'feed') replace(main, body())
  if (state.stage === 'list') refresh()
  bend()
  if (['me', 'members', 'studio'].includes(state.stage)) {
    isle?.pause()
    const designs = state.stage === 'me' ? [space.shown(state)] : state.stage === 'studio' ? [studio.design(state)] : state.group?.items.map(p => p.island) || []
    showPrints(main, designs, localPrint)
  } else {
    closePrints()
    isle?.show({ stage: state.stage, look: state.look, id: creatorOpen() ? state.id : null, result: state.result, step: state.step, pick: state.pick })
  }
  const number = main.querySelector('[data-count]')
  if (number && !same && !calm.matches) countUp(number)
  const who = creatorOpen() ? person().name : state.stage === 'map' && state.look.level && `${state.people.find(p => p.id === state.look.id)?.name ?? views.regionName(state.look.region)}, Islands`
  document.title = (state.stage === 'studio' ? `${studio.SECTIONS[state.tool]}, ` : '') + (state.stage === 'inside' ? `${pages().STEPS[state.step].label}, ${who}` : who || TITLES[state.stage]) + ' | FAITH Engine'
}

/** Other parts stick below the bar, whose height depends on the width and the type size. */
function measure() {
  document.documentElement.style.setProperty('--bar', $('#bar').offsetHeight + 'px')
}
addEventListener('resize', () => {
  measure()
  bend()
})
/** Glass above the page bends what is under it, and its form depends on its size. */
const bend = () => document.querySelectorAll('.lens').forEach(node => lens(node))
document.addEventListener('toggle', bend, true)
document.fonts.ready.then(bend)

/** The total of the real channel counts up, while its letters grow to their full width. */
const calm = matchMedia('(prefers-reduced-motion: reduce)')
function countUp(node) {
  const end = Number(node.dataset.count)
  const start = performance.now()
  const tick = now => {
    if (!node.isConnected) return
    const k = clamp((now - start - 350) / 1100)
    const e = 1 - (1 - k) ** 4
    node.textContent = views.num(Math.round(end * e))
    node.style.fontStretch = 62 + 63 * e + '%'
    if (k < 1) requestAnimationFrame(tick)
    else node.textContent = views.num(end)
  }
  tick(start)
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
  replace($('#found'), views.found(state, found))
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

/** Fetch one group, or the one island named by the address. */
async function findMembers(filters, previous = null) {
  if (state.stage !== 'members') return
  const mine = state
  const id = mine.memberId
  mine.group = null
  mine.memberFilters = filters
  const data = await request('/api/members' + members.query(filters,id))
  if (!data || state !== mine || mine.stage !== 'members' || mine.memberId !== id) return
  // An unfollow or an unlisting can remove the last result on this page.
  if (!id && !data.items.length && data.page > 1) {
    return findMembers({ ...filters, page: Math.max(1,Math.ceil(data.total/data.limit)) })
  }
  mine.group = data
  paint()
  const back = !id && previous && $(`[data-key="member-${CSS.escape(previous)}"]`)
  const focus = back || $('#view h1')
  focus?.focus({ preventScroll: true })
  if (back) back.scrollIntoView({ block: 'center' })
  else scrollTo(0,0)
}

const ACTIONS = {
  memberMore() {
    const open = $('#member-extra').classList.toggle('expanded')
    $('.member-more').ariaExpanded = String(open)
  },
  clearMembers: () => findMembers(members.defaults()),
  retryMembers: () => findMembers(state.memberFilters),
  memberPage: page => findMembers({ ...state.memberFilters, page: Number(page) }),
  topic(index) {
    const genre = state.group?.items[0]?.genres[Number(index)]
    if (!genre) return
    state.memberFilters = { ...members.defaults(), genre }
    visit('#members')
  },
  async follow(id) {
    const mine = state
    const person = mine.group?.items.find(p => p.id === id)
    if (!person || person.mine || mine.pending) return
    const result = await request('/api/members/follow', { id, following: !person.following })
    if (!result || state !== mine || mine.stage !== 'members') return
    person.following = result.following
    $('#status').textContent = (result.following ? 'Following ' : 'Unfollowed ') + person.name
    if (!mine.memberId && mine.memberFilters.following) return findMembers(mine.memberFilters)
    paint()
  },
  account(id) {
    if (!state.home.accounts.some(a => a.id === id)) return
    Object.assign(state, { selected: id, preview: null })
    paint()
    if (innerWidth <= 760) $('.account-report')?.scrollIntoView({ block: 'start' })
  },
  space(action, option) {
    if (['looks', 'try', 'unlook'].includes(action)) return tryLook(action === 'unlook' ? null : action === 'try' ? Number(option) : state.home.islandChoice)
    if (action === 'wear') return state.trying !== null && saveSpace(null, space.wearing(state))
    if (action === 'restore') {
      state.preview = null
      paint()
      return
    }
    if (action === 'primary') return saveSpace(null)
    if (action === 'keep') return state.preview && saveSpace(null, space.ruling(state))
    modal(space.dialogue(state.home, space.active(state), action))
  },
  tools(action, option, id) {
    const { tools } = state
    if (action === 'refresh') return loadTools(true)
    if (tools.busy || !tools.data) return
    if (action === 'send') return saveTools({ path: '/api/studio', body: { action: option } })
    if (action === 'link') {
      const link = tools.collab?.partnerships.find(p => p.id === id)
      return link && saveTools({ path: '/api/collab', body: { action: option, id, version: link.version } })
    }
    if (action === 'dialog') {
      const html = studio.dialog(state, option, id)
      return html && modal(html)
    }
    if (action === 'topic') {
      tools.topic = tools.data.report.topics[Number(option)]?.name ?? null
      paint()
      $('#status').textContent = `Showing ${tools.topic}`
      if (innerWidth <= 760) $('.topic-detail')?.scrollIntoView({ block: 'start' })
    }
  },
  refreshHome: () => { $('#info').close(); location.reload() },
  step: arg => visit(`#${state.id}/${steps()[arg]}`),
  async start() {
    const id = state.id
    if ((state.result || await analyze()) && state.id === id) visit(`#${id}/${steps()[0]}`)
  },
  visit: hash => visit('#' + hash),
  async like(id) {
    if (busy.has(id)) return
    const mine = state
    const liked = !talk.reactions(state, entry(id)).on
    busy.add(id)
    setLike(id, liked)
    if (liked) $(`[data-like="${CSS.escape(id)}"] svg`)?.classList.add('beat')
    try {
      await change({ action: 'like', id, liked })
    } catch (error) {
      if (mine !== state) return
      setLike(id, !liked)
      trouble(id, error.message)
    } finally {
      busy.delete(id)
    }
  },
  edit(id) {
    state.editing.add(id)
    state.open.add(id)
    retalk(id)
    $('#t-' + CSS.escape(id))?.focus()
  },
  remove: id => modal(talk.farewell(id, 'post')),
  unreview: id => modal(talk.farewell(id, 'review')),
  erase,
  async page(n) {
    if (await turnTo(Number(n))) {
      const title = $('.feed-title')
      title?.scrollIntoView({ block: 'start' })
      title?.focus({ preventScroll: true })
    }
  },
  async following(which) {
    const key = `[data-key="show-${which}"]`
    if (state.following === (which === 'only')) return
    state.following = !state.following
    state.forum = { ...state.forum, loading: true, lost: undefined }
    showEntries()
    $(key)?.focus({ preventScroll: true })
    const loaded = await turnTo(1)
    if (state.stage !== 'feed') return
    // Drawing the posts again removes the button that was used.
    if (document.activeElement === document.body) ($(key) ?? $('#words'))?.focus({ preventScroll: true })
    if (loaded) $('#status').textContent = state.following ? views.many(state.forum.total, 'post') + ' by members you follow' : 'All saved posts'
  },
  reviews(id) {
    if (!state.open.delete(id)) state.open.add(id)
    state.editing.delete(id)
    retalk(id)
  },
  seek,
  unseek: () => finder.close(),
  found(where) {
    finder.close()
    visit('#' + where)
  },
  unphoto: () => photo(state.id, null),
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
    if (person().real) return print()
    const signed = JSON.stringify(state.result)
    const data = await analyze()
    if (data && state.reviewed && JSON.stringify(data) === signed) print()
  },
  retry: () => (state.stage === 'failed' ? begin() : state.stage === 'loading' ? load() : state.retry?.()),
  help: () => modal(views.help(state.people.some(p => p.real))),
  formula: () => modal(person().real ? channel.source(state.result) : views.formula(state.result)),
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

/* ---------------------------------------------------------------- saved posts */

const busy = new Set()
let turns = 0
let writes = 0
const entry = id => state.forum?.items.find(p => p.id === id) ?? state.feed.posts.find(p => p.id === id)

/** Saves one thing. Resolves to null when somebody else is signed in by now. */
async function change(body) {
  const mine = state
  const response = await send('/api/forum', body).catch(() => null)
  if (mine !== state) return null
  // Without an answer nobody knows whether it was saved.
  if (!response || response.status >= 500) {
    const again = body.requestId ? ' Trying again will not post it twice.' : ''
    throw Object.assign(new Error('FAITH did not answer, so this may not be saved. Check the connection and try again.' + again), { unsure: true })
  }
  if (response.status === 401) return signedOut('Your session has ended. Sign in again.', response.data.registration)
  if (!response.ok) throw new Error(response.data.error || 'This was not saved. Try again.')
  writes++
  return response.data
}

/** Loads a page of saved posts. Only the newest request counts, and never one from before a change. */
async function turnTo(page = state.forum?.page ?? 1) {
  const mine = state
  const turn = ++turns
  const seen = writes
  const response = await send(forumPage(page, state.following)).catch(() => null)
  if (mine !== state || turn !== turns) return false
  if (response?.status === 401) return Boolean(signedOut('Your session has ended. Sign in again.', response.data.registration))
  if (seen !== writes) return turnTo(page)
  const before = state.forum
  if (!response?.ok) {
    state.forum = { ...(before ?? NO_FORUM), loading: false, lost: page }
    showEntries()
    return false
  }
  // The last post of a page may be gone.
  if (!response.data.items.length && page > 1) return turnTo(Math.max(1, Math.ceil(response.data.total / response.data.limit)))
  state.forum = response.data
  showEntries()
  const own = (forum, id) => JSON.stringify(forum?.demo.find(d => d.id === id))
  for (const { id } of [...(before?.demo ?? []), ...state.forum.demo]) if (own(before, id) !== own(state.forum, id)) retalk(id)
  return true
}

function showEntries() {
  const spot = $('[data-entries]')
  if (!spot) return
  replace(spot, talk.entries(state))
  paint()
}

/** After unlisting or withdrawing, what was on the page is not true any more. */
function renewForum(everything) {
  state.forum = { ...NO_FORUM, loading: true }
  state.editing.clear()
  if (everything) {
    state.drafts.clear()
    Object.assign(state, { sent: null, following: false })
  }
  showEntries()
  turnTo(1)
}

/** What this account added to an example. It is made when there is none yet. */
function added(id) {
  const { demo } = state.forum
  return demo.find(d => d.id === id) ?? demo[demo.push({ id, liked: false, review: null }) - 1]
}

function setLike(id, liked) {
  const post = entry(id)
  if (!post) return
  if (post.by) added(id).liked = liked
  else if (post.liked !== liked) Object.assign(post, { liked, likes: post.likes + (liked ? 1 : -1) })
  const spot = $(`[data-like="${CSS.escape(id)}"]`)
  if (spot) replace(spot, talk.like(state, post))
}

function setReview(id, review, stats) {
  const post = entry(id)
  if (!post) return
  if (post.by) added(id).review = review
  else {
    // The page shows twenty reviews, and the numbers from the server cover all of them.
    post.reviews = [...(review ? [{ ...review, mine: true, author: null }] : []), ...post.reviews.filter(r => !r.mine)].slice(0, 20)
    if (stats) post.reviewStats = stats
  }
  retalk(id)
}

function trouble(id, text) {
  const spot = $(`[data-trouble="${CSS.escape(id)}"]`)
  if (spot) spot.textContent = text
}

async function erase(id, what) {
  if (busy.has('erase')) return
  const mine = state
  busy.add('erase')
  try {
    const saved = await change({ action: what === 'post' ? 'delete' : 'unreview', id })
    if (!saved) return
    state.drafts.delete(id)
    $('#info').close()
    if (what === 'post') {
      await turnTo()
      if (mine === state) ($('.feed-title') ?? $('#words'))?.focus({ preventScroll: true })
    } else {
      setReview(id, null, saved.reviewStats)
      $(`[data-key="reviews-${CSS.escape(id)}"]`)?.focus({ preventScroll: true })
    }
    if (mine === state) $('#status').textContent = what === 'post' ? 'Post deleted' : 'Review deleted'
  } catch (error) {
    const problem = mine === state && $('#info .problem')
    if (problem) problem.textContent = error.message
  } finally {
    busy.delete('erase')
  }
}

/** Draws the likes and reviews of one post again and leaves the rest of the page alone. */
function retalk(id) {
  const spot = $(`[data-talk="${CSS.escape(id)}"]`)
  if (!spot) return
  drawn.delete(spot)
  replace(spot, talk.talk(state, entry(id)))
}

/** Saves a post or a review. What was typed stays in the form until the server has it. */
async function publish(form) {
  if (form.ariaBusy === 'true') return
  const mine = state
  const data = new FormData(form)
  const text = String(data.get('text') ?? '').trim()
  const problem = form.querySelector('.problem')
  problem.textContent = ''
  if (!text) {
    problem.textContent = 'Write something first.'
    return form.elements.text.focus()
  }
  const id = form.dataset.review ?? ''
  const stars = Number(data.get('stars'))
  const shared = id ? Boolean(entry(id)?.shared) : Boolean(state.home.listed) && data.get('audience') === 'all'
  form.ariaBusy = 'true'
  if (!id) state.sent = attempt(state.sent, text, shared)
  try {
    const saved = await change(id ? { action: 'review', id, stars, text, shared } : { action: 'post', ...state.sent })
    if (!saved) return
    if (!id) state.sent = null
    // Anything typed while this was on its way is a new draft.
    if (String(new FormData(form).get('text')).trim() === text) state.drafts.delete(id)
    if (id) {
      state.editing.delete(id)
      setReview(id, { stars, text }, saved.reviewStats)
      $(`[data-key="edit-${CSS.escape(id)}"]`)?.focus({ preventScroll: true })
    } else {
      if (!state.drafts.has('')) {
        // reset() would bring back a draft that the page was drawn with.
        form.elements.text.value = ''
        if (form.elements.audience) form.elements.audience.value = 'me'
      }
      // Your own posts are not among those of the people you follow.
      state.following = false
      await turnTo(1)
    }
    if (mine === state) $('#status').textContent = (id ? 'Review saved. ' : 'Post saved. ') + (shared ? 'Everyone signed in can see it' : 'Only you can see it')
  } catch (error) {
    if (mine !== state) return
    if (!id && !error.unsure) state.sent = null
    problem.textContent = error.message
  } finally {
    form.ariaBusy = 'false'
  }
}

function modal(html) {
  const info = $('#info')
  info.innerHTML = html
  info.scrollTop = 0
  info.showModal()
}

/** Shows a look without saving it. Null closes the choice and brings back the saved one. */
function tryLook(option) {
  const before = state.trying
  state.trying = option
  if (option === null) state.error = null
  paint()
  if (option === null) $('[data-key="space:looks"]')?.focus({ preventScroll: true })
  else if (before === null) $(`[data-key="look-${option}"]`)?.focus({ preventScroll: true })
  $('#status').textContent = option === null ? 'Your look has not changed' : option === state.home.islandChoice ? 'Showing your current look' : 'Showing a look that is not saved'
}

async function saveSpace(form, ready = null) {
  const mine = state
  if (mine.saving || !mine.home) return
  const preview = form?.dataset.space === 'review'
  const selected = space.active(mine)
  const problem = form?.querySelector('.problem')
  const submit = form?.querySelector('[type=submit]')
  if (problem) problem.textContent = ''
  mine.saving = true
  if (submit) submit.disabled = true
  try {
    const body = ready ?? (form ? await space.submission(form, mine.home, selected) : { action: 'primary', revision: mine.home.revision, id: selected.id })
    if (mine !== state || (form && !form.isConnected)) return
    const response = await send(preview ? '/api/workspace/review' : '/api/workspace', body).catch(() => null)
    if (mine !== state) return
    if (!response) throw new Error('No response from FAITH. Check the connection and try again.')
    const { data, status, ok } = response
    if (status === 401) return signedOut('Your session has ended. Sign in again.', data.registration)
    if (!ok) {
      if (status === 409 && data.error.includes('Reload')) {
        modal('<h2 id="info-title">Your workspace changed</h2><p>Another window saved an update. Reload the latest version before trying again.</p>' + views.button('Reload workspace', 'refreshHome'))
        return
      }
      throw new Error(data.error)
    }
    if (preview) {
      if (state.stage !== 'me' || space.active(state)?.id !== selected.id) return
      state.preview = data
    } else {
      state.home = data
      state.trying = null
      // The design and labels do not change a series or its filter preview.
      if (!['design','edit'].includes(body.action)) state.preview = null
      if (['visibility', 'revoke'].includes(body.action)) renewForum(body.action === 'revoke')
      // These delete topics, conversations or reviews. No copy, draft or late answer may bring them back.
      if (['visibility', 'revoke', 'remove', 'clear'].includes(body.action)) {
        clearTimeout(toolTimer)
        toolTurn++
        state.tools = studio.blank()
      }
      if (body.action === 'add') state.selected = data.accounts.at(-1).id
      else if (!data.accounts.some(a => a.id === state.selected)) state.selected = data.primary
    }
    if (form?.closest('#info')) $('#info').close()
    state.error = null
    paint()
    $('#status').textContent = preview ? 'Preview calculated' : body.action === 'rules' ? 'Rules saved' : body.action === 'design' ? 'Look saved' : 'Workspace saved'
    if (state.stage === 'me') {
      if (preview || ['summary', 'sample', 'import', 'local', 'rules'].includes(body.action)) {
        const area = innerWidth > 760 ? '.account-report' : '.space-score'
        $(area)?.scrollIntoView({ block: 'start' })
        // The control that was used may be gone, and the result is what comes next.
        $('.space-score h2')?.focus({ preventScroll: true })
      }
      else if (body.action === 'design') $('[data-key="space:looks"]')?.focus({ preventScroll: true })
      else if (body.action === 'edit') $('[data-key="space:edit"]')?.focus({ preventScroll: true })
      else if (['setup', 'revoke'].includes(body.action)) scrollTo(0,0)
      else if (body.action === 'add') $('.account-report')?.scrollIntoView({ block: 'nearest' })
    }
  } catch (error) {
    if (mine !== state) return
    if (problem) {
      problem.textContent = error.message
      problem.scrollIntoView({ block: 'nearest' })
    } else {
      state.error = error.message
      paint()
    }
  } finally {
    mine.saving = false
    if (submit) submit.disabled = false
  }
}

/* ---------------------------------------------------------------- creator tools */

let toolTimer = 0
let toolTurn = 0

/** Like change(), for the private tools. Resolves to null when somebody else is signed in by now. */
async function call(path, body) {
  const mine = state
  const response = await send(path, body).catch(() => null)
  if (mine !== state) return null
  if (!response) throw new Error('FAITH did not answer. Check the connection and try again.')
  if (response.status === 401) return signedOut('Your session has ended. Sign in again.', response.data.registration)
  if (!response.ok) throw Object.assign(new Error(response.data.error || 'That did not go through. Try again.'), { status: response.status })
  return response.data
}

async function renewHome() {
  const home = await call('/api/workspace').catch(() => null)
  // A save that finished in the meantime is newer than this answer.
  if (!home || state.saving || home.revision < state.home.revision) return
  state.home = home
  // Another tab can withdraw consent or remove the listing.
  if (!home.profile || (!home.listed && state.tools.data?.collab)) {
    clearTimeout(toolTimer)
    toolTurn++
    state.tools = studio.blank()
    if (state.stage === 'studio' && home.profile) loadTools()
  }
  paint()
}

/** Reads the tools again. While an island is being prepared it asks every few seconds, on this page only. */
async function loadTools(asked = false) {
  clearTimeout(toolTimer)
  if (state.stage !== 'studio' || !state.home.profile) return
  const { tools } = state
  const turn = ++toolTurn
  const before = tools.data?.job
  try {
    const data = await call('/api/studio')
    const links = data?.collab && turn === toolTurn ? await call('/api/collab') : null
    if (!data || turn !== toolTurn || tools !== state.tools) return
    if (!data.collab && tools.data?.collab) tools.typed = {}
    Object.assign(tools, { data, collab: links, error: null })
    if (data.revision !== state.home.revision || data.primary !== state.home.primary) {
      const home = await call('/api/workspace')
      if (!home || turn !== toolTurn || tools !== state.tools) return
      state.home = home
    }
    if (studio.waiting(before) && data.job?.state === 'ready') $('#status').textContent = 'Your prepared island is ready'
    else if (asked) $('#status').textContent = 'Up to date'
  } catch (error) {
    if (turn !== toolTurn || tools !== state.tools) return
    // The other participant may have withdrawn since the last read.
    tools.collab = null
    tools.error = error.message
  }
  if (state.stage !== 'studio') return
  paint()
  if (!tools.error && studio.waiting(tools.data.job)) toolTimer = setTimeout(loadTools, 1500)
}

const TOLD = { settings: 'Settings saved', stop: 'Collab is off', example: 'Example added', import: 'Topics added', clear: 'Topics cleared', prepare: 'Preparation requested', cancel: 'Preparation cancelled', dismiss: 'Dismissed', primary: 'Primary account changed', invite: 'Invitation sent', accept: 'Invitation accepted', message: 'Message sent', review: 'Comparison sent', end: 'Closed' }

/** One change at a time. What was typed stays until the server has it. */
async function saveTools(ready, form = null) {
  const { tools } = state
  if (tools.busy) return
  const problem = form?.querySelector('.problem')
  const submit = form?.querySelector('[type=submit]')
  if (problem) problem.textContent = ''
  tools.busy = true
  if (submit) submit.disabled = true
  clearTimeout(toolTimer)
  // A reading that is on its way was asked for before this change.
  toolTurn++
  let failed = null
  try {
    const { path, body } = ready ?? await studio.submission(form, state)
    if (path !== '/api/collab') body.revision = path === '/api/studio' ? tools.data.revision : state.home.revision
    const data = await call(path, body)
    if (!data || tools !== state.tools) return
    if (path === '/api/collab') tools.collab = data
    else if (path === '/api/studio') tools.data = data
    else state.home = data
    const key = form?.dataset.typed ?? (form?.dataset.tools === 'stop' ? 'settings' : null)
    if (key) delete tools.typed[key]
    if (form?.closest('#info')) $('#info').close()
    $('#status').textContent = TOLD[body.action] ?? 'Saved'
    // Where a form stops Collab, its own name says more than the action.
    if (form?.dataset.tools === 'stop') {
      Object.assign(tools, { collab: null, typed: {} })
      $('#status').textContent = TOLD.stop
    }
  } catch (error) {
    failed = error
  } finally {
    tools.busy = false
    if (submit) submit.disabled = false
  }
  if (tools !== state.tools) return
  // Somebody changed this first, here or on the other side. Show what is true now, and say so.
  const stale = failed?.status === 409
  if (stale && form?.closest('#info')) $('#info').close()
  if (failed && !stale && problem?.isConnected) {
    problem.textContent = failed.message
    return problem.scrollIntoView({ block: 'nearest' })
  }
  await loadTools()
  if (tools !== state.tools || state.stage !== 'studio') return
  if (failed) {
    tools.error = !stale ? failed.message : /reload/i.test(failed.message) ? 'Something changed before this arrived. You now see the latest version. Check it, then try again.' : failed.message
    paint()
  }
  // The button that was used may be gone.
  if (document.activeElement === document.body) $('#view h1')?.focus({ preventScroll: true })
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
$('#info').addEventListener('input', ({target}) => {
  if (target.form?.dataset.space !== 'edit') return
  target.form.querySelector('.problem').textContent = ''
  if (target.name === 'handle') space.editHandle(target)
})
document.addEventListener('submit', event => {
  event.preventDefault()
  if (event.target.id === 'auth') enrol(event.target)
  if (event.target.id === 'member-filters') findMembers(members.read(event.target))
  if (event.target.dataset.space) saveSpace(event.target)
  if (event.target.dataset.tools) {
    // Leaving Collab deletes what the other side has too, so it is asked once more.
    if (event.target.dataset.tools === 'settings' && state.tools.data.collab && !event.target.elements.collab.checked) modal(studio.dialog(state, 'stop'))
    else saveTools(null, event.target)
  }
  // The results are already up to date. On a phone this puts the keyboard away.
  if (event.target.id === 'filters') document.activeElement.blur()
  if (event.target.id === 'compose' || event.target.dataset.review) publish(event.target)
})
/** What is being written outlives an error and a look at another page, but not signing out. */
ui.addEventListener('input', ({ target }) => {
  const form = target.form
  if (form?.matches('#compose, .write')) state.drafts.set(form.dataset.review ?? '', Object.fromEntries(new FormData(form)))
  if (form?.dataset.typed) state.tools.typed[form.dataset.typed] = { ...Object.fromEntries(new FormData(form)), ...(form.elements.collab && { collab: form.elements.collab.checked }) }
  // Words written into an empty field are a new post, even if they are the same ones.
  if (target.id === 'words' && !target.value.trim()) state.sent = null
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
  if (target.id === 'photo') {
    if (target.files[0]) addPhoto(state.id, target.files[0])
  } else if (target.id === 'signed') {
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
  if (!state.people || $('#info').open || finder.open) return
  const writing = event.target.closest('input, select, textarea')
  if ((event.key === '/' && !writing && !event.ctrlKey && !event.metaKey && !event.altKey) || (event.key === 'k' && (event.ctrlKey || event.metaKey))) {
    event.preventDefault()
    return seek()
  }
  if (event.key === 'Escape' && !writing && state.stage === 'me' && state.trying !== null && !$('#menu').matches(':popover-open')) tryLook(null)
  if (event.key === 'Escape' && !writing && state.stage === 'members' && state.memberId && !$('#menu').matches(':popover-open')) visit('#members')
  if (event.key === 'Escape' && !writing && creatorOpen() && !$('#menu').matches(':popover-open')) visit(state.stage === 'inside' ? '#' + state.id : state.from)
})

/* ---------------------------------------------------------------- search */

/* Everything behind the search blurs as soon as something is typed. */
const finder = $('#finder')
function seek() {
  if (finder.open || !state.people) return
  $('#seek').value = ''
  hits()
  finder.showModal()
}
function hits() {
  const query = $('#seek').value
  finder.classList.toggle('typing', Boolean(query.trim()))
  $('#hits').innerHTML = talk.results(state, query)
  $('#hits').scrollTop = 0
}
$('#seek').addEventListener('input', hits)
finder.addEventListener('click', event => event.target === finder && finder.close())
finder.addEventListener('keydown', event => {
  const rows = [...finder.querySelectorAll('#hits button')]
  if (event.key === 'Enter' && event.target.id === 'seek') {
    // Closing gives the focus back to the menu, which must not receive this key as well.
    event.preventDefault()
    rows[0]?.click()
  }
  const way = { ArrowDown: 1, ArrowUp: -1 }[event.key]
  if (!way || !rows.length) return
  event.preventDefault()
  const at = rows.indexOf(document.activeElement) + way
  ;(at < 0 ? $('#seek') : rows[Math.min(at, rows.length - 1)]).focus()
})

/* ---------------------------------------------------------------- photos */

const PHOTO = 'faith:face:'
/** Shows a photo on the tag, the profile and the island. It is kept in this browser only. */
async function photo(id, source) {
  if (source) state.photos[id] = source
  else delete state.photos[id]
  isle?.face(id, source).catch(() => {})
  try {
    if (source) localStorage.setItem(PHOTO + id, source)
    else localStorage.removeItem(PHOTO + id)
  } catch {
    tell('Photo added, but it will be gone after a refresh')
  }
  paint()
}

async function addPhoto(id, file) {
  try {
    const bitmap = await createImageBitmap(file)
    const side = Math.min(bitmap.width, bitmap.height)
    const canvas = Object.assign(document.createElement('canvas'), { width: 480, height: 480 })
    // Faces sit in the upper part of tall photos.
    canvas.getContext('2d').drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) * 0.25, side, side, 0, 0, 480, 480)
    await photo(id, canvas.toDataURL('image/jpeg', 0.86))
  } catch {
    state.error = 'That file is not a picture we can open. Try a JPG, PNG or WebP.'
    state.retry = null
    paint()
  }
}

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
addEventListener('scroll', () => {
  hint.hidden = true
  if (state.stage === 'feed' && location.hash.startsWith('#feed')) state.scroll = scrollY
}, { passive: true })

begin()
