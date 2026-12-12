import { clamp } from './kit.js'
import { Liquid, Shape } from './liquid.js'
import { World } from './scene.js'
import { loadArt } from './craft.js'
import { REGIONS, THEMES } from './worlds.js'
import { map } from './map-views.js'

/**
 * The map of the islands. app.js opens it through island.js and decides what is on the page.
 * This file draws the sea behind that page, moves the labels with it and turns a press, a
 * drag, the wheel or a pinch into an address. It draws only while the map is on screen.
 *
 * Every element with data-glass gets a liquid shape that follows it, so labels can stretch
 * and merge while the text stays real, selectable HTML.
 */

const $ = selector => document.querySelector(selector)
const FONTS = ['900 40px Archivo', '700 20px "Space Mono"', '400 20px "Space Mono"', '400 20px "Permanent Marker"']
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const TONES = {
  dark: { tint: [0.035, 0.036, 0.034], tintAmount: 0.7, frost: 0.85 },
  smoke: { tint: [0.03, 0.03, 0.03], tintAmount: 0.52, frost: 0.6 },
}
const hashOf = item => (item.region ? `#map/${item.region.id}/${item.id}` : '#map/' + item.id)

/**
 * `visit` opens an address. `lost` is called when the graphics card gives up.
 * The answer is used by app.js: `view` is the markup of a place on the map, `show` goes
 * there, `hide` stops drawing and `close` gives everything back.
 */
