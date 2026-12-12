import { clamp } from './kit.js'
import { Liquid, Shape } from './liquid.js'
import { World } from './scene.js'
import { THEMES } from './worlds.js'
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
  people: [], stage: 'map', id: null, step: 0, consent: false, result: null, pick: null, reviewed: false,
  pending: false, error: null, news: null, query: '', open: false, seen: false,
}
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

/** Nothing on screen changes until the new analysis has arrived. */
async function analyze(changes = {}) {
  const before = state.result
  const { promotion = 'exclude', prompt = 'keep' } = before?.rules ?? {}
  retry = () => analyze(changes)
  const data = await request('/api/analyze', {
    id: state.id, consent: state.consent, decisions: { promotion, prompt }, excludeGenerated: before?.excludeGenerated ?? true, ...changes,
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

const url = () => (state.stage === 'map' ? '#' : '#' + state.id + (state.stage === 'inside' ? '/' + STEPS[state.step] : ''))

function route(hash, moveFocus = true) {
  held = null
  const [id, step] = hash.replace(/^#/, '').split('/')
  const known = state.people.some(p => p.id === id)
  if (!known) {
    if (state.id) forget()
    state.stage = 'map'
  } else {
    if (id !== state.id) {
      forget()
      state.id = id
    }
    const n = STEPS.indexOf(step)
    const ready = state.result && n >= 0 && (n < 4 || (state.reviewed && state.pick !== null))
    state.stage = ready ? 'inside' : state.result && n === 4 ? 'inside' : 'door'
    if (state.stage === 'inside') state.step = ready ? n : 3
  }
  world?.go(state.stage, state.id)
  if (state.stage !== 'map') state.seen = true
  if (state.stage === 'inside') world?.show(state.result, state.step, state.pick)
  if (liquid && state.stage !== lastStage) kick(state.stage === 'map' ? 0.5 : 0.8)
  lastStage = state.stage
  if (url() !== location.hash && !(url() === '#' && !location.hash)) history.replaceState(null, '', url())
  paint()
  const view = url()
  if (view !== painted) scrollTo(0, 0)
  painted = view
  if (moveFocus) ui.querySelector('h1')?.focus({ preventScroll: true })
}
let lastStage = 'map'
let painted = ''

/** Leaving a creator discards everything that was decided there. */
function forget() {
  cancel()
  Object.assign(state, { consent: false, result: null, pick: null, reviewed: false, news: null, step: 0 })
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
  document.body.dataset.island = state.stage === 'map' ? '' : state.id
  const theme = THEMES[state.id]
  document.documentElement.style.setProperty('--accent', state.stage === 'map' || !theme ? '#c6ff1a' : theme.accent)
  replace($('#bar'), views.bar(state, person()))
  const key = state.stage + state.id + state.step
  const main = $('#view')
  const same = main.dataset.view === key
  main.dataset.view = key
  main.classList.toggle('same', same)
  replace(main, state.stage === 'map' ? views.map(state) : state.stage === 'door' ? views.door(state, person()) : views[STEPS[state.step]](state, person()))
  replace($('#pill'), views.pill(state, person()))
  if (state.stage === 'map') search()
  document.title = (state.stage === 'map' ? 'The map' : state.stage === 'door' ? person().name : `${views.STEPS[state.step].label}, ${person().name}`) + ' | FAITH Engine'
  const number = main.querySelector('[data-count]')
  if (number && !same && !calm.matches) countUp(number)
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
  const found = state.people.filter(p => [p.name, p.role, p.goal, p.topic].join(' ').toLowerCase().includes(words))
  if (world) world.filter = words ? new Set(found.map(p => p.id)) : null
  const list = $('#found')
  if (list) list.innerHTML = views.found(found)
  const count = $('#count')
  if (count) count.textContent = found.length
}

/* ---------------------------------------------------------------- actions */

const ACTIONS = {
  visit: arg => visit('#' + arg),
  map: () => visit('#'),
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
  list() {
    state.open = !state.open
    paint()
    if (state.open) $('#query')?.focus()
  },
  zoom(way) {
    if (world) world.zoom.goal *= way === 'in' ? 0.78 : 1.28
  },
  centre() {
    if (!world) return
    world.zoom.goal = 1
    world.pan.x.goal = world.pan.z.goal = 0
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
document.addEventListener('change', ({ target }) => {
  if (target.id === 'consent') {
    state.consent = target.checked
    paint()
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
    if (state.open) {
      ACTIONS.list()
      $('[data-key="list"]')?.focus()
    } else if (state.stage !== 'map') ACTIONS.map()
  }
  if (event.key === 'Enter' && event.target.id === 'query') $('#found button')?.click()
})
addEventListener('hashchange', () => state.people.length && route(location.hash))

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
  const theme = state.stage === 'map' ? null : THEMES[state.id]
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
    s.corner = round ? Number(round) : theme ? { vlad: 24, teo: 40, toni: 30, mara: 26, ivo: 5 }[state.id] ?? 26 : 26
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
const drops = []
const cursor = Object.assign(new Shape({ corner: 99, frost: 0, tintAmount: 0.02, tint: [1, 1, 1], goo: 46, rim: 13, stiffness: 260, damping: 22 }), { size: 0 })
let pointer = { x: -200, y: -200, seen: false, down: null }

/** The lenses over the islands, the droplets around them and the one under the pointer. */
function lenses(time, dt) {
  const list = []
  const env = world.env.x
  for (const island of world.islands) {
    const f = world.frame(island)
    const open = world.active === island.id && state.stage !== 'map'
    let s = islandShapes.get(island.id)
    if (!s) islandShapes.set(island.id, (s = new Shape(lensForm(island.theme))))
    island.screen = f
    if (!island.holder.visible || (!open && env > 0.6)) continue
    // Entering a world: the glass swells past the edges of the screen.
    const grow = open ? 1 + clamp(env, 0, 1.2) ** 2 * 4.2 : 1 - island.away.x * 0.99
    const k = grow * (1 + island.swell.x * 0.05)
    const w = f.w * k
    const h = f.h * k
    if (w < 3 || f.x + w < -80 || f.x - w > innerWidth + 80) continue
    if (open && w > innerWidth * 1.15 && h > innerHeight * 1.15) continue
    s.jump(f.x - w, f.y - h, f.x + w, f.y + h)
    const ratio = f.px / 13
    s.rim = island.theme.lens.rim * clamp(ratio, 0.45, 2.4)
    s.corner = island.theme.lens.corner * clamp(ratio * k, 0.35, 8)
    s.wobble = calm.matches ? 0 : (island.theme.lens.wobble + island.swell.x * 5 + Math.min(world.speed * 5, 16)) * clamp(ratio, 0.4, 2)
    s.goo = 34 * clamp(ratio, 0.4, 1.6)
    s.glow = island.swell.x * 0.5
    if (open && env > 0.03) list.behind = s
    else list.push(s)
  }
  if (env > 0.5) return list
  // Droplets leave an island, drift, and are taken back.
  const n = innerWidth < 700 ? 5 : 11
  for (let i = 0; i < n; i++) {
    const island = world.islands[i % world.islands.length]
    const f = island.screen
    const d = (drops[i] ??= new Shape({ corner: 99, frost: 0, tintAmount: 0.015, tint: [1, 1, 1], goo: 40, rim: 9, wobble: 0.6 }))
    if (state.stage !== 'map' && world.active !== island.id) continue
    const a = i * 2.4 + time * (0.16 + (i % 3) * 0.05)
    const out = 0.98 + Math.max(0, Math.sin(time * 0.55 + i * 1.9)) * 0.34
    const r = (6 + (i % 4) * 4) * clamp(f.px / 13, 0.5, 1.8) * island.show.x
    const x = f.x + Math.cos(a) * f.w * out
    const y = f.y + Math.sin(a) * f.h * out
    d.jump(x - r, y - r, x + r, y + r)
    list.push(d)
  }
  if (pointer.seen && state.stage === 'map') {
    const over = document.elementFromPoint(pointer.x, pointer.y)
    const free = over === $('#view') || over?.closest('[data-field]') !== null || over === document.body || over === $('#stage')
    cursor.size += ((free ? (pointer.down ? 34 : 24) : 2) - cursor.size) * Math.min(1, dt * 10)
    const r = cursor.size
    cursor.to(pointer.x - r, pointer.y - r, pointer.x + r, pointer.y + r)
    cursor.step(dt, calm.matches)
    if (r > 4) list.push(cursor)
  }
  return list
}

/** Name tags hang from their island like a drop about to fall. */
function tags() {
  for (const node of document.querySelectorAll('[data-tag]')) {
    const f = world.byId.get(node.dataset.tag)?.screen
    if (!f) continue
    const x = clamp(f.x, node.offsetWidth / 2 + 10, innerWidth - node.offsetWidth / 2 - 10)
    node.style.transform = `translate(${(x - node.offsetWidth / 2).toFixed(1)}px, ${(f.y + f.h * 0.9).toFixed(1)}px)`
  }
}

/* ---------------------------------------------------------------- map controls */

const stage = $('#stage')
const onMap = event => state.stage === 'map' && !event.target.closest('button, input, a, [data-solid]')

function islandAt(x, y) {
  return world?.islands.find(i => i.screen && (!world.filter || world.filter.has(i.id)) && Math.abs(x - i.screen.x) < i.screen.w * 0.92 && Math.abs(y - i.screen.y) < i.screen.h * 0.92)
}
addEventListener('pointermove', event => {
  if (event.pointerType === 'mouse') Object.assign(pointer, { x: event.clientX, y: event.clientY, seen: true })
  if (!world) return
  world.pointer.x = (event.clientX / innerWidth) * 2 - 1
  world.pointer.y = (event.clientY / innerHeight) * 2 - 1
  liquid.uniforms.uLight.value.set(-0.35 - world.pointer.x * 0.8, -0.75 - world.pointer.y * 0.5)
  if (pointer.down) {
    const from = world.ground(pointer.down.x, pointer.down.y)
    const to = world.ground(event.clientX, event.clientY)
    world.pan.x.goal += from.x - to.x
    world.pan.z.goal += from.z - to.z
    pointer.moved += Math.abs(event.clientX - pointer.down.x) + Math.abs(event.clientY - pointer.down.y)
    pointer.down = { x: event.clientX, y: event.clientY }
    return
  }
  const tag = event.target.closest?.('[data-tag]')
  const hit = state.stage === 'map' ? tag?.dataset.tag ?? (onMap(event) ? islandAt(event.clientX, event.clientY)?.id : null) : null
  if (hit !== world.hover) {
    world.hover = hit ?? null
    document.body.classList.toggle('aim', Boolean(hit))
    const island = world.byId.get(hit)
    if (island) world.ripple(island.at.x, island.at.z)
    for (const node of document.querySelectorAll('[data-tag]')) node.classList.toggle('near', node.dataset.tag === hit)
  }
})
addEventListener('pointerdown', event => {
  if (!world || !onMap(event)) return
  pointer.down = { x: event.clientX, y: event.clientY }
  pointer.moved = 0
})
addEventListener('pointerup', event => {
  if (!world || !pointer.down) return
  pointer.down = null
  if (pointer.moved > 8 || !onMap(event)) return
  const hit = islandAt(event.clientX, event.clientY)
  if (hit) visit('#' + hit.id)
  else {
    const p = world.ground(event.clientX, event.clientY)
    world.ripple(p.x, p.z)
  }
})
addEventListener('pointercancel', () => { pointer.down = null })
addEventListener('wheel', event => {
  if (!world || state.stage !== 'map' || event.target.closest('[data-solid]')) return
  world.zoom.goal *= Math.exp(clamp(event.deltaY, -120, 120) * 0.0016)
}, { passive: true })
ui.addEventListener('focusin', ({ target }) => {
  const id = target.closest('[data-tag]')?.dataset.tag
  if (!world || state.stage !== 'map' || !id || !target.matches(':focus-visible')) return
  world.hover = id
  const [x, z] = world.portrait ? THEMES[id]?.tall ?? [0, 0] : THEMES[id]?.map ?? [0, 0]
  world.pan.x.goal = x * 0.3
  world.pan.z.goal = world.portrait ? z : z * 0.3
})

/* ---------------------------------------------------------------- loop */

let previous = 0
let lastScroll = 0
function loop(now) {
  requestAnimationFrame(loop)
  if (document.hidden) return
  const dt = Math.min((now - previous) / 1000 || 0.016, 0.1)
  previous = now
  liquid.watch(dt)
  world.still = calm.matches
  world.update(dt)
  const list = lenses(world.time, dt)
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
  liquid.uniforms.uAccent.value.set(state.stage === 'map' || !accent ? '#c6ff1a' : accent)
  liquid.render(world.scene, world.camera, list, world.time, list.behind)
}

addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 12), { passive: true })

function resize() {
  liquid.resize(innerWidth, innerHeight)
  world.resize(innerWidth, innerHeight)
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
      liquid = new Liquid(stage)
      world = new World(liquid, people, { still: calm.matches })
      resize()
      addEventListener('resize', resize)
      // Compile everything before the first visible frame.
      world.update(0.016)
      liquid.render(world.scene, world.camera, [], 0)
      document.body.classList.add('glass')
      requestAnimationFrame(loop)
    } catch (error) {
      console.warn('3D is not available, using the plain version.', error)
      world = liquid = null
      document.body.classList.add('plain')
    }
  }
  document.body.classList.add('ready')
  route(location.hash, false)
}
begin()
