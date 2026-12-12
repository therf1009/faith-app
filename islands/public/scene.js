import * as THREE from './vendor/three.js'
import { share, Spring, TAU, canvasTexture, clamp, dice, ease, glow, lerp, light, ring } from './kit.js'
import { Troupe, cast, standee } from './cast.js'
import { LEVEL, Water } from './water.js'
import { CLOCK, hang } from './craft.js'
import { REGIONS, THEMES, place } from './worlds.js'

/**
 * The world behind the interface. Home is The Corridor, a wall of posts. The sea then
 * floods it and the paper islands unfold. Inside one, each response is one figure.
 */

const INK = '#0a0a0a'
const BONE = '#e6e6dc'
const ACID = '#c6ff1a'
const NOISE = [
  'great content!', 'follow for follow', 'link in bio', 'check my profile', 'this is the one', 'love this!! DM for collab', 'insane talent',
  'nice post', 'W', 'first', 'sub4sub', 'amazing work, follow back?', 'legend', 'who’s here in 2026', 'so true', 'bro what', 'fire', 'pls notice me',
  'this deserves more views', 'real', 'omg same', '+1', 'wow nice', 'banger', 'keep it up', 'DM me', 'queen', 'fr fr', 'check bio', 'instant followers', 'hello??', 'anyone home?',
]
const CAPACITY = 440
const CARDS = 180
const GATE = 2.45

/** Camera positions inside a world, one per step. */
const VIEWS = [
  { az: -0.3, el: 0.4, dist: 20, y: 1.5 },
  { az: 0.36, el: 0.62, dist: 19, y: 0.9 },
  { az: -0.52, el: 0.72, dist: 19.5, y: 0.7 },
  { az: 0.06, el: 0.4, dist: 20, y: 1.2 },
  { az: 0, el: 0.95, dist: 21, y: 0.5 },
]

function floorTexture() {
  const roll = dice(404)
  return canvasTexture(4096, 2560, (c, w, h) => {
    c.fillStyle = INK
    c.fillRect(0, 0, w, h)
    // FULL. is stretched to the edges of the map, as on the board.
    c.save()
    c.fillStyle = BONE
    c.font = '900 800px Archivo'
    c.textBaseline = 'alphabetic'
    const word = 'FULL.'
    const width = c.measureText(word).width
    c.translate(w * 0.205, h * 0.815)
    c.scale((w * 0.585) / width, 2.72)
    c.fillText(word, 0, 0)
    c.restore()

    // Graphic scraps, half random and placed by the same seed every time.
    const put = (x, y, turn, draw) => {
      c.save()
      c.translate(x * w, y * h)
      c.rotate(turn)
      draw()
      c.restore()
    }
    c.globalCompositeOperation = 'difference'
    for (let i = 0; i < 120; i++) {
      put(roll(-0.02, 1), roll(), roll(-0.16, 0.16), () => {
        const size = roll(18, 40)
        const text = `@u_${Math.floor(roll(1000, 99999999))} ${NOISE[Math.floor(roll(NOISE.length))]}`
        c.font = `${roll() > 0.6 ? 700 : 400} ${size}px "Space Mono"`
        c.fillStyle = '#fff'
        if (i % 7 === 0) {
          c.fillRect(-12, -size, c.measureText(text).width + 24, size * 1.45)
          c.fillStyle = '#111'
        }
        c.fillText(text, 0, 0)
      })
    }
    c.globalCompositeOperation = 'source-over'
    put(0.73, 0.115, -0.06, () => {
      c.fillStyle = BONE
      c.fillRect(-250, -80, 520, 160)
      c.fillStyle = INK
      c.font = '700 44px "Space Mono"'
      c.fillText('ROOM 01 · FULL', -215, -14)
      c.fillText('OCCUPANCY: 5', -215, 44)
    })
    put(0.225, 0.135, -0.05, () => {
      c.fillStyle = ACID
      c.beginPath()
      c.moveTo(-220, -84)
      c.lineTo(250, -100)
      c.lineTo(232, 78)
      c.lineTo(-205, 96)
      c.fill()
      c.fillStyle = INK
      c.font = '700 54px "Space Mono"'
      c.fillText('NOISE FLOOR', -178, 18)
    })
    // Halftone sun, barcode, registration marks, arrows.
    put(0.5, 0.93, 0, () => {
      c.fillStyle = '#ff7a1a'
      for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) {
        const d = Math.hypot(i, j) / 14
        if (d < 1) {
          c.beginPath()
          c.arc(i * 15, j * 15, 8 * (1 - d) + 1, 0, TAU)
          c.fill()
        }
      }
    })
    put(0.4, 0.09, 0, () => {
      c.fillStyle = BONE
      for (let x = 0; x < 420;) {
        const bar = 3 + Math.floor(roll(11))
        c.fillRect(x, 0, bar, 100)
        x += bar + 4 + Math.floor(roll(9))
      }
    })
    c.strokeStyle = BONE
    c.lineWidth = 5
    for (const [x, y] of [[0.02, 0.5], [0.98, 0.52], [0.5, 0.08], [0.215, 0.88], [0.79, 0.88], [0.215, 0.2], [0.79, 0.2]]) put(x, y, 0, () => {
      c.beginPath()
      c.arc(0, 0, 30, 0, TAU)
      c.moveTo(-52, 0)
      c.lineTo(52, 0)
      c.moveTo(0, -52)
      c.lineTo(0, 52)
      c.stroke()
    })
    put(0.965, 0.5, Math.PI / 2, () => {
      c.fillStyle = '#ff7a1a'
      c.fillRect(-1100, -60, 2200, 220)
      c.fillStyle = INK
      c.font = '900 120px Archivo'
      c.fillText('KEEP GOING →  KEEP GOING →  KEEP GOING →', -1060, 90)
    })
    c.fillStyle = 'rgba(0,0,0,.16)'
    for (let y = 0; y < h; y += 8) c.fillRect(0, y, w, 3)
  })
}

function tapeTexture(text, bg) {
  return canvasTexture(2048, 160, (c, w, h) => {
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    c.fillStyle = INK
    c.font = '900 108px Archivo'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const natural = c.measureText(text).width
    c.setTransform((w * 0.97) / natural, 0, 0, 1, w / 2, 0)
    c.fillText(text, 0, h / 2 + 8)
    c.setTransform(1, 0, 0, 1, 0, 0)
  })
}

function commentAtlas() {
  return canvasTexture(1024, 2048, (c, w, h) => {
    const roll = dice(90)
    c.clearRect(0, 0, w, h)
    NOISE.forEach((text, i) => {
      const y = i * 64
      const bg = i % 5 === 0 ? ACID : i % 3 === 0 ? INK : BONE
      c.fillStyle = bg
      c.fillRect(0, y + 4, w, 56)
      c.fillStyle = bg === INK ? BONE : INK
      c.font = '700 34px "Space Mono"'
      const line = `@u_${Math.floor(roll(10000, 99999999))} ${text}`
      c.fillText((line + '  ×  ').repeat(4), 14, y + 44)
    })
  })
}

