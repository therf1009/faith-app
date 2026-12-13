import { clamp } from './kit.js'
import { Liquid, Shape } from './liquid.js'
import { World } from './scene.js'
import { loadArt } from './craft.js'
import { REGIONS, THEMES } from './worlds.js'
import { map } from './map-views.js'

/**
 * Everything that is drawn in 3D: the wall of posts behind the feed and the list, the map, and
 * the island with its figures beside a profile or an analysis. app.js opens it through island.js
 * and decides what is on the page. This file draws behind that page, moves the labels with the
 * sea and turns a press, a drag, the wheel or a pinch into an address.
 *
 * Every element with data-glass gets a liquid shape that follows it, so panels can stretch,
 * split and merge while the text stays real, selectable HTML.
 */

const $ = selector => document.querySelector(selector)
const FONTS = ['900 40px Archivo', '700 20px "Space Mono"', '400 20px "Space Mono"', '400 20px "Permanent Marker"']
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const TONES = {
  dark: { tint: [0.035, 0.036, 0.034], tintAmount: 0.7, frost: 0.85 },
  smoke: { tint: [0.03, 0.03, 0.03], tintAmount: 0.52, frost: 0.6 },
  acid: { tint: [0.776, 1, 0.102], tintAmount: 0.94, frost: 0.8 },
  paper: { tint: [0.914, 0.914, 0.874], tintAmount: 0.97, frost: 1 },
}
const ACID = '#c6ff1a'
/** The glass of a post or a person has the ink of their island, a little darker than in print. */
const inks = new Map()
const inkOf = hex => inks.get(hex) ?? inks.set(hex, [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) * 0.8)).get(hex)
/** Where the camera stands for each page. */
const STAND = { intro: 'home', feed: 'home', list: 'home', map: 'map', profile: 'door', inside: 'inside' }
/** A region with a single island opens on that island. */
const hashOf = item => (item.region ? `#map/${item.region.id}/${item.id}` : item.home ? `#map/${item.id}/${item.home}` : '#map/' + item.id)