export async function openMap({ people: everyone, visit, lost }) {
  // A creator without a region has no island. The directory still lists them.
  const people = everyone.filter(p => REGIONS.some(r => r.id === p.region))
  const regions = REGIONS.filter(r => people.some(p => p.region === r.id))
  await Promise.all([loadArt(), ...FONTS.map(f => document.fonts.load(f, 'FULLșțăĂ?').catch(() => {}))])

  const stage = Object.assign(document.createElement('canvas'), { id: 'stage', hidden: true })
  stage.ariaHidden = 'true'
  document.body.prepend(stage)
  const events = new AbortController()
  const on = (name, act, more) => addEventListener(name, act, { signal: events.signal, ...more })
  let liquid = null
  let world = null
  let look = null
  let open = false
  let seen = false
  let frame = 0

  function close() {
    hide()
    events.abort()
    liquid?.renderer.dispose()
    liquid?.renderer.forceContextLoss()
    stage.remove()
  }
  try {
    liquid = new Liquid(stage)
    world = new World(liquid, people, { still: calm.matches })
    resize()
    // Compile everything before the first visible frame, the sea and the islands included.
    world.warm(() => liquid.render(world, [], 0))
  } catch (error) {
    close()
    throw error
  }
  stage.addEventListener('webglcontextlost', () => lost(), { signal: events.signal })

  /* -------------------------------------------------------------- places */

  const same = (a, b) => a && a.region === b.region && a.id === b.id

  function view(next) {
    if (look && !same(look, next)) seen = true
    return map({ people, regions, look: next, seen })
  }

  function show(next) {
    if (!same(look, next)) {
      look = next
      world.go('map', null, next)
    }
    if (!open) {
      open = true
      stage.hidden = false
      document.body.classList.add('on-map')
      glitch = Math.max(glitch, 0.35)
      previous = 0
      resize()
      frame = requestAnimationFrame(loop)
    }
    land()
  }

  function hide() {
    if (!open) return
    open = false
    seen = true
    cancelAnimationFrame(frame)
    stage.hidden = true
    document.body.classList.remove('on-map', 'aim')
    shapes.clear()
    touches.clear()
    pointer.down = null
    world.hover = world.zone = null
    world.pan.x = world.pan.z = 0
  }

  function resize() {
    document.documentElement.style.setProperty('--bar', $('#bar').offsetHeight + 'px')
    liquid.resize(innerWidth, innerHeight)
    world.resize(innerWidth, innerHeight)
  }

  /** The card of one creator rests under the island, clear of the corner controls. The title keeps its place too. */
  const dock = { x: 0, y: 0 }
  function land() {
    world.head = world.portrait ? ($('.trail').getBoundingClientRect().bottom + 12) / innerHeight : 0
    const card = $('[data-card]')
    if (!card) return
    const width = card.offsetWidth
    const corners = [...document.querySelectorAll('.trail, .zoom')].map(n => n.getBoundingClientRect()).filter(r => r.height)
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

  /* -------------------------------------------------------------- glass */

  const shapes = new Map()
  let glitch = 1

  /** Finds every glass element, moves its shape towards it and retires the rest. New ones pour out of the menu. */
  function follow() {
    const seen = new Set()
    const source = $('#bar .places').getBoundingClientRect()
    const x = source.left + source.width / 2
    const y = source.top + source.height / 2
    for (const node of document.querySelectorAll('#view [data-glass]')) {
      const r = node.getBoundingClientRect()
      if (!r.width || !r.height) continue
      const key = node.dataset.glass
      seen.add(key)
      let s = shapes.get(key)
      if (!s) {
        s = new Shape().jump(x - 20, y - 8, x + 20, y + 8)
        s.born = calm.matches ? 0 : performance.now() + Number(node.dataset.late ?? 0)
        shapes.set(key, s)
      }
      s.gone = false
      Object.assign(s, TONES[node.dataset.tone ?? 'dark'])
      s.corner = Number(node.dataset.round)
      s.rim = Math.min(26, r.height * 0.4)
      s.glow = node.matches(':hover') ? 0.25 : 0
      const waiting = performance.now() < s.born
      if (!waiting) s.to(r.left, r.top, r.right, r.bottom)
      node.style.setProperty('--ready', waiting ? 0 : clamp(1 - (Math.abs(s.edge[2] - r.right) + Math.abs(s.edge[3] - r.bottom) + Math.abs(s.edge[0] - r.left)) / 260).toFixed(2))
    }
    for (const [key, s] of shapes) {
      if (seen.has(key)) continue
      if (!s.gone) {
        s.gone = true
        s.to(x - 1, y - 1, x + 1, y + 1)
        s.death = performance.now() + 700
      }
      if (performance.now() > s.death || calm.matches) shapes.delete(key)
    }
  }

  const islandShapes = new Map()
  const cursor = Object.assign(new Shape({ corner: 99, frost: 0, tintAmount: 0.02, tint: [1, 1, 1], goo: 46, rim: 13, stiffness: 260, damping: 22 }), { size: 0 })
  const pointer = { x: -200, y: -200, seen: false, down: null, moved: 0 }

  /** A bubble closes over the island under the pointer, and another one follows the mouse. */
  function lenses(dt) {
    const list = []
    for (const island of world.islands) {
      const f = (island.screen = world.frame(island))
      const k = clamp(island.swell.x, 0, 1.2)
      const w = f.w * k * 1.04
      const h = f.h * k * 1.04
      if (!island.holder.visible || look.level === 0 || w < 6 || f.x + w < -80 || f.x - w > innerWidth + 80) continue
      const { cut, corner, rim, wobble } = island.theme.lens
      let s = islandShapes.get(island.id)
      if (!s) islandShapes.set(island.id, (s = new Shape({ cut, corner, rim, wobble, frost: 0, tint: [1, 1, 1], tintAmount: 0.015, goo: 34 })))
      s.jump(f.x - w, f.y - h, f.x + w, f.y + h)
      const ratio = f.px / 13
      s.rim = rim * clamp(ratio, 0.45, 2.4) * clamp(k, 0.2, 1)
      s.corner = corner * clamp(ratio * k, 0.35, 8)
      s.wobble = calm.matches ? 0 : (wobble + Math.abs(island.swell.v) * 1.6 + Math.min(world.speed * 5, 16)) * clamp(ratio, 0.4, 2)
      s.goo = 30 * clamp(ratio, 0.4, 1.6)
      s.glow = island.swell.x * 0.35
      list.push(s)
    }
    if (pointer.seen) {
      const free = document.elementFromPoint(pointer.x, pointer.y)?.closest('[data-field]')
      cursor.size += ((free ? (pointer.down ? 30 : 20) : 2) - cursor.size) * Math.min(1, dt * 10)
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
      const f = world.zoneFrame(regions.find(r => r.id === node.dataset.zone))
      put(node, f.x, f.low - node.offsetHeight * 0.3)
    }
  }

  /* -------------------------------------------------------------- map controls */

  const onMap = event => Boolean(event.target.closest?.('[data-field]'))

  /** One step in or out, always towards something: the region or island nearest to `from`. */
  function zoom(way, from) {
    if (!open) return
    const { level, region } = look
    if (way === 'out') {
      if (level) visit(level === 2 ? '#map/' + region : '#map')
      return
    }
    if (level === 2) return
    const at = from ? world.ground(from.x, from.y) : { x: world.cam.x, z: world.cam.z }
    const near = world.nearest(level ? world.islands.filter(i => i.region.id === region) : regions, at)
    if (near) visit(hashOf(near.item))
  }

  function islandAt(x, y) {
    return world.islands.find(i => i.screen && Math.abs(x - i.screen.x) < i.screen.w * 0.92 && Math.abs(y - i.screen.y) < i.screen.h * 0.92)
  }
  /** What a press at this point would open. */
  function target(x, y) {
    if (look.level) return islandAt(x, y)
    const near = world.nearest(regions, world.ground(x, y))
    return near.d < (world.portrait ? 18 : 27) ? near.item : null
  }
  function point(id) {
    const far = look.level === 0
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
  on('pointermove', event => {
    if (event.pointerType === 'mouse') Object.assign(pointer, { x: event.clientX, y: event.clientY, seen: true })
    if (!open) return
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
    if (event.pointerType !== 'mouse') return
    const label = event.target.closest?.('[data-tag], [data-zone]')
    point(label ? label.dataset.tag ?? label.dataset.zone : onMap(event) ? target(event.clientX, event.clientY)?.id ?? null : null)
  })
  on('pointerdown', event => {
    if (!open) return
    // A pinch may start on a label, because on a phone they cover much of the map.
    if (event.pointerType === 'touch' && event.target.closest('#view')) touches.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (touches.size === 2) {
      pinch = spread()
      pointer.down = null
      return
    }
    if (!onMap(event)) return
    pointer.down = { x: event.clientX, y: event.clientY }
    pointer.moved = 0
  })
  on('pointerup', event => {
    touches.delete(event.pointerId)
    if (!open || !pointer.down) return
    pointer.down = null
    if (pointer.moved > 8) return settle()
    if (!onMap(event)) return
    const hit = target(event.clientX, event.clientY)
    if (hit) visit(hit.id === look.id ? '#' + hit.id : hashOf(hit))
    else {
      const p = world.ground(event.clientX, event.clientY)
      world.ripple(p.x, p.z)
    }
  })
  on('pointercancel', event => {
    touches.delete(event.pointerId)
    pointer.down = null
    world.pan.x = world.pan.z = 0
  })
  /** After a drag the map comes to rest on the nearest region or island in that direction. */
  function settle() {
    const { level, region, id } = look
    const { pan } = world
    const here = level === 2 ? world.byId.get(id) : regions.find(r => r.id === region)
    if (here && Math.hypot(pan.x, pan.z) > 3) {
      const [x, z] = here.spot ?? (world.portrait ? here.tall : here.at)
      const { item } = world.nearest(level === 2 ? world.islands : regions, { x: x + pan.x * 1.7, z: z + pan.z * 1.7 })
      if (item !== here) return visit(hashOf(item))
    }
    pan.x = pan.z = 0
  }

  // One turn of the wheel is one step. What a trackpad sends afterwards is ignored.
  const wheel = { sum: 0, at: 0, last: 0, until: 0, coasting: false }
  on('wheel', event => {
    if (!open || $('#info').open) return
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
  on('focusin', ({ target: node }) => {
    const label = node.closest('[data-tag], [data-zone]')
    if (open && label && node.matches(':focus-visible')) point(label.dataset.tag ?? label.dataset.zone)
  })

  on('keydown', event => {
    if (!open || $('#info').open || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === 'Escape' && look.level) zoom('out')
    else if ('+=-'.includes(event.key)) zoom(event.key === '-' ? 'out' : 'in')
  })
  on('resize', () => {
    if (!open) return
    resize()
    land()
  })

  /* -------------------------------------------------------------- loop */

  let previous = 0
  function loop(now) {
    if (!open) return
    frame = requestAnimationFrame(loop)
    if (document.hidden) return
    const dt = previous ? Math.min((now - previous) / 1000, 0.1) : 0.016
    previous = now
    if (!world.flying) liquid.watch(dt)
    world.still = calm.matches
    world.update(dt)
    const list = lenses(dt)
    tags()
    follow()
    for (const s of shapes.values()) {
      s.step(dt, calm.matches)
      if (now >= s.born) list.push(s)
    }
    glitch *= Math.exp(-dt * 3.4)
    liquid.uniforms.uGlitch.value = calm.matches || glitch < 0.02 ? 0 : glitch
    liquid.render(world, list, world.time)
  }

  return { view, show, hide, close, zoom }
}