export class World {
  constructor(liquid, people, { still = false } = {}) {
    this.liquid = liquid
    this.still = still
    this.time = 0
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.5, 600)
    this.probe = new THREE.PerspectiveCamera(30, 1, 0.5, 600)
    this.view = { az: 0, el: 1 }
    this.stage = 'home'
    this.step = 0
    this.active = null
    this.hover = null
    this.zone = null
    this.look = { level: 0, region: null, id: null }
    this.pan = { x: 0, z: 0 }
    this.pointer = { x: 0, y: 0 }
    this.env = new Spring(0, 30)
    this.flood = new Spring(0, 3.2, 3.1)
    this.cam = { x: 0, y: 0, z: 1, dist: 170, az: 0.5, el: 1.2, fov: 30, shiftX: 0, shiftY: 0 }
    this.flight = { from: { ...this.cam }, goal: null, t: 1, time: 1, key: '' }
    this.drag = { x: new Spring(0, 160), z: new Spring(0, 160) }
    this.lean = { x: new Spring(0, 24), y: new Spring(0, 24) }
    /** The part of the screen that panels leave free, as fractions. */
    this.free = { l: 0, r: 1, t: 0, b: 1 }
    this.middle = { t: 0.1, b: 0.78 }
    /** Where the menu or the title over the map ends, as a fraction. The map starts below it. */
    this.head = 0
    this.liquid.renderer.shadowMap.autoUpdate = false
    this.#environment()
    this.#floor()
    this.#tapes()
    this.#islands(people)
    this.#comments()
    this.#audience()
    this.hidden = [this.water.mesh, this.sky, this.floor, this.comments, ...this.tapes.map(t => t.mesh)]
  }

  #environment() {
    // Softboxes for reflections.
    const studio = new THREE.Scene()
    studio.background = new THREE.Color('#1a1a1c')
    for (const [x, y, z, w, h, k] of [[0, 9, 0, 9, 9, 5], [-9, 3, 3, 4, 8, 3.4], [9, 2, -2, 3, 9, 2.6], [0, 2, 10, 12, 3, 1.4]]) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow('#ffffff', k, { side: THREE.DoubleSide }))
      panel.position.set(x, y, z)
      panel.lookAt(0, 0, 0)
      studio.add(panel)
    }
    const pmrem = new THREE.PMREMGenerator(this.liquid.renderer)
    this.scene.environment = pmrem.fromScene(studio, 0.05).texture
    this.scene.environmentIntensity = 0.5
    pmrem.dispose()

    this.hemi = new THREE.HemisphereLight('#ffffff', '#3a3a40', 0.85)
    this.sun = new THREE.DirectionalLight('#ffffff', 2.15)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    this.sun.shadow.bias = -0.0006
    this.sun.shadow.normalBias = 0.05
    this.sun.shadow.camera.near = 1
    this.sun.shadow.camera.far = 120
    this.scene.add(this.hemi, this.sun, this.sun.target)

    this.sky = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 32), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, env: { value: 0 }, time: { value: 0 } },
      vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */ `
        uniform vec3 top, mid, low; uniform float env, time; varying vec3 vDir;
        void main() {
          float h = vDir.y + .03 * sin(vDir.x * 7. + time * .2) + .02 * sin(vDir.z * 11. - time * .15);
          vec3 c = mix(low, mid, smoothstep(-.62, -.12, h));
          c = mix(c, top, smoothstep(-.16, .34, h));
          gl_FragColor = vec4(mix(vec3(.004, .008, .01), c, env), 1.);
        }`,
    }))
    this.sky.renderOrder = -10
    this.scene.add(this.sky)
  }

  #floor() {
    const texture = floorTexture()
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(112, 70), new THREE.ShaderMaterial({
      transparent: true,
      uniforms: { map: { value: texture }, time: { value: 0 }, wake: { value: new THREE.Vector4() } },
      vertexShader: 'varying vec2 vUv; varying vec3 vPos; void main() { vUv = uv; vec4 p = modelMatrix * vec4(position, 1.); vPos = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: /* glsl */ `
        uniform sampler2D map; uniform float time; uniform vec4 wake;
        varying vec2 vUv; varying vec3 vPos;
        float hash(float n) { return fract(sin(n * 91.7) * 43758.5); }
        void main() {
          vec2 uv = vUv;
          // The print never holds still: thin slices slip sideways now and then.
          float beat = floor(time * 7.);
          float row = floor(vUv.y * 46.);
          float slip = step(.965, hash(row + beat * 3.1)) * (hash(row * 1.7 + beat) - .5);
          uv.x += slip * .05;
          // A ring runs outward from the pointer or a pressed island.
          float d = distance(vPos.xz, wake.xy);
          float wave = sin((d - wake.z) * 1.6) * exp(-abs(d - wake.z) * .55) * wake.w;
          uv += normalize(vPos.xz - wake.xy + .001) * vec2(1., -1.) * wave * .006;
          vec3 c = vec3(texture2D(map, uv + vec2(slip * .006 + wave * .002, 0.)).r, texture2D(map, uv).g, texture2D(map, uv - vec2(slip * .006 + wave * .002, 0.)).b);
          c *= .86;
          vec2 edge = smoothstep(vec2(0.), vec2(.05), vUv) * smoothstep(vec2(0.), vec2(.05), 1. - vUv);
          gl_FragColor = vec4(c, edge.x * edge.y);
        }`,
    }))
    this.floor.rotation.x = -Math.PI / 2
    this.floor.position.y = -3.4
    this.scene.add(this.floor)
    this.wake = { r: 99, x: 0, z: 0, power: 0 }
    this.water = new Water(this.liquid.renderer, texture)
    this.scene.add(this.water.mesh)
  }

  #tapes() {
    const strip = (text, bg, path, width, speed, repeat) => {
      const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)))
      const n = 220
      const g = new THREE.PlaneGeometry(1, 1, n, 1)
      const pos = g.attributes.position
      const side = new THREE.Vector3()
      const up = new THREE.Vector3(0, 1, 0)
      for (let i = 0; i <= n; i++) {
        const p = curve.getPointAt(i / n)
        side.crossVectors(curve.getTangentAt(i / n), up).normalize().multiplyScalar(width / 2)
        // A slow twist gives the tape a lit and a dark side.
        const lift = Math.sin((i / n) * 9) * width * 0.14
        pos.setXYZ(i, p.x - side.x, p.y + lift, p.z - side.z)
        pos.setXYZ(i + n + 1, p.x + side.x, p.y - lift, p.z + side.z)
      }
      const map = tapeTexture(text, bg)
      map.wrapS = THREE.RepeatWrapping
      map.repeat.x = repeat
      const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, transparent: true }))
      this.scene.add(mesh)
      return { mesh, map, speed }
    }
    this.tapes = [
      strip('HELLO? × ANYONE HOME? × HELLO? × ANYONE HOME? × ', ACID, [[-62, -2.2, 12], [-34, -1.4, 18], [-8, -2, 17.5], [14, -0.8, 18.2], [36, -1.9, 13], [62, -1, 3]], 2.5, 0.012, 6),
      strip('POSTED 40 TIMES TODAY × POSTED 40 TIMES TODAY × ', BONE, [[-62, -1.2, 3], [-36, -2.2, 7.5], [-21, -1.2, 5.6], [-2, -2.1, 0.4], [12, -1.4, -1.2], [30, -2, 2.4], [62, -1, 14]], 2, -0.009, 6),
      strip('MADE BY A PERSON × WHO IS REALLY HERE? × MADE BY A PERSON × ', '#ff7a1a', [[-62, -2, -9], [-34, -1.5, -17], [-9, -2.2, -17.2], [10, -1.6, -18], [34, -2.3, -14], [62, -1.5, -20]], 1.7, 0.01, 5),
    ]
  }

  #islands(people) {
    this.islands = people.map((person, i) => {
      const theme = THEMES[person.id] ?? THEMES[Object.keys(THEMES)[i % Object.keys(THEMES).length]]
      const world = theme.build()
      const holder = new THREE.Group()
      holder.add(world.group)
      this.scene.add(holder)
      return { id: person.id, name: person.name, region: REGIONS.find(r => r.id === person.region) ?? REGIONS[0], spot: [0, 0], theme, world, holder, phase: i * 1.37, swell: new Spring(0, 90, 11), show: new Spring(0, 34, 8), large: new Spring(theme.large ?? 1, 30), away: new Spring(0, 30), at: new THREE.Vector3() }
    })
    this.byId = new Map(this.islands.map(i => [i.id, i]))
    // One coloured lamp for all of them. The number of lights may never change: a new
    // light makes the graphics card compile every material again, in the middle of a move.
    this.lamp = new THREE.PointLight('#ffffff', 0, 22, 1.8)
    this.scene.add(this.lamp)
  }

  #comments() {
    const roll = dice(12)
    const count = 150
    const g = new THREE.PlaneGeometry(1, 1)
    const cell = new Float32Array(count * 2)
    this.bits = []
    for (let i = 0; i < count; i++) {
      const length = roll(1.6, 3.6)
      cell[i * 2] = Math.floor(roll(NOISE.length))
      cell[i * 2 + 1] = length
      this.bits.push({
        length, height: roll(0.22, 0.36), y: roll(-2, 3.4), way: roll() > 0.5 ? 1 : -1, tilt: roll(-0.4, 0.4), x: roll(-48, 48), z: roll(-26, 24), dash: roll(0.4, 1.8),
      })
    }
    g.setAttribute('cell', new THREE.InstancedBufferAttribute(cell, 2))
    this.comments = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: true,
      uniforms: { map: { value: commentAtlas() }, fade: { value: 1 } },
      vertexShader: `attribute vec2 cell; varying vec2 vUv;
        void main() { vUv = vec2(uv.x * cell.y * .16, (31. - cell.x + .08 + uv.y * .84) / 32.); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
      fragmentShader: 'uniform sampler2D map; uniform float fade; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(map, vUv).rgb * .85, fade); }',
    }), count)
    this.comments.frustumCulled = false
    this.scene.add(this.comments)
  }

  #audience() {
    this.crowd = new THREE.Group()
    this.scene.add(this.crowd)
    this.pawns = new Troupe(standee(0.46, 0.6, 0.06, 4, -0.03), CAPACITY)
    this.bots = new Troupe(standee(0.42, 0.42, 0.04, 3, -0.5), CAPACITY)
    this.cards = new Troupe(standee(0.5, 0.65, 0.05, 3, -0.04), CARDS)
    this.arches = new Troupe(standee(2.12, 2.54, 0.16, 6, -0.02), 3)
    this.crowd.add(this.pawns, this.bots, this.cards, this.arches)
    this.agents = []
    this.works = []
    const tape = canvasTexture(512, 64, (c, w, h) => {
      c.fillStyle = '#ff7a1a'
      c.fillRect(0, 0, w, h)
      c.fillStyle = INK
      c.font = '900 44px Archivo'
      c.fillText('BLOCKED × BLOCKED × BLOCKED', 8, 48)
    })
    this.gates = [0, 1, 2].map(i => {
      const g = new THREE.Group()
      const veil = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.5), light('#ffffff', 0.3))
      veil.position.set(0, 0.75, -0.12)
      g.add(veil)
      const cross = [-0.5, 0.5].map(a => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.28), new THREE.MeshBasicMaterial({ map: tape, side: THREE.DoubleSide }))
        m.position.set(0, 1.1, 0.14 + a * 0.02)
        m.rotation.z = a
        g.add(m)
        return m
      })
      g.visible = false
      this.crowd.add(g)
      return { g, veil, cross, shade: new THREE.Color('#888'), show: new Spring(0, 60, 10), x: (i - 1) * GATE }
    })
    this.#dress(this.islands[0].id)
    this.beacon = new THREE.Mesh(ring(1, 0.05, 64), glow(ACID, 1.4))
    this.beacon.rotation.x = -Math.PI / 2
    this.beacon.visible = false
    this.crowd.add(this.beacon)
  }

  /** The figures change costume with the island. */
  #dress(id) {
    const { person, noise, work, gate, spot, swarm } = cast(id)
    this.swarm = swarm
    this.pawns.dress(person, spot)
    this.bots.dress(noise, spot)
    this.cards.dress(work, spot)
    this.arches.dress(gate, spot)
  }

  /** Puts a creator's photo on their island, or takes it down. */
  face(id, image) {
    const island = this.byId.get(id)
    if (island) hang(island.world, island.theme, image)
  }

  /* ---------------------------------------------------------------- state */

  /** `look` says how deep the map is open: 0 all regions, 1 one region, 2 one island. */
  go(stage, id = this.active, look = this.look) {
    this.stage = stage
    this.look = look
    this.pan.x = this.pan.z = 0
    if (stage === 'map' || stage === 'home') this.hover = this.zone = null
    if (id) this.active = id
    this.env.goal = stage === 'inside' ? 1 : 0
    this.flood.goal = stage === 'home' ? 0 : 1
    if (stage === 'home') this.born = null
    else this.born ??= this.clock ?? 0
    if (stage !== 'inside') this.#empty()
    const island = this.byId.get(this.active)
    if (stage === 'door') this.prepare(id)
    if (island && (stage === 'door' || stage === 'inside')) this.ripple(island.at.x, island.at.z)
  }

  /** Skips the flight, for a scene that opens over an ordinary page. */
  cut() {
    this.flight.key = ''
    this.flood.set(this.flood.goal)
    this.env.set(this.env.goal)
    if (this.stage !== 'home') this.born = -9
  }

  ripple(x, z) {
    Object.assign(this.wake, { x, z, r: 0, power: 1 })
  }

  #empty() {
    this.agents.forEach(a => { a.leaving = true })
    this.works.forEach(w => { w.leaving = true })
    this.result = null
  }

  /** One figure per response in the latest period, or per few in a large audience. One card per external work. */
  show(result, step, pick) {
    const island = this.byId.get(this.active)
    const fresh = !this.result
    this.result = result
    // A report may show the same five scenes in another order.
    this.step = step = result.order?.[step] ?? step
    this.pick = pick
    if (fresh) {
      const { current } = result
      const kinds = []
      const per = share(current)
      for (const g of current.groups) for (let i = 0; i < Math.round(g.count / per); i++) kinds.push(g.id)
      while (kinds.length < Math.round(current.observed / per)) kinds.push('reader')
      const roll = dice(3)
      this.agents = kinds.slice(0, CAPACITY).map((kind, i) => ({
        kind, i, size: 0, p: new THREE.Vector3(roll(-1, 1), -1, roll(1, 3)), v: new THREE.Vector3(roll(-3, 3), roll(5, 11), roll(-2, 3)), goal: new THREE.Vector3(), delay: roll(0.9), spin: roll(TAU), r: roll(), shade: new THREE.Color('#888'),
      }))
      const m = current.market
      const origin = i => (i < m.generated ? 'generated' : i < m.generated + m.assisted ? 'assisted' : i < m.generated + m.assisted + m.unknown ? 'unknown' : 'documented')
      const order = Array.from({ length: Math.min(m.works, CARDS) }, (_, i) => [roll(), origin(i)]).sort((a, b) => a[0] - b[0])
      this.works = order.map(([r, kind], i) => ({ kind, i, r, size: 0, drop: new Spring(0, 40, 7), shade: new THREE.Color('#888') }))
      this.crowd.position.copy(island.holder.position)
      this.#dress(island.id)
    }
    this.#arrange()
  }

  #arrange() {
    const { rules, current, options } = this.result
    const per = share(current)
    const kept = a => a.kind === 'reader' || rules[a.kind] !== 'exclude'
    const inside = this.agents.filter(kept)
    const outside = this.agents.filter(a => !kept(a))
    const scatter = (list, place) => list.forEach((a, n) => {
      place(a, n)
      a.kept = kept(a)
      a.wait = a.delay + Math.random() * 0.25
    })
    const gone = new Set(this.agents.filter(a => a.goal.y < -2))
    const spiral = (n, gap) => [Math.sqrt(n + 0.5) * gap * Math.cos(n * 2.39996), Math.sqrt(n + 0.5) * gap * Math.sin(n * 2.39996)]

    if (this.step === 0) {
      // Towers: one per post, counted people below, set aside above.
      const posts = current.perPost
      const gap = Math.min(0.98, 8.4 / posts.length)
      let a = 0
      let b = 0
      let own = 0
      let rest = 0
      posts.forEach((post, p) => {
        const x = (p - (posts.length - 1) / 2) * gap
        const stack = (list, base, n) => scatter(list, (agent, k) => agent.goal.set(x + ((k % 2) - 0.5) * 0.33, base + Math.floor(k / 4) * 0.5, n + (Math.floor(k / 2) % 2 - 0.5) * 0.33))
        own += post.filtered
        rest += post.observed - post.filtered
        const counted = inside.slice(a, (a = Math.round(own / per)))
        stack(counted, 0.06, 1.7)
        stack(outside.slice(b, (b = Math.round(rest / per))), 0.06 + Math.ceil(counted.length / 4) * 0.5 + 0.75, 1.7)
      })
      scatter([...inside.slice(a), ...outside.slice(b)], (agent, n) => agent.goal.set(Math.cos(n) * 5, 0.06, 3 + Math.sin(n)))
    } else if (this.step === 1) {
      // Three suspicious groups circle above, everyone else stands in the middle.
      const spots = { automation: [-3.3, 2.5], promotion: [0.2, 3.6], prompt: [3.5, 2.5] }
      const counts = { automation: 0, promotion: 0, prompt: 0, reader: 0 }
      scatter(this.agents, agent => {
        const n = counts[agent.kind]++
        if (agent.kind === 'reader') {
          const [x, z] = spiral(n, 0.27)
          agent.goal.set(x * 1.35, 0.06, 0.9 + z * 0.62)
          return
        }
        const [x, z] = spots[agent.kind]
        const [dx, dz] = spiral(n, kept(agent) ? 0.2 : 0.17)
        agent.goal.set(x + dx, kept(agent) ? 0.06 : 2.5 + (n % 5) * 0.24, z + dz)
      })
    } else if (this.step === 2) {
      // The market is other people's work. This audience waits at the edge.
      scatter(this.agents, (agent, n) => {
        const a = (n / this.agents.length) * Math.PI * 1.1 - 0.05 * Math.PI
        agent.goal.set(Math.cos(a) * 5.3, kept(agent) ? 0.06 : -3, 0.2 + Math.sin(a) * 4.6)
      })
    } else if (this.step === 3) {
      const queue = [...inside]
      options.forEach((option, o) => {
        const n = Math.min(Math.ceil(option.own.accounts / per), queue.length)
        scatter(queue.splice(0, n), (agent, k) => agent.goal.set((o - 1) * GATE + ((k % 5) - 2) * 0.3, 0.06, 2 + Math.floor(k / 5) * 0.34))
      })
      scatter(queue, (agent, n) => {
        const [x, z] = spiral(n, 0.2)
        agent.goal.set(x * 2.3, 0.06, -0.1 + z * 0.22)
      })
      scatter(outside, agent => agent.goal.set(agent.goal.x * 1.6, -5, agent.goal.z))
    } else {
      scatter(inside, (agent, n) => {
        const lap = Math.floor(n / 30)
        const a = ((n % 30) / 30) * TAU + lap * 0.1
        agent.goal.set(Math.cos(a) * (1.75 + lap * 0.44), 0.06, 1.1 + Math.sin(a) * (1.75 + lap * 0.44) * 0.82)
      })
      scatter(outside, agent => agent.goal.set(agent.goal.x * 1.6, -5, agent.goal.z))
    }
    // Figures that were out of sight come back where they belong, not across the screen.
    for (const a of gone) if (a.goal.y > -2) {
      a.p.copy(a.goal).y -= 0.8
      a.v.set(0, 0, 0)
      a.size = 0
    }
  }

  /* ---------------------------------------------------------------- frame */

  resize(width, height) {
    this.width = width
    this.height = height
    this.portrait = width < height * 0.82
    this.camera.aspect = width / height
    this.water.resize(this.liquid.target.width, this.liquid.target.height)
    for (const region of REGIONS) {
      const members = this.islands.filter(i => i.region === region)
      members.forEach((island, n) => { island.spot = place(region, n, members.length, this.portrait) })
    }
  }

  update(dt) {
    const still = this.still
    this.time += still ? 0 : dt
    this.clock = (this.clock ?? 0) + dt
    const t = (CLOCK.value = this.time)
    const env = this.env.step(dt, still)
    const flood = this.flood.step(dt, still)
    const island = this.byId.get(this.active)
    this.#place(dt, t, env)
    this.#camera(dt, island, t)

    // Light and sky belong to whichever world is open.
    const theme = island?.theme
    if (theme) {
      const u = this.sky.material.uniforms
      ;['top', 'mid', 'low'].forEach((k, i) => u[k].value.set(theme.sky[i]))
      this.sun.color.set('#ffffff').lerp(new THREE.Color(theme.sun), env)
    }
    this.sky.material.uniforms.env.value = clamp(env)
    this.sky.material.uniforms.time.value = t
    this.sky.position.copy(this.camera.position)
    const focus = clamp(env)
    const home = { x: this.cam.x, z: this.cam.z }
    this.sun.target.position.set(home.x, 0, home.z)
    const from = theme?.sunAt ?? [-4, 9, 6]
    this.sun.position.set(home.x + lerp(-14, from[0] * 2.4, focus), lerp(44, from[1] * 2.4, focus), home.z + lerp(18, from[2] * 2.4, focus))
    const reach = lerp(clamp(this.cam.dist * 0.42, 14, 70), 9.5, focus)
    const s = this.sun.shadow.camera
    if (Math.abs(s.right - reach) > 0.2) {
      Object.assign(s, { left: -reach, right: reach, top: reach, bottom: -reach })
      s.updateProjectionMatrix()
    }

    // The map.
    this.wake.r += dt * 26
    this.wake.power *= Math.exp(-dt * 1.1)
    this.floor.visible = flood < 0.97
    const f = this.floor.material.uniforms
    const w = this.water.uniforms
    f.time.value = w.time.value = t
    f.wake.value.set(this.wake.x, this.wake.z, this.wake.r, still ? 0 : this.wake.power)
    w.wake.value.copy(f.wake.value)
    w.flood.value = flood
    w.env.value = clamp(env)
    w.eye.value.copy(this.camera.position)
    w.sun.value.copy(this.sun.position).sub(this.sun.target.position).normalize()
    if (theme) w.horizon.value.set(theme.sky[1]).lerp(new THREE.Color(theme.sky[2]), 0.35)
    this.water.mesh.visible = flood > 0.02
    this.tapes.forEach(({ mesh, map, speed }, i) => {
      map.offset.x -= still ? 0 : speed * dt * 6
      mesh.position.y = -flood * 3
      mesh.material.opacity = clamp(1.15 - flood * (1.5 + i * 0.25))
      mesh.visible = flood < 0.9
    })
    const far = this.stage === 'map' && this.look.level === 0 && !this.look.quiet ? 1 : 0
    this.coast = lerp(this.coast ?? 0, far * clamp(flood * 3 - 2), still ? 1 : Math.min(1, dt * 6))
    REGIONS.forEach((region, i) => {
      const [x, z] = this.portrait ? region.tall : region.at
      const u = w.zone.value[i]
      // A region nobody lives in has no coast.
      const shine = !this.islands.some(i => i.region === region) ? 0 : this.zone === region.id ? 2.2 : 0.7
      u.set(x, z, region.reach?.[this.portrait ? 1 : 0] ?? (this.portrait ? 18.5 : 29), lerp(u.w, this.coast * shine, still ? 1 : Math.min(1, dt * 9)))
    })
    this.#drift(t, flood)
    this.#people(dt, t, still)
    // Shadows keep the pace of the paper. Only a moving crowd or camera needs more.
    this.tick = (this.tick ?? 0) + dt
    const lively = this.flying || (this.crowd.visible && this.restless)
    if (this.tick > (lively ? 0.03 : 0.12)) {
      this.tick = 0
      this.liquid.renderer.shadowMap.needsUpdate = true
    }
  }

  #place(dt, t, env) {
    const lit = this.byId.get(this.stage === 'map' ? this.hover ?? this.look.id : this.active)
    if (lit && this.lamp.owner !== lit) {
      // The lamp dims, moves and comes back on.
      this.lamp.intensity *= Math.exp(-dt * 14)
      if (this.lamp.intensity < 0.05 || this.still) {
        this.lamp.owner = lit
        this.lamp.color.set(lit.theme.accent)
        this.lamp.position.set(lit.spot[0], 4.5, lit.spot[1] + 4)
      }
    } else this.lamp.intensity = lerp(this.lamp.intensity, lit ? lit.theme.key * 1.4 : 0, Math.min(1, dt * 6))
    const front = this.byId.get(this.active)
    this.islands.forEach((island, i) => {
      const { theme, holder, phase } = island
      const [x, z] = island.spot
      const open = this.active === island.id && this.stage !== 'map' && this.stage !== 'home'
      island.swell.goal = this.stage === 'map' && (this.hover === island.id || (this.look.level === 0 && this.zone === island.region.id)) ? 1 : 0
      // The sea comes first, then the islands surface one after another.
      const surfaced = this.stage !== 'home' && (this.still || open || this.clock - this.born > 0.85 + i * 0.09)
      island.show.goal = surfaced ? 1 : 0
      // Neighbours that stand between the camera and the open island step aside.
      const near = this.stage === 'door' ? front : this.stage === 'map' && this.look.level === 2 ? this.byId.get(this.look.id) : null
      const blocks = near && near !== island && (this.portrait || (z > near.spot[1] + 4 && Math.abs(x - near.spot[0]) < 26))
      island.away.goal = !open && (this.stage === 'inside' || blocks) ? 1 : 0
      // Seen from far away, the island in the middle is the largest one.
      island.large.goal = this.stage === 'map' && this.look.level === 0 ? theme.large ?? 1 : 1
      const large = island.large.step(dt, this.still)
      const swell = island.swell.step(dt, this.still)
      const show = island.show.step(dt, this.still)
      const away = island.away.step(dt, this.still)
      const bob = open && this.stage === 'inside' ? 0 : Math.sin(t * 0.8 + phase) * 0.1
      island.at.set(x, 0, z)
      holder.position.set(x, bob + swell * 0.25 - away * 4 - (1 - show) * 2.4, z)
      holder.rotation.y = open ? 0 : Math.sin(t * 0.22 + phase) * 0.05
      holder.rotation.x = open ? 0 : Math.sin(t * 0.7 + phase) * 0.012
      holder.rotation.z = open ? 0 : Math.cos(t * 0.6 + phase) * 0.014
      // The other islands shrink away while one world takes over.
      const room = this.active === island.id ? 1 : clamp(1 - env * 1.7) * clamp(1.08 - away * 1.08)
      holder.scale.setScalar(Math.max(0.001, theme.size * large * show * room * (1 + swell * 0.05)))
      holder.visible = room > 0 && show > 0.01
      // Seen from above the pieces lean back, at eye level they stand up.
      if (holder.visible) island.world.update(t + phase * 4, dt, { up: show, lean: clamp((this.view.el - 0.36) * 0.75, 0.1, 0.52), size: lerp(1.3, 1.06, clamp(env)), still: this.still })
      this.water.island(i, theme, x, z, 6.1 * holder.scale.x, clamp(show) * room)
    })
  }

  /** Where the camera has to be for the current stage, so that everything that matters is in the picture. */
  #pose(island) {
    const { level, region, id } = this.look
    const inside = this.stage === 'inside'
    const narrow = this.portrait
    if (this.stage === 'home') {
      const across = narrow ? 24 : 62
      return { x: 0, y: 0, z: 1, dist: across / (2 * Math.tan(Math.PI / 12) * (this.width / this.height)), az: 0, el: 1.12, fov: 30, shiftX: 0, shiftY: 0 }
    }
    if (inside || this.stage === 'door') {
      const [x, z] = island.spot
      const k = island.theme.size
      const view = inside ? VIEWS[this.step] : { az: -0.3, el: 0.46 }
      const size = { x: [-6 * k, 6 * k], y: [0, (inside ? 6.3 : 7.2) * k], z: [-4 * k, 4.6 * k], back: -0.8 }
      return this.#fit([x, view.y ?? 1.4, z + 0.3], size, { ...view, fov: inside ? 34 : 30 }, this.free)
    }
    // The map: everything, one region, one island.
    const spots = level === 2 ? [this.byId.get(id).spot] : this.islands.filter(i => level === 0 || i.region.id === region).map(i => i.spot)
    const xs = spots.map(s => s[0])
    const zs = spots.map(s => s[1])
    const mid = list => (Math.min(...list) + Math.max(...list)) / 2
    const c = [mid(xs), 0, mid(zs)]
    const pad = [narrow ? 7 : 9, narrow ? 6.6 : 8, 6.6][level]
    const size = { x: [Math.min(...xs) - c[0] - pad, Math.max(...xs) - c[0] + pad], y: [0, [3, 7, 7.2][level]], z: [Math.min(...zs) - c[2] - pad * 0.8, Math.max(...zs) - c[2] + pad * (level === 0 ? 1.05 : 0.8)], back: Math.max(...zs) - c[2] - 0.8 }
    const rect = narrow
      ? [{ l: 0.03, r: 0.97, t: Math.max(0.13, this.head), b: 0.89 }, { l: 0.02, r: 0.98, t: Math.max(0.18, this.head), b: 0.86 }, { l: 0.03, r: 0.97, ...this.middle }][level]
      : [{ l: 0.03, r: 0.97, t: Math.max(0.09, this.head + 0.02), b: 0.82 }, { l: 0.05, r: 0.95, t: Math.max(0.11, this.head + 0.04), b: 0.88 }, { l: 0.14, r: 0.86, ...this.middle }][level]
    return this.#fit(c, size, { az: [0, 0, -0.16][level], el: [1.1, 0.96, 0.6][level], fov: 30 }, rect)
  }

  /** Finds the distance and the shift that place a box exactly inside a part of the screen. */
  #fit([x, y, z], size, { az, el, fov }, rect) {
    const eye = this.probe
    const aspect = this.width / this.height
    eye.aspect = aspect
    eye.fov = fov
    eye.updateProjectionMatrix()
    let dist = 40
    let box = null
    for (let i = 0; i < 6; i++) {
      eye.position.set(x + Math.sin(az) * Math.cos(el) * dist, y + Math.sin(el) * dist, z + Math.cos(az) * Math.cos(el) * dist)
      eye.lookAt(x, y, z)
      eye.updateMatrixWorld()
      box = [9, -9, 9, -9]
      for (const dx of size.x) for (const dy of size.y) for (let dz of size.z) {
        // Tall things stand at the back, so only the ground reaches the front edge.
        if (dy && size.back !== undefined) dz = Math.min(dz, size.back)
        tmp.set(x + dx, dy, z + dz).project(eye)
        const u = tmp.x * 0.5 + 0.5
        const v = 0.5 - tmp.y * 0.5
        box = [Math.min(box[0], u), Math.max(box[1], u), Math.min(box[2], v), Math.max(box[3], v)]
      }
      if (i < 5) dist *= Math.max((box[1] - box[0]) / (rect.r - rect.l), (box[3] - box[2]) / (rect.b - rect.t))
    }
    return { x, y, z, dist, az, el, fov, shiftX: (box[0] + box[1] - rect.l - rect.r) / 2, shiftY: (box[2] + box[3] - rect.t - rect.b) / 2 }
  }

  /**
   * One flight, one curve. The centre moves in step with the zoom, so the place we are
   * going to drifts straight to its spot and never leaves the picture on the way.
   */
  #camera(dt, island, t) {
    const { cam, flight, drag, lean, look } = this
    const { l, r, t: top, b } = this.free
    const roomy = this.stage === 'door' || this.stage === 'inside'
    const key = [this.stage, roomy ? [this.active, this.step, l, r, top, b] : [look.level, look.region, look.id, look.level === 2 ? this.middle.t + this.middle.b : this.head], this.width, this.height].join()
    if (key !== flight.key) {
      const resized = flight.stage === this.stage && flight.level === look.level && flight.active === look.id + this.active + look.region && flight.step === this.step && !this.free.late
      const goal = this.#pose(island)
      const hurry = flight.t < 1
      const time = this.still || !flight.key || resized ? 0.001 : this.stage === 'map' && flight.stage === 'map' ? 0.62 : this.stage === 'inside' && flight.stage === 'inside' ? 0.85 : flight.stage === 'home' ? 1.5 : 1.05
      Object.assign(flight, { from: { ...cam }, goal, t: 0, time, hurry, key, stage: this.stage, level: look.level, step: this.step, active: look.id + this.active + look.region })
      drag.x.set(0)
      drag.z.set(0)
    }
    flight.t = Math.min(1, flight.t + dt / flight.time)
    const k = flight.t ** 0.8
    const e = flight.hurry ? 1 - (1 - flight.t) ** 3 : k * k * k * (k * (k * 6 - 15) + 10)
    const { from, goal } = flight
    const before = cam.dist
    const dist = Math.exp(lerp(Math.log(from.dist), Math.log(goal.dist), e))
    const gap = from.dist - goal.dist
    const along = Math.abs(gap) / Math.max(from.dist, goal.dist) > 0.08 ? (from.dist - dist) / gap : e
    for (const axis of ['x', 'y', 'z']) cam[axis] = lerp(from[axis], goal[axis], along)
    for (const name of ['az', 'el', 'fov', 'shiftX', 'shiftY']) cam[name] = lerp(from[name], goal[name], e)
    cam.dist = dist
    this.flying = flight.t < 1

    // Small live movements on top: dragging the map, and a lean towards the pointer.
    drag.x.goal = this.pan.x
    drag.z.goal = this.pan.z
    lean.x.goal = this.still ? 0 : this.pointer.x
    lean.y.goal = this.still ? 0 : this.pointer.y
    for (const spring of [drag.x, drag.z, lean.x, lean.y]) spring.step(dt, this.still)
    cam.x += drag.x.x * (flight.t === 1 ? 1 : 0)
    cam.z += drag.z.x * (flight.t === 1 ? 1 : 0)
    const az = cam.az + lean.x.x * (roomy ? 0.06 : 0.035) + (this.stage === 'inside' ? Math.sin(t * 0.13) * 0.03 : 0)
    const el = cam.el - lean.y.x * 0.025
    this.view = { az, el }
    const flat = Math.cos(el) * cam.dist
    this.camera.position.set(cam.x + Math.sin(az) * flat, cam.y + Math.sin(el) * cam.dist, cam.z + Math.cos(az) * flat)
    this.camera.up.set(0, 1, 0)
    this.camera.lookAt(cam.x, cam.y, cam.z)
    this.camera.fov = cam.fov
    this.camera.setViewOffset(this.width, this.height, cam.shiftX * this.width, cam.shiftY * this.height, this.width, this.height)
    this.camera.updateProjectionMatrix()
    this.camera.updateMatrixWorld()
    this.speed = this.still || !dt ? 0 : Math.abs(Math.log(cam.dist / before)) / dt
  }

  #drift(t, flood) {
    this.comments.visible = flood < 0.8
    if (!this.comments.visible) return
    const at = new THREE.Object3D()
    this.comments.material.uniforms.fade.value = clamp(1.1 - flood * 1.7)
    this.bits.forEach((bit, i) => {
      const x = ((bit.x + t * bit.dash * bit.way + 148) % 100) - 48
      at.position.set(x, -2.6 + bit.y * 0.18 - flood * 2, bit.z)
      at.rotation.set(-Math.PI / 2, 0, bit.tilt * 0.35)
      at.scale.set(bit.length * 1.5, bit.height * 1.6, 1)
      at.updateMatrix()
      this.comments.setMatrixAt(i, at.matrix)
    })
    this.comments.instanceMatrix.needsUpdate = true
  }

  #people(dt, t, still) {
    const island = this.byId.get(this.active)
    const theme = island?.theme
    this.crowd.visible = this.agents.length > 0
    if (!this.crowd.visible) return
    if (this.stage === 'inside') {
      this.crowd.position.copy(island.holder.position)
      this.crowd.scale.setScalar(theme.size)
    }
    const at = new THREE.Object3D()
    at.rotation.order = 'YXZ'
    const tint = new THREE.Color()
    const lit = this.step === 2 ? ['#e6e6dc', '#d2d2c6', '#f6f6ee'] : [ACID, '#aee80c', '#dcff62']
    // Card faces the room and leans back when it is seen from above.
    const turn = this.view.az
    const lean = clamp((this.view.el - 0.3) * 0.8, 0.04, 0.5)
    const beat = still ? 0 : Math.floor(t * 8)
    const h = Math.min(dt, 0.033)
    let alive = 0
    let moving = 0
    this.agents.forEach((a, i) => {
      a.wait = Math.max(0, (a.wait ?? 0) - dt)
      const person = a.kind === 'reader' || a.kind === 'prompt'
      const goal = a.leaving ? tmp.set(a.p.x * 1.02, -7, a.p.z) : a.goal
      if (still) a.p.copy(goal)
      else if (!a.wait) {
        const far = Math.hypot(goal.x - a.p.x, goal.z - a.p.z)
        const hop = a.kept && !a.leaving ? Math.min(far * 0.35, 1.3) : 0
        a.v.x += ((goal.x - a.p.x) * 26 - a.v.x * 7.5) * h
        a.v.y += ((goal.y + hop - a.p.y) * 34 - a.v.y * 7) * h
        a.v.z += ((goal.z - a.p.z) * 26 - a.v.z * 7.5) * h
        a.p.addScaledVector(a.v, h)
        moving = Math.max(moving, Math.abs(a.v.x) + Math.abs(a.v.y) + Math.abs(a.v.z))
      }
      const want = a.leaving || a.goal.y < -2 ? 0 : this.step === 0 ? 1.04 : 1.36
      a.size += (want - a.size) * (still ? 1 : Math.min(1, dt * (a.wait ? 0.5 : 5)))
      if (a.size > 0.01) alive++
      const idle = still ? 0 : a.kept ? Math.max(0, Math.sin(t * 2.6 + a.spin * 2)) ** 10 * 0.12 : Math.sin(t * 2 + a.spin) * 0.07
      at.position.set(a.p.x, a.p.y + idle, a.p.z)
      at.rotation.set(-lean, turn + (a.r - 0.5) * 0.5, 0)
      if (!a.kept && person) at.rotation.z = Math.sin(t * 1.4 + a.spin) * 0.35
      else if (!a.kept && this.swarm) {
        // Insects, gulls and invaders hover in small jumps.
        at.position.x += Math.sin(beat * 1.7 + a.spin * 5) * 0.06
        at.position.y += Math.cos(beat * 1.3 + a.spin * 7) * 0.06
        at.rotation.z = Math.sin(beat * 0.5 + a.spin) * 0.3
      } else if (!a.kept) at.rotation.z = t * (a.r - 0.5) * 1.6 + a.spin
      tint.set(a.kind === 'prompt' ? (a.kept ? '#ff9a3d' : '#a8764d') : a.kept ? (a.kind === 'reader' ? lit[Math.floor(a.r * 3)] : '#ffffff') : '#8b8b82')
      a.shade.lerp(tint, still ? 1 : Math.min(1, dt * 5))
      const size = Math.max(a.size, 0.0001)
      at.scale.setScalar(person ? size : 0.0001)
      at.updateMatrix()
      this.pawns.setMatrixAt(i, at.matrix)
      this.pawns.setColorAt(i, a.shade)
      this.pawns.poses.setX(i, Math.floor(a.r * 2.999))
      if (!person) at.position.y += 0.24
      at.scale.setScalar(person ? 0.0001 : size * 1.1)
      at.updateMatrix()
      this.bots.setMatrixAt(i, at.matrix)
      this.bots.setColorAt(i, a.shade)
      this.bots.poses.setX(i, this.swarm ? (beat + i) % 2 : i % 2)
    })
    this.restless = moving > 0.4
    this.pawns.flush(this.agents.length)
    this.bots.flush(this.agents.length)

    // Market cards: generated works fall flat when they are left out.
    const showing = this.step === 2 && this.stage === 'inside'
    const columns = 16
    this.works.forEach((w, i) => {
      const want = showing && !w.leaving ? 1 : 0
      w.size += (want - w.size) * (still ? 1 : Math.min(1, dt * (2.4 + w.r * 5)))
      w.drop.goal = w.kind === 'generated' && this.result?.excludeGenerated ? 1 : 0
      const drop = w.drop.step(dt, still)
      const rows = Math.ceil(this.works.length / columns)
      at.position.set(((i % columns) - (columns - 1) / 2) * 0.56, 0.04 - Math.max(0, drop) * 0.02, 0.1 + (Math.floor(i / columns) - rows / 2) * 0.46 + 1.7)
      at.rotation.set(-lerp(lean, 1.5, drop), turn * 0.6 + (w.r - 0.5) * 0.24, 0)
      at.scale.setScalar(Math.max(0.0001, w.size * (w.kind === 'generated' ? 1 : 1.05)))
      at.updateMatrix()
      this.cards.setMatrixAt(i, at.matrix)
      tint.set({ generated: drop > 0.4 ? '#4a4a46' : '#ff7a1a', assisted: '#ffd43b', unknown: '#8f8f88', documented: ACID }[w.kind])
      w.shade.lerp(tint, still ? 1 : Math.min(1, dt * 7))
      this.cards.setColorAt(i, w.shade)
      this.cards.poses.setX(i, w.r > 0.5 ? 1 : 0)
    })
    this.cards.flush(this.works.length)

    const choosing = this.step === 3 && this.stage === 'inside'
    this.gates.forEach((gate, i) => {
      const option = this.result?.options[i]
      gate.show.goal = choosing && option ? 1 : 0
      const s = gate.show.step(dt, still)
      gate.g.visible = s > 0.01 && Boolean(option)
      at.position.set(gate.x, 0, 1.4)
      at.rotation.set(-lerp(1.5, lean * 0.35, clamp(s, 0, 1.1)), 0, 0)
      at.scale.setScalar(gate.g.visible ? 1 : 0.0001)
      at.updateMatrix()
      this.arches.setMatrixAt(i, at.matrix)
      if (!gate.g.visible) return
      const chosen = this.pick === i
      gate.g.position.copy(at.position)
      gate.g.rotation.copy(at.rotation)
      gate.shade.lerp(tint.set(option.blocked ? '#77776f' : chosen ? ACID : '#e6e6dc'), still ? 1 : Math.min(1, dt * 8))
      this.arches.setColorAt(i, gate.shade)
      gate.veil.visible = !option.blocked
      gate.veil.material.color.set(chosen ? ACID : theme.accent).multiplyScalar(chosen ? 0.55 + Math.sin(t * 3) * 0.12 : 0.16)
      gate.cross.forEach(c => { c.visible = Boolean(option.blocked) })
    })
    this.arches.flush(choosing || this.gates.some(g => g.g.visible) ? 3 : 0)
    this.beacon.visible = this.step === 4 && this.stage === 'inside'
    if (this.beacon.visible) {
      const k = still ? 0.5 : (t * 0.45) % 1
      this.beacon.position.set(0, 0.12, 1.1)
      this.beacon.scale.set(0.5 + ease(k) * 3.4, 0.5 + ease(k) * 2.8, 1)
      this.beacon.material.color.set(ACID).multiplyScalar((1 - k) * 1.6)
    }
    if (!alive && this.agents[0]?.leaving) {
      this.agents = []
      this.works = []
    }
  }

  /**
   * Draws everything once behind the loading screen: every picture is uploaded and every
   * shader compiled before the first visible frame, so no transition has to wait for them.
   */
  warm(draw) {
    const { renderer } = this.liquid
    this.update(0.001)
    const culled = []
    this.scene.traverse(o => {
      if (o.material?.map) renderer.initTexture(o.material.map)
      if (o.frustumCulled) {
        o.frustumCulled = false
        culled.push(o)
      }
    })
    this.water.uniforms.flood.value = 0.6
    this.water.mesh.visible = this.crowd.visible = true
    for (const { holder, world } of this.islands) {
      holder.visible = true
      holder.scale.setScalar(1)
      world.items.forEach(i => { i.pivot.visible = true })
    }
    for (const troupe of [this.pawns, this.bots, this.cards, this.arches]) troupe.flush(1)
    this.gates.forEach(({ g }) => { g.visible = true })
    this.beacon.visible = true
    renderer.shadowMap.needsUpdate = true
    draw()
    const gl = renderer.getContext()
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    culled.forEach(o => { o.frustumCulled = true })
    this.gates.forEach(({ g }) => { g.visible = false })
    this.beacon.visible = false
  }

  /** Prints the figures of one island ahead of time. */
  prepare(id) {
    const { person, noise, work, gate } = cast(id)
    for (const sheet of [person, noise, work, gate]) this.liquid.renderer.initTexture(sheet)
  }

  /** The reflection is drawn first, because the sea uses it. */
  reflect() {
    if (this.water.mesh.visible) this.water.reflect(this.scene, this.camera, this.hidden)
  }

  /** Where an island sits on screen, in CSS pixels. */
  frame(island) {
    const { theme, holder } = island
    const scale = holder.scale.x
    tmp.copy(holder.position)
    tmp.y += theme.height * 0.4 * scale
    const depth = tmp.distanceTo(this.camera.position)
    tmp.project(this.camera)
    const px = this.height / (2 * Math.tan((this.camera.fov * Math.PI) / 360)) / depth
    const r = 6.5 * scale * px
    return { x: (tmp.x * 0.5 + 0.5) * this.width, y: (0.5 - tmp.y * 0.5) * this.height, w: r * theme.lens.w, h: r * theme.lens.h * 0.9, px }
  }

  /** Where a region sits on screen, in CSS pixels. */
  zoneFrame(region) {
    const [x, z] = this.portrait ? region.tall : region.at
    const corner = (dx, dz) => {
      tmp.set(x + dx, 0, z + dz).project(this.camera)
      return { x: (tmp.x * 0.5 + 0.5) * this.width, y: (0.5 - tmp.y * 0.5) * this.height }
    }
    return { ...corner(0, 0), low: corner(0, region.reach ? region.reach[this.portrait ? 1 : 0] * 0.8 : this.portrait ? 18 : 20).y }
  }

  /** The region or island closest to a point on the sea. */
  nearest(list, { x, z }) {
    let best = null
    for (const item of list) {
      const [a, b] = item.spot ?? (this.portrait ? item.tall : item.at)
      const d = Math.hypot(a - x, b - z)
      if (!best || d < best.d) best = { item, d }
    }
    return best
  }

  /** The point on the map under the pointer. */
  ground(x, y) {
    const ray = new THREE.Vector3((x / this.width) * 2 - 1, 1 - (y / this.height) * 2, 0.5).unproject(this.camera).sub(this.camera.position).normalize()
    const k = (LEVEL - this.camera.position.y) / ray.y
    return { x: this.camera.position.x + ray.x * k, z: this.camera.position.z + ray.z * k }
  }
}
const tmp = new THREE.Vector3()