/**
 * `visit` opens an address. `lost` is called when the graphics card gives up.
 * The answer is used by app.js: `view` is the markup of a place on the map and `show` goes to a
 * place, `{ stage: 'intro' | 'feed' | 'list' | 'map' | 'profile' | 'inside', look, id, result, step, pick }`.
 * `face` hangs a photo on an island and `close` gives everything back.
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
  let at = { stage: null }
  let open = false
  let waitingForGlass = false
  let seen = false
  let frame = 0
  let entered = 0

  function close() {
    open = false
    cancelAnimationFrame(frame)
    document.body.classList.remove('on-map', 'aim', 'glass-ready')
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

  function pause() {
    if (!open) return
    cancelAnimationFrame(frame)
    open = false
    stage.hidden = true
    document.body.classList.remove('on-map', 'aim', 'glass-ready')
    shapes.clear()
  }

  function view(next, photos) {
    if (look && !same(look, next)) seen = true
    return map({ people, regions, look: next, seen, photos })
  }

  function show(next) {
    const was = at
    at = next
    const moved = was.stage !== at.stage || was.id !== at.id
    const id = world.byId.has(at.id) ? at.id : null
    // Without an island there is only the wall to stand at.
    const stand = at.id && !id ? 'home' : STAND[at.stage]
    if (at.stage === 'map') {
      if (moved || !same(look, at.look)) world.go('map', null, (look = at.look))
    } else if (moved) {
      if (at.stage === 'intro') seen = false
      if (stand !== 'home' || world.stage !== 'home') world.go(stand, id, at.look)
      look = at.look
    }
    if (moved) entered = performance.now()
    if (stand === 'inside' && (moved || was.result !== at.result || was.step !== at.step || was.pick !== at.pick)) world.show(at.result, at.step, at.pick)
    if (moved) glitch = Math.max(glitch, at.id ? 0.6 : 0.35)
    if (!open) {
      open = true
      fresh = true
      if (at.id) {
        world.cut()
        glitch = 0.3
      }
      liquid.uniforms.uRest.value = resting()
      stage.hidden = false
      waitingForGlass = true
      document.body.classList.add('on-map')
      previous = 0
      scrolled = scrollY
      resize()
      frame = requestAnimationFrame(loop)
      setTimeout(printAhead, 1500)
    }
    land()
  }
  function resize() {
    liquid.resize(innerWidth, innerHeight)
    world.resize(innerWidth, innerHeight)
  }

  /** The figures of the islands are printed one at a time, whenever the page is idle. */
  const queue = people.map(p => p.id)
  function printAhead() {
    if (!open || !queue.length) return
    if (!world.flying) world.prepare(queue.shift())
    setTimeout(() => (window.requestIdleCallback ?? setTimeout)(printAhead), 250)
  }

  async function hang(id, source) {
    const image = source && Object.assign(new Image(), { src: source })
    await image?.decode()
    world.face(id, image || null)
  }

  /** On a phone the menu is at the bottom, and the sea ends above it. */
  const floor = () => {
    const menu = $('#pill').getBoundingClientRect()
    return menu.height && menu.top > innerHeight / 2 ? menu.top : innerHeight
  }
  const ceiling = () => {
    const menu = $('#pill').getBoundingClientRect()
    return Math.max($('#bar .sticker').offsetHeight + 26, menu.top > innerHeight / 2 ? 0 : menu.bottom)
  }

  /** The card of one creator rests under the island, clear of the corner controls. The title keeps its place too. */
  const dock = { x: 0, y: 0 }
  function land() {
    if (at.id) {
      // The panels leave one part of the screen free, and the island fits beside them.
      const panel = $('#view .panels').getBoundingClientRect()
      world.free = world.portrait
        ? { l: 0.02, r: 0.98, t: (ceiling() + 6) / innerHeight, b: 0.45 }
        : { l: Math.round(panel.right + 6) / innerWidth, r: 0.985, t: (ceiling() + 14) / innerHeight, b: 0.95 }
    }
    if (at.stage !== 'map') return
    world.head = world.portrait ? ($('.trail').getBoundingClientRect().bottom + 12) / innerHeight : ceiling() / innerHeight
    const card = $('[data-card]')
    if (!card) return
    const width = card.offsetWidth
    const corners = [...document.querySelectorAll('.trail, .zoom')].map(n => n.getBoundingClientRect()).filter(r => r.height)
    const low = corners.filter(r => r.top > innerHeight / 2)
    const bottom = floor()
    const left = Math.max(0, ...low.filter(r => r.right < innerWidth / 2).map(r => r.right)) + 12
    const right = Math.min(innerWidth, ...low.filter(r => r.left > innerWidth / 2).map(r => r.left)) - 12
    // Between the corner controls when there is room for it, otherwise above them.
    const beside = right - left >= width
    dock.x = beside ? clamp((innerWidth - width) / 2, left, right - width) : (innerWidth - width) / 2
    dock.y = Math.min(bottom - 10, ...(beside ? [] : low.map(r => r.top))) - 14 - card.offsetHeight
    const over = world.portrait ? corners.filter(r => r.top < innerHeight / 2) : []
    world.middle = { t: Math.max(ceiling() + 8, ...over.map(r => r.bottom + 10)) / innerHeight, b: (dock.y - 14) / innerHeight }
  }

  /* -------------------------------------------------------------- glass */

  const shapes = new Map()
  let glitch = 1
  /** On the first frame the panels are already being read, so their glass is put in place at once. */
  let fresh = true
  let scrolled = 0

  /** Behind pages that are read the wall goes out of focus. */
  const resting = () => Number(at.stage === 'feed' || at.stage === 'list' || Boolean(at.id && !world.byId.has(at.id)))

  /** Finds every glass element, moves its shape towards it and retires the rest. */
  function follow(moved) {
    const found = new Set()
    const now = performance.now()
    const theme = THEMES[at.id]
    const source = ($('#pill .pill') ?? $('#bar')).getBoundingClientRect()
    const x = source.left + source.width / 2
    const y = source.top + source.height / 2
    for (const node of document.querySelectorAll('#view [data-glass]')) {
      const r = node.getBoundingClientRect()
      if (!r.width || !r.height) continue
      const key = node.dataset.glass
      // On long pages only what is near the screen has glass. The rest gets it as it comes closer.
      const lazy = node.hasAttribute('data-lazy')
      if (lazy && (r.bottom < -200 || r.top > innerHeight + 200)) {
        shapes.delete(key)
        continue
      }
      found.add(key)
      let s = shapes.get(key)
      if (!s) {
        const still = (fresh && at.stage !== 'map') || (lazy && now - entered > 600)
        // Posts and people swell where they stand, so that they can be read at once. Panels pour out of the menu.
        const [w, h] = [r.width * 0.1, r.height * 0.1]
        s = still ? new Shape().jump(r.left, r.top, r.right, r.bottom) : lazy ? new Shape().jump(r.left + w, r.top + h, r.right - w, r.bottom - h) : new Shape().jump(x - 20, y - 8, x + 20, y + 8)
        s.born = calm.matches || still ? 0 : now + Number(node.dataset.late ?? 0)
        shapes.set(key, s)
      } else if (moved && Math.abs(r.top - s.top + moved) < 2) {
        // It went along with the page. What sticks to the screen did not.
        s.edge[1] -= moved
        s.edge[3] -= moved
      }
      s.top = r.top
      s.gone = false
      Object.assign(s, TONES[node.dataset.tone ?? 'dark'])
      if (node.dataset.ink) Object.assign(s, { tint: inkOf(node.dataset.ink), tintAmount: 0.8 })
      const round = node.dataset.round
      const own = THEMES[node.dataset.theme] ?? theme
      s.cut = !round && own ? own.lens.cut : 0
      s.corner = round ? Number(round) : own ? own.corner + (lazy ? 8 : 0) : 26
      s.rim = Math.min(26, r.height * 0.4)
      s.glow = node.matches('a:hover, button:hover') ? 0.25 : 0
      const waiting = now < s.born
      if (!waiting) s.to(r.left, r.top, r.right, r.bottom)
      node.style.setProperty('--ready', waiting ? 0 : clamp(1 - (Math.abs(s.edge[2] - r.right) + Math.abs(s.edge[3] - r.bottom) + Math.abs(s.edge[0] - r.left)) / 260).toFixed(2))
    }
    for (const [key, s] of shapes) {
      if (found.has(key)) continue
      if (!s.gone) {
        s.gone = true
        s.to(x - 1, y - 1, x + 1, y + 1)
        s.death = now + 700
      }
      if (now > s.death || calm.matches) shapes.delete(key)
    }
    fresh = false
  }

  const islandShapes = new Map()
  const cursor = Object.assign(new Shape({ corner: 99, frost: 0, tintAmount: 0.02, tint: [1, 1, 1], goo: 46, rim: 13, stiffness: 260, damping: 22 }), { size: 0 })
  const pointer = { x: -200, y: -200, seen: false, down: null, moved: 0 }

  /** A bubble closes over the island under the pointer, and opens past the screen on the way in. Another one follows the mouse. */
  function lenses(dt) {
    const list = []
    const env = world.env.x
    for (const island of world.islands) {
      const f = (island.screen = world.frame(island))
      const entering = world.active === island.id && env > 0.015
      const k = entering ? island.swell.x + clamp(env, 0, 1.2) ** 1.4 * 5.4 : clamp(island.swell.x, 0, 1.2)
      const w = f.w * k * 1.04
      const h = f.h * k * 1.04
      if (!island.holder.visible || (!entering && look.level === 0) || w < 6 || f.x + w < -80 || f.x - w > innerWidth + 80) continue
      if (entering && w > innerWidth * 1.15 && h > innerHeight * 1.15) continue
      const { cut, corner, rim, wobble } = island.theme.lens
      let s = islandShapes.get(island.id)
      if (!s) islandShapes.set(island.id, (s = new Shape({ cut, corner, rim, wobble, frost: 0, tint: [1, 1, 1], tintAmount: 0.015, goo: 34 })))
      s.jump(f.x - w, f.y - h, f.x + w, f.y + h)
      const ratio = f.px / 13
      s.rim = rim * clamp(ratio, 0.45, 2.4) * clamp(k, 0.2, 1)
      s.corner = corner * clamp(ratio * k, 0.35, 8)
      s.wobble = calm.matches ? 0 : (wobble + Math.abs(island.swell.v) * 1.6 + Math.min(world.speed * 5, 16)) * clamp(ratio, 0.4, 2)
      s.goo = 30 * clamp(ratio, 0.4, 1.6)
      s.glow = entering ? 0 : island.swell.x * 0.35
      if (entering) list.behind = s
      else list.push(s)
    }
    if (pointer.seen && !at.id) {
      const over = document.elementFromPoint(pointer.x, pointer.y)
      const free = over?.closest('[data-field], .home') || over?.matches('html, body, #view, .home-page, .feed, .directory, .results, .people')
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
    const bottom = floor()
    const put = (node, x, y) => {
      const left = clamp(x - node.offsetWidth / 2, 12, innerWidth - node.offsetWidth - 12)
      const top = Math.min(y, bottom - node.offsetHeight - (world.portrait ? 62 : 26))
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

  const onMap = event => at.stage === 'map' && Boolean(event.target.closest?.('[data-field]'))

  /** One step in or out, always towards something: the region or island nearest to `from`. */
  function zoom(way, from) {
    if (!open || at.stage !== 'map') return
    const { level, region } = look
    if (way === 'out') {
      if (level) visit(level === 2 && !regions.find(r => r.id === region).home ? '#map/' + region : '#map')
      return
    }
    if (level === 2) return
    const spot = from ? world.ground(from.x, from.y) : { x: world.cam.x, z: world.cam.z }
    const near = world.nearest(level ? world.islands.filter(i => i.region.id === region) : regions, spot)
    if (near) visit(hashOf(near.item))
  }

  function islandAt(x, y) {
    return world.islands.find(i => i.screen && Math.abs(x - i.screen.x) < i.screen.w * 0.92 && Math.abs(y - i.screen.y) < i.screen.h * 0.92)
  }
  /** What a press at this point would open. */
  function target(x, y) {
    if (look.level) return islandAt(x, y)
    const near = world.nearest(regions, world.ground(x, y))
    return near.d < (near.item.reach?.[world.portrait ? 1 : 0] ?? (world.portrait ? 18 : 27)) ? near.item : null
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
    if (at.stage !== 'map' || event.pointerType !== 'mouse') return
    const label = event.target.closest?.('[data-tag], [data-zone]')
    point(label ? label.dataset.tag ?? label.dataset.zone : onMap(event) ? target(event.clientX, event.clientY)?.id ?? null : null)
  })
  on('pointerdown', event => {
    if (!open || at.stage !== 'map') return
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
    if (!open || at.stage !== 'map' || document.querySelector('dialog[open]')) return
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
    if (open && at.stage === 'map' && label && node.matches(':focus-visible')) point(label.dataset.tag ?? label.dataset.zone)
  })

  on('keydown', event => {
    if (!open || at.stage !== 'map' || document.querySelector('dialog[open]') || event.ctrlKey || event.metaKey || event.altKey) return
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
    follow(scrollY - scrolled)
    scrolled = scrollY
    for (const s of shapes.values()) {
      s.step(dt, calm.matches)
    }
    // There is room for thirty pieces of glass. Those on their way out give theirs up first.
    for (const gone of [false, true]) for (const s of shapes.values()) if (s.gone === gone && now >= s.born) list.push(s)
    const rest = liquid.uniforms.uRest
    rest.value += (resting() - rest.value) * (calm.matches ? 1 : Math.min(1, dt * 4))
    glitch *= Math.exp(-dt * 3.4)
    liquid.uniforms.uGlitch.value = calm.matches || glitch < 0.02 ? 0 : glitch
    liquid.uniforms.uAccent.value.set(THEMES[at.id]?.accent ?? ACID)
    liquid.render(world, list, world.time, list.behind)
    // Keep reading the CSS panels on first load and after a pause. With
    // reduced motion the first rendered frame already has full opacity.
    if (waitingForGlass && open && Number(getComputedStyle(stage).opacity) === 1) {
      document.body.classList.add('glass-ready')
      waitingForGlass = false
    }
  }

  return { view, show, close, pause, zoom, face: hang }
}
