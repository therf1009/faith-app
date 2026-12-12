import { clamp } from './kit.js'
import { Liquid, Shape } from './liquid.js'
import { World } from './scene.js'
import { loadArt } from './craft.js'
import { REGIONS, THEMES } from './worlds.js'
import * as views from './views.js'

/**
 * State, requests and the link between the page and the glass behind it. Every
 * element with data-glass gets a liquid shape that follows it, so panels can
 * stretch, split and merge while the text stays real, selectable HTML.
 */

const STEPS = views.STEPS.map(s => s.id)
const $ = selector => document.querySelector(selector)
const ui = $('#ui')
const calm = matchMedia('(prefers-reduced-motion: reduce)')

const state = {
  people: [], regions: REGIONS, photos: {}, stage: 'home', look: { level: 0, region: null, id: null }, from: '#map', id: null, step: 0, result: null, pick: null, reviewed: false,
  pending: false, error: null, news: null, query: '', only: '', seen: false,
}
/** The wall of posts and the sea belong to nobody yet. */
const outside = () => ['home', 'map', 'list'].includes(state.stage)
let sequence = 0
let controller = null
let retry = null
let world = null
let liquid = null

const person = () => state.people.find(p => p.id === state.id)

/* ---------------------------------------------------------------- requests */

async function request(path, body) {
  const seq = ++sequence
  controller?.abort()
  const mine = (controller = new AbortController())
  const timer = setTimeout(() => mine.abort(), 9000)
  state.pending = true
  state.error = null
  paint()
  try {
    const res = await fetch(path, { signal: mine.signal, ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error)
    if (seq !== sequence) return null
    state.pending = false
    return data
  } catch {
    if (seq !== sequence) return null
    state.pending = false
    state.error = 'That did not go through. Check that the local server is running.'
    paint()
    return null
  } finally {
    clearTimeout(timer)
  }
}

function cancel() {
  sequence++
  controller?.abort()
  Object.assign(state, { pending: false, error: null })
  retry = null
}

/** Opening an island is the creator's yes, and the engine refuses to start without one.
 *  Nothing on screen changes until the new analysis has arrived. */
async function analyze(changes = {}) {
  const before = state.result
  const { promotion = 'exclude', prompt = 'keep' } = before?.rules ?? {}
  retry = () => analyze(changes)
  const data = await request('/api/analyze', {
    id: state.id, consent: true, decisions: { promotion, prompt }, excludeGenerated: before?.excludeGenerated ?? true, ...changes,
  })
  if (!data) return null
  retry = null
  const changed = before && JSON.stringify(before) !== JSON.stringify(data)
  state.result = data
  if (!before) state.pick = data.suggested
  if (changed) {
    const signed = state.reviewed
    state.reviewed = false
    if (changes.decisions) state.pick = data.suggested
    const score = views.index(before) === views.index(data) ? `Index stays ${views.index(data)}` : `Index ${views.index(before)} → ${views.index(data)}`
    tell(score + (signed ? '. Sign off again' : ''))
  }
  world?.show(data, state.step, state.pick)
  paint()
  return data
}

let newsTimer = 0
function tell(text) {
  state.news = text
  $('#status').textContent = text
  clearTimeout(newsTimer)
  newsTimer = setTimeout(() => {
    state.news = null
    paint()
  }, 2600)
}

/* ---------------------------------------------------------------- routes */

const url = () => (state.stage === 'home' ? '#' : state.stage === 'list' ? '#list' : state.stage === 'map' ? ['#map', state.look.region, state.look.id].filter(Boolean).join('/') : '#' + state.id + (state.stage === 'inside' ? '/' + STEPS[state.step] : ''))

function route(hash, moveFocus = true) {
  held = null
  const [id, step, third] = hash.replace(/^#/, '').split('/')
  const known = state.people.some(p => p.id === id)
  if (!known) {
    if (state.id) forget()
    // Without 3D there is no map to show, only the list.
    state.stage = id === 'list' || (id === 'map' && !world) ? 'list' : id === 'map' ? 'map' : 'home'
    const who = state.people.find(p => p.id === third)
    const region = who?.region ?? REGIONS.find(r => r.id === step)?.id ?? null
    state.look = { level: who ? 2 : region ? 1 : 0, region, id: who?.id ?? null }
  } else {
    if (id !== state.id) {
      forget()
      state.from = lastStage === 'list' ? '#list' : '#map/' + state.people.find(p => p.id === id).region
      state.id = id
    }
    const n = STEPS.indexOf(step)
    const ready = state.result && n >= 0 && (n < 4 || (state.reviewed && state.pick !== null))
    state.stage = ready ? 'inside' : state.result && n === 4 ? 'inside' : 'door'
    if (state.stage === 'inside') state.step = ready ? n : 3
  }
  // The list opens over whatever is already behind it.
  world?.go(state.stage !== 'list' ? state.stage : world.flood.goal ? 'map' : 'home', state.id, state.stage === 'list' ? { level: 0, quiet: true } : state.look)
  if (state.stage === 'inside') world?.show(state.result, state.step, state.pick)
  if (liquid && state.stage !== lastStage && state.stage !== 'list' && lastStage !== 'list') kick(outside() ? 0.35 : 0.6)
  if (lastStage === 'map') state.seen = true
  if (state.stage === 'home') state.seen = false
  lastStage = state.stage
  if (url() !== location.hash && !(url() === '#' && !location.hash)) history.replaceState(null, '', url())
  paint()
  const view = url()
  if (view !== painted) scrollTo(0, 0)
  painted = view
  if (moveFocus) ui.querySelector('h1')?.focus({ preventScroll: true })
}
let lastStage = 'home'
let painted = ''

/** Leaving a creator discards everything that was decided there. */
function forget() {
  cancel()
  Object.assign(state, { result: null, pick: null, reviewed: false, news: null, step: 0 })
}

const visit = hash => {
  if (location.hash === hash || (hash === '#' && !location.hash)) route(hash)
  else location.hash = hash
}

/* ---------------------------------------------------------------- page */

let held = null
const replace = (node, html) => {
  if (node.dataset.html === html) return
  const focused = document.activeElement
  if (node.contains(focused)) held = focused.closest('[data-key]')?.dataset.key ?? null
  node.innerHTML = html
  node.dataset.html = html
  // A control is disabled while its request runs, so its focus is held until it returns.
  if (held && document.activeElement === document.body) node.querySelector(`[data-key="${CSS.escape(held)}"]:not(:disabled)`)?.focus({ preventScroll: true })
}

function paint() {
  document.body.dataset.stage = state.stage
  document.body.dataset.step = state.stage === 'inside' ? STEPS[state.step] : ''
  document.body.dataset.island = outside() ? '' : state.id
  const theme = THEMES[state.id]
  document.documentElement.style.setProperty('--accent', outside() || !theme ? '#c6ff1a' : theme.accent)
  replace($('#bar'), views.bar(state, person()))
  const key = state.stage + state.id + state.step + Object.values(state.look)
  const main = $('#view')
  const same = main.dataset.view === key
  main.dataset.view = key
  main.classList.toggle('same', same)
  replace(main, outside() ? views[state.stage](state) : state.stage === 'door' ? views.door(state, person()) : views[STEPS[state.step]](state, person()))
  replace($('#pill'), views.pill(state, person()))
  if (state.stage === 'list') search()
  document.title = (state.stage === 'home' ? 'Who’s really here?' : state.stage === 'map' ? 'The map' : state.stage === 'list' ? 'Creators' : state.stage === 'door' ? person().name : `${views.STEPS[state.step].label}, ${person().name}`) + ' | FAITH Engine'
  fit()
  clear()
  const number = main.querySelector('[data-count]')
  if (number && !same && !calm.matches) countUp(number)
}

/** The door is always shown whole: its type grows or shrinks until the panel fills the room it has. */
function fit() {
  const door = $('#view .door')
  if (!door) return
  const { paddingTop, paddingBottom } = getComputedStyle($('#view'))
  const room = innerHeight - parseFloat(paddingTop) - parseFloat(paddingBottom)
  const fits = size => {
    door.style.setProperty('--fit', size)
    return door.offsetHeight <= room && door.scrollWidth <= door.clientWidth
  }
  let [low, high] = [0.6, clamp(innerHeight / 1000, 1, 2.4)]
  if (fits(high)) return
  for (let i = 0; i < 7; i++) {
    const size = (low + high) / 2
    if (fits(size)) low = size
    else high = size
  }
  fits(low)
}

/** On the map, the card of one creator rests under the island and clear of the corner controls. */
const dock = { x: 0, y: 0 }
function land() {
  const card = $('[data-card]')
  if (!card) return
  const width = card.offsetWidth
  const corners = [...document.querySelectorAll('.trail, .zoom, #pill')].map(n => n.getBoundingClientRect()).filter(r => r.height)
  const low = corners.filter(r => r.top > innerHeight / 2)
  const left = Math.max(0, ...low.filter(r => r.right < innerWidth / 2).map(r => r.right)) + 12
  const right = Math.min(innerWidth, ...low.filter(r => r.left > innerWidth / 2).map(r => r.left)) - 12
  // Between the corner controls when there is room for it, otherwise above them.
  const beside = right - left >= width
  dock.x = beside ? clamp((innerWidth - width) / 2, left, right - width) : (innerWidth - width) / 2
  dock.y = Math.min(innerHeight - 10, ...(beside ? [] : low.map(r => r.top))) - 14 - card.offsetHeight
  const over = world.portrait ? corners.filter(r => r.top < innerHeight / 2) : []
  world.middle = { t: Math.max(64, ...over.map(r => r.bottom + 10)) / innerHeight, b: (dock.y - 14) / innerHeight }
}

/** Tells the scene which part of the screen the panels leave free, so an island fits beside them. */
function clear() {
  if (!world) return
  land()
  if (outside()) return
  const panel = $('#view .panels, #view .door')?.getBoundingClientRect()
  if (!panel) return
  const high = state.stage === 'inside' ? 0.45 : (panel.top - 8) / innerHeight
  world.free = world.portrait
    ? { l: 0.02, r: 0.98, t: 66 / innerHeight, b: high }
    : { l: Math.round(panel.right + 6) / innerWidth, r: 0.985, t: 74 / innerHeight, b: 0.95 }
}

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

function search() {
  const words = state.query.toLowerCase().trim()
  const people = state.people.filter(p => (!state.only || p.region === state.only) && [p.name, p.role, p.goal, p.topic].join(' ').toLowerCase().includes(words))
  replace($('#found'), views.found(state, people))
}

/* ---------------------------------------------------------------- actions */

const ACTIONS = {
  visit: arg => visit('#' + arg),
  map: () => visit('#map'),
  list: () => visit('#list'),
  leave: () => visit(state.from),
  only(region) {
    state.only = region
    paint()
  },
  unphoto: () => photo(state.id, null),
  step: arg => visit(`#${state.id}/${STEPS[arg]}`),
  async start() {
    if (await analyze()) visit(`#${state.id}/${STEPS[0]}`)
  },
  rule: (group, value) => analyze({ decisions: { promotion: state.result.rules.promotion, prompt: state.result.rules.prompt, [group]: value } }),
  defaults: () => analyze({ decisions: {} }),
  pick(i) {
    state.pick = Number(i)
    state.reviewed = false
    world?.show(state.result, state.step, state.pick)
    paint()
  },
  // The brief is only printed if a fresh analysis still matches what was signed off.
  async print() {
    const signed = JSON.stringify(state.result)
    const data = await analyze()
    if (data && state.reviewed && JSON.stringify(data) === signed) print()
  },
  retry: () => retry?.(),
  help: () => modal(views.help()),
  formula: () => modal(views.formula(state.result)),
  close: () => $('#info').close(),
  zoom: way => zoom(way),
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
document.addEventListener('change', ({ target }) => {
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
document.addEventListener('input', ({ target }) => {
  if (target.id !== 'query') return
  state.query = target.value
  search()
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !$('#info').open) {
    if (!outside()) ACTIONS.leave()
    else if (state.stage === 'map' && state.look.level) zoom('out')
  }
  if (event.key === 'Enter' && event.target.id === 'query') $('#found button')?.click()
  if (state.stage === 'map' && !event.ctrlKey && !event.metaKey && '+=-'.includes(event.key)) zoom(event.key === '-' ? 'out' : 'in')
})
addEventListener('hashchange', () => state.people.length && route(location.hash))

/* ---------------------------------------------------------------- photos */

/** Shows a photo on the tag, the door and the island. It is kept in this browser only. */
async function photo(id, source, keep = true) {
  let image = null
  if (source) {
    image = new Image()
    image.src = source
    await image.decode()
  }
  if (source) state.photos[id] = source
  else delete state.photos[id]
  world?.face(id, image)
  if (keep) {
    try {
      if (source) localStorage.setItem('faith:photo:' + id, source)
      else localStorage.removeItem('faith:photo:' + id)
    } catch {
      tell('Photo added, but it will be gone after a refresh')
    }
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
    retry = () => { state.error = null; paint() }
    paint()
  }
}

async function loadPhotos() {
  for (const p of state.people) {
    let saved = null
    try { saved = localStorage.getItem('faith:photo:' + p.id) } catch { /* storage is off */ }
    if (saved || p.photo) await photo(p.id, saved || p.photo, false).catch(() => {})
  }
}

/* ---------------------------------------------------------------- glass */

const shapes = new Map()
const free = []
const TONES = {
  dark: { tint: [0.035, 0.036, 0.034], tintAmount: 0.7, frost: 0.85 },
  smoke: { tint: [0.03, 0.03, 0.03], tintAmount: 0.52, frost: 0.6 },
  acid: { tint: [0.776, 1, 0.102], tintAmount: 0.94, frost: 0.8 },
  paper: { tint: [0.914, 0.914, 0.874], tintAmount: 0.97, frost: 1 },
}
let glitch = 1
const kick = power => { glitch = Math.max(glitch, power) }

function lensForm(theme) {
  const { cut, corner, rim, wobble } = theme.lens
  return { cut, corner, rim, wobble, frost: 0, tint: [1, 1, 1], tintAmount: 0.015, goo: 34 }
}

/** Finds every glass element, moves its shape towards it and retires the rest. */
function follow(scrolled) {
  const seen = new Set()
  const theme = outside() ? null : THEMES[state.id]
  const source = $('#pill').getBoundingClientRect()
  for (const node of document.querySelectorAll('[data-glass]')) {
    const r = node.getBoundingClientRect()
    if (!r.width || !r.height) continue
    const key = node.dataset.glass
    seen.add(key)
    let s = shapes.get(key)
    if (!s) {
      s = new Shape()
      const x = source.width ? source.left + source.width / 2 : r.left + r.width / 2
      const y = source.width ? source.top + source.height / 2 : r.top + r.height / 2
      s.jump(x - 20, y - 8, x + 20, y + 8)
      s.born = calm.matches ? 0 : performance.now() + Number(node.dataset.late ?? 0)
      shapes.set(key, s)
    }
    s.gone = false
    s.fixed = node.hasAttribute('data-fixed')
    Object.assign(s, TONES[node.dataset.tone ?? 'dark'])
    const round = node.dataset.round
    s.cut = !round && theme ? theme.lens.cut : 0
    s.corner = round ? Number(round) : theme ? theme.corner : 26
    s.rim = Math.min(26, r.height * 0.4)
    s.glow = node.matches(':hover') ? 0.25 : 0
    if (performance.now() >= s.born) s.to(r.left, r.top, r.right, r.bottom)
    node.style.setProperty('--ready', performance.now() < s.born ? 0 : clamp(1 - (Math.abs(s.edge[2] - r.right) + Math.abs(s.edge[3] - r.bottom) + Math.abs(s.edge[0] - r.left)) / 260).toFixed(2))
  }
  for (const [key, s] of shapes) {
    if (!s.fixed && scrolled) {
      s.edge[1] -= scrolled
      s.edge[3] -= scrolled
    }
    if (seen.has(key)) continue
    if (!s.gone) {
      s.gone = true
      const x = source.width ? source.left + source.width / 2 : (s.edge[0] + s.edge[2]) / 2
      const y = source.width ? source.top + source.height / 2 : (s.edge[1] + s.edge[3]) / 2
      s.to(x - 1, y - 1, x + 1, y + 1)
      s.death = performance.now() + 700
    }
    if (performance.now() > s.death || calm.matches) shapes.delete(key)
  }
}

const islandShapes = new Map()
const cursor = Object.assign(new Shape({ corner: 99, frost: 0, tintAmount: 0.02, tint: [1, 1, 1], goo: 46, rim: 13, stiffness: 260, damping: 22 }), { size: 0 })
let pointer = { x: -200, y: -200, seen: false, down: null }

/** A bubble closes over the island under the pointer, and opens past the screen on the way in. */
function lenses(dt) {
  const list = []
  const env = world.env.x
  for (const island of world.islands) {
    const f = (island.screen = world.frame(island))
    const entering = world.active === island.id && env > 0.015
    const k = entering ? island.swell.x + clamp(env, 0, 1.2) ** 1.4 * 5.4 : clamp(island.swell.x, 0, 1.2)
    const w = f.w * k * 1.04
    const h = f.h * k * 1.04
    if (!island.holder.visible || (!entering && state.look.level === 0) || w < 6 || f.x + w < -80 || f.x - w > innerWidth + 80) continue
    if (entering && w > innerWidth * 1.15 && h > innerHeight * 1.15) continue
    let s = islandShapes.get(island.id)
    if (!s) islandShapes.set(island.id, (s = new Shape(lensForm(island.theme))))
    s.jump(f.x - w, f.y - h, f.x + w, f.y + h)
    const ratio = f.px / 13
    s.rim = island.theme.lens.rim * clamp(ratio, 0.45, 2.4) * clamp(k, 0.2, 1)
    s.corner = island.theme.lens.corner * clamp(ratio * k, 0.35, 8)
    s.wobble = calm.matches ? 0 : (island.theme.lens.wobble + Math.abs(island.swell.v) * 1.6 + Math.min(world.speed * 5, 16)) * clamp(ratio, 0.4, 2)
    s.goo = 30 * clamp(ratio, 0.4, 1.6)
    s.glow = entering ? 0 : island.swell.x * 0.35
    if (entering) list.behind = s
    else list.push(s)
  }
  if (pointer.seen && outside()) {
    const over = document.elementFromPoint(pointer.x, pointer.y)
    const free = over === $('#view') || over?.closest('[data-field], .home') || over === document.body || over === $('#stage')
    cursor.size += ((free && !over.closest('button') ? (pointer.down ? 30 : 20) : 2) - cursor.size) * Math.min(1, dt * 10)
    const r = cursor.size
    cursor.to(pointer.x - r, pointer.y - r, pointer.x + r, pointer.y + r)
    cursor.step(dt, calm.matches)
    if (r > 4) list.push(cursor)
  }
  return list
}

/** Names hang from their island or region like a drop about to fall. */
function tags() {
  const put = (node, x, y) => {
    const left = clamp(x - node.offsetWidth / 2, 12, innerWidth - node.offsetWidth - 12)
    const top = Math.min(y, innerHeight - node.offsetHeight - (world.portrait ? 92 : 26))
    node.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`
  }
  for (const node of document.querySelectorAll('[data-tag]')) {
    const f = world.byId.get(node.dataset.tag)?.screen
    if (f) put(node, f.x, f.y + f.h * 0.82)
  }
  const card = $('[data-card]')
  if (card) card.style.transform = `translate(${dock.x.toFixed(1)}px, ${dock.y.toFixed(1)}px)`
  for (const node of document.querySelectorAll('[data-zone]')) {
    const f = world.zoneFrame(REGIONS.find(r => r.id === node.dataset.zone))
    put(node, f.x, f.low - node.offsetHeight * 0.36)
  }
}

/* ---------------------------------------------------------------- map controls */

const stage = $('#stage')
const onMap = event => state.stage === 'map' && !event.target.closest('button, input, a, [data-solid], [data-card]')
const hashOf = item => (THEMES[item.id] && !REGIONS.includes(item) ? `#map/${item.region.id}/${item.id}` : '#map/' + item.id)

/** One step in or out, always towards something: the region or island nearest to `from`. */
function zoom(way, from) {
  if (!world || state.stage !== 'map') return
  const { level, region } = state.look
  if (way === 'out') {
    if (level) visit(level === 2 ? '#map/' + region : '#map')
    return
  }
  if (level === 2) return
  const at = from ? world.ground(from.x, from.y) : { x: world.cam.x, z: world.cam.z }
  const near = world.nearest(level ? world.islands.filter(i => i.region.id === region) : REGIONS, at)
  if (near) visit(hashOf(near.item))
}

function islandAt(x, y) {
  return world?.islands.find(i => i.screen && Math.abs(x - i.screen.x) < i.screen.w * 0.92 && Math.abs(y - i.screen.y) < i.screen.h * 0.92)
}
/** What a press at this point would open. */
function target(x, y) {
  if (state.look.level) return islandAt(x, y)
  const near = world.nearest(REGIONS, world.ground(x, y))
  return near.d < (world.portrait ? 18 : 27) ? near.item : null
}
function point(id) {
  const far = state.look.level === 0
  if (id === (far ? world.zone : world.hover)) return
  world.zone = far ? id : null
  world.hover = far ? null : id
  document.body.classList.toggle('aim', Boolean(id))
  const island = world.byId.get(id)
  if (island) world.ripple(island.at.x, island.at.z)
}

const touches = new Map()
let pinch = 0
const spread = () => {
  const [a, b] = [...touches.values()]
  return Math.hypot(a.x - b.x, a.y - b.y)
}
addEventListener('pointermove', event => {
  if (event.pointerType === 'mouse') Object.assign(pointer, { x: event.clientX, y: event.clientY, seen: true })
  if (!world) return
  world.pointer.x = (event.clientX / innerWidth) * 2 - 1
  world.pointer.y = (event.clientY / innerHeight) * 2 - 1
  liquid.uniforms.uLight.value.set(-0.35 - world.pointer.x * 0.8, -0.75 - world.pointer.y * 0.5)
  if (touches.has(event.pointerId)) touches.set(event.pointerId, { x: event.clientX, y: event.clientY })
  if (touches.size === 2) {
    const ratio = pinch ? spread() / pinch : 1
    if (ratio > 1.22 || ratio < 0.82) {
      const [a, b] = [...touches.values()]
      zoom(ratio > 1 ? 'in' : 'out', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
      pinch = 0
    }
    return
  }
  if (pointer.down) {
    const from = world.ground(pointer.down.x, pointer.down.y)
    const to = world.ground(event.clientX, event.clientY)
    world.pan.x = clamp(world.pan.x + from.x - to.x, -60, 60)
    world.pan.z = clamp(world.pan.z + from.z - to.z, -60, 60)
    pointer.moved += Math.abs(event.clientX - pointer.down.x) + Math.abs(event.clientY - pointer.down.y)
    pointer.down = { x: event.clientX, y: event.clientY }
    return
  }
  if (state.stage !== 'map' || event.pointerType !== 'mouse') return
  const label = event.target.closest?.('[data-tag], [data-zone]')
  point(label ? label.dataset.tag ?? label.dataset.zone : onMap(event) ? target(event.clientX, event.clientY)?.id ?? null : null)
})
addEventListener('pointerdown', event => {
  if (!world || !onMap(event)) return
  if (event.pointerType === 'touch') touches.set(event.pointerId, { x: event.clientX, y: event.clientY })
  if (touches.size === 2) {
    pinch = spread()
    pointer.down = null
    return
  }
  pointer.down = { x: event.clientX, y: event.clientY }
  pointer.moved = 0
})
addEventListener('pointerup', event => {
  touches.delete(event.pointerId)
  if (!world || !pointer.down) return
  pointer.down = null
  if (pointer.moved > 8) return settle()
  if (!onMap(event)) return
  const hit = target(event.clientX, event.clientY)
  if (hit) visit(hit.id === state.look.id ? '#' + hit.id : hashOf(hit))
  else {
    const p = world.ground(event.clientX, event.clientY)
    world.ripple(p.x, p.z)
  }
})
addEventListener('pointercancel', event => {
  touches.delete(event.pointerId)
  pointer.down = null
  if (world) world.pan.x = world.pan.z = 0
})
/** After a drag the map comes to rest on the nearest region or island in that direction. */
function settle() {
  const { level, region, id } = state.look
  const { pan } = world
  const here = level === 2 ? world.byId.get(id) : REGIONS.find(r => r.id === region)
  if (here && Math.hypot(pan.x, pan.z) > 3) {
    const [x, z] = here.spot ?? (world.portrait ? here.tall : here.at)
    const { item } = world.nearest(level === 2 ? world.islands : REGIONS, { x: x + pan.x * 1.7, z: z + pan.z * 1.7 })
    if (item !== here) return visit(hashOf(item))
  }
  pan.x = pan.z = 0
}

// One turn of the wheel is one step. What a trackpad sends afterwards is ignored.
const wheel = { sum: 0, at: 0, last: 0, until: 0, coasting: false }
addEventListener('wheel', event => {
  if (!world || state.stage !== 'map' || $('#info').open) return
  const now = performance.now()
  const size = Math.abs(event.deltaY)
  const pause = now - wheel.at > 110
  if (pause) Object.assign(wheel, { sum: 0, coasting: false })
  else if (size > wheel.last * 1.6) wheel.coasting = false
  wheel.at = now
  wheel.last = size
  if (now < wheel.until || wheel.coasting) return
  wheel.sum += event.deltaY
  if (Math.abs(wheel.sum) < 45) return
  zoom(wheel.sum < 0 ? 'in' : 'out', { x: event.clientX, y: event.clientY })
  Object.assign(wheel, { sum: 0, until: now + 420, coasting: true })
}, { passive: true })
ui.addEventListener('focusin', ({ target: node }) => {
  const label = node.closest('[data-tag], [data-zone]')
  if (world && state.stage === 'map' && label && node.matches(':focus-visible')) point(label.dataset.tag ?? label.dataset.zone)
})

/* ---------------------------------------------------------------- loop */

let previous = 0
let lastScroll = 0
function loop(now) {
  requestAnimationFrame(loop)
  if (document.hidden) return
  const dt = Math.min((now - previous) / 1000 || 0.016, 0.1)
  previous = now
  if (!world.flying) liquid.watch(dt)
  world.still = calm.matches
  world.update(dt)
  const list = lenses(dt)
  tags()
  follow(scrollY - lastScroll)
  lastScroll = scrollY
  for (const s of shapes.values()) {
    s.step(dt, calm.matches)
    if (now >= s.born) list.push(s)
  }
  glitch *= Math.exp(-dt * 3.4)
  liquid.uniforms.uGlitch.value = calm.matches || glitch < 0.02 ? 0 : glitch
  const accent = THEMES[state.id]?.accent
  liquid.uniforms.uAccent.value.set(outside() || !accent ? '#c6ff1a' : accent)
  liquid.render(world, list, world.time, list.behind)
}

addEventListener('resize', resize)
addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 12), { passive: true })

function resize() {
  liquid?.resize(innerWidth, innerHeight)
  world?.resize(innerWidth, innerHeight)
  fit()
  clear()
}

/** The figures of the other islands are printed one at a time, whenever the page is idle. */
function printAhead() {
  const queue = state.people.map(p => p.id)
  const next = () => {
    if (!queue.length) return
    if (!world.flying) world.prepare(queue.shift())
    setTimeout(() => requestIdleCallback(next), 250)
  }
  setTimeout(next, 1500)
}

async function begin() {
  retry = begin
  const people = await request('/api/cases')
  if (!people) return
  retry = null
  state.people = people
  await Promise.all(['900 40px Archivo', '700 20px "Space Mono"', '400 20px "Space Mono"', '400 20px "Permanent Marker"'].map(f => document.fonts.load(f, 'FULLșțăĂ?'))).catch(() => {})
  if (!world) {
    try {
      await loadArt()
      liquid = new Liquid(stage)
      world = new World(liquid, people, { still: calm.matches })
      resize()
      // Compile everything before the first visible frame, the sea and the islands included.
      world.warm(() => liquid.render(world, [], 0))
      printAhead()
      document.body.classList.add('glass')
      requestAnimationFrame(loop)
    } catch (error) {
      console.warn('3D is not available, using the plain version.', error)
      world = liquid = null
      document.body.classList.add('plain')
    }
  }
  document.body.classList.add('ready')
  loadPhotos()
  route(location.hash, false)
}
begin()
