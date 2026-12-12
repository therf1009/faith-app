import * as THREE from './vendor/three.js'
import { Spring, TAU, ball, box, canvasTexture, clamp, cone, dice, ease, glow, lerp, light, paint, ring, slab, roundRect } from './kit.js'
import { THEMES } from './worlds.js'

/**
 * The world behind the interface: The Corridor as a map, five creator worlds on it,
 * the noise around them, and one figure per response once a review starts.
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

/** A person, as a game piece. */
function pawn() {
  const body = new THREE.LatheGeometry([[0, 0], [0.15, 0], [0.16, 0.05], [0.09, 0.26], [0.07, 0.34], [0, 0.35]].map(p => new THREE.Vector2(...p)), 14)
  const head = ball(0.1, 14).translate(0, 0.42, 0)
  const parts = [body.toNonIndexed(), head.toNonIndexed()]
  const out = new THREE.BufferGeometry()
  for (const name of ['position', 'normal']) {
    const a = new Float32Array(parts.reduce((n, g) => n + g.attributes[name].array.length, 0))
    a.set(parts[0].attributes[name].array)
    a.set(parts[1].attributes[name].array, parts[0].attributes[name].array.length)
    out.setAttribute(name, new THREE.BufferAttribute(a, 3))
  }
  return out
}

export class World {
  constructor(liquid, people, { still = false } = {}) {
    this.liquid = liquid
    this.still = still
    this.time = 0
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.5, 400)
    this.stage = 'map'
    this.step = 0
    this.active = null
    this.hover = null
    this.filter = null
    this.pan = { x: new Spring(0, 70), z: new Spring(0, 70) }
    this.zoom = new Spring(1, 70)
    this.pointer = { x: 0, y: 0 }
    this.env = new Spring(0, 26)
    this.burst = new Spring(0, 14)
    const soft = (x, k) => new Spring(x, k)
    this.cam = { x: soft(0, 22), y: soft(0, 22), z: soft(0, 22), dist: soft(Math.log(170), 15), az: soft(0.5, 13), el: soft(1.25, 13), shiftX: soft(0, 22), shiftY: soft(0, 22), fov: soft(30, 18) }
    this.#environment()
    this.#floor()
    this.#tapes()
    this.#islands(people)
    this.#comments()
    this.#audience()
    this.#banners()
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
          gl_FragColor = vec4(mix(vec3(.003), c, env), 1.);
        }`,
    }))
    this.scene.add(this.sky)
  }

  #floor() {
    const texture = floorTexture()
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(112, 70), new THREE.ShaderMaterial({
      transparent: true,
      uniforms: { map: { value: texture }, time: { value: 0 }, env: { value: 0 }, spots: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, wake: { value: new THREE.Vector4() } },
      vertexShader: 'varying vec2 vUv; varying vec3 vPos; void main() { vUv = uv; vec4 p = modelMatrix * vec4(position, 1.); vPos = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: /* glsl */ `
        uniform sampler2D map; uniform float time, env; uniform vec4 spots[8]; uniform vec4 wake;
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
          for (int i = 0; i < 8; i++) {
            float r = spots[i].z;
            if (r <= 0.) continue;
            float s = distance(vPos.xz, spots[i].xy + vec2(.7, 1.4));
            c *= 1. - .82 * smoothstep(r * 1.45, r * .55, s) * spots[i].w;
          }
          vec2 edge = smoothstep(vec2(0.), vec2(.05), vUv) * smoothstep(vec2(0.), vec2(.05), 1. - vUv);
          gl_FragColor = vec4(c, edge.x * edge.y * (1. - env));
        }`,
    }))
    this.floor.rotation.x = -Math.PI / 2
    this.floor.position.y = -3.4
    this.scene.add(this.floor)
    this.wake = { r: 99, x: 0, z: 0, power: 0 }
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
      const key = new THREE.PointLight(theme.accent, theme.key, 22, 1.8)
      key.position.set(0, 5.5, 2)
      holder.add(key)
      return { id: person.id, name: person.name, theme, world, holder, key, phase: i * 1.37, swell: new Spring(0, 90, 11), show: new Spring(0, 34, 8), away: new Spring(0, 30), at: new THREE.Vector3() }
    })
    this.byId = new Map(this.islands.map(i => [i.id, i]))
  }

  #comments() {
    const roll = dice(12)
    const per = 30
    const count = this.islands.length * per + 60
    const g = new THREE.PlaneGeometry(1, 1)
    const cell = new Float32Array(count * 2)
    this.bits = []
    for (let i = 0; i < count; i++) {
      const island = i < this.islands.length * per ? this.islands[Math.floor(i / per)] : null
      const length = roll(1.6, 3.6)
      cell[i * 2] = Math.floor(roll(NOISE.length))
      cell[i * 2 + 1] = length
      this.bits.push({
        island, length, height: roll(0.22, 0.36), a: roll(TAU), r: roll(6.6, 8.4), y: roll(-2, 3.4), v: roll(0.05, 0.22) * (roll() > 0.5 ? 1 : -1), tilt: roll(-0.4, 0.4),
        x: roll(-48, 48), z: roll(-26, 24), dash: roll(0.4, 1.8),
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
    const mesh = (geometry, material, n) => {
      const m = new THREE.InstancedMesh(geometry, material, n)
      m.castShadow = true
      m.receiveShadow = true
      m.frustumCulled = false
      m.setColorAt(0, new THREE.Color('#fff'))
      for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color('#fff'))
      this.crowd.add(m)
      return m
    }
    this.crowd = new THREE.Group()
    this.scene.add(this.crowd)
    this.pawns = mesh(pawn(), new THREE.MeshStandardMaterial({ roughness: 0.35, emissive: '#ffffff', emissiveIntensity: 0.06 }), CAPACITY)
    this.bots = mesh(box(0.2, 0.2, 0.2), new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.3 }), CAPACITY)
    this.cards = mesh(slab(roundRect(0.42, 0.56, 0.05), 0.04, 0.012).translate(0, 0.3, 0), new THREE.MeshStandardMaterial({ roughness: 0.4 }), CARDS)
    this.agents = []
    this.works = []
    this.gates = [0, 1, 2].map(i => {
      const g = new THREE.Group()
      const frame = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, emissive: '#ffffff', emissiveIntensity: 0.4 })
      for (const s of [-1, 1]) {
        const post = new THREE.Mesh(box(0.16, 2.1, 0.16), frame)
        post.position.set(s * 0.78, 1.05, 0)
        post.castShadow = true
        g.add(post)
      }
      const top = new THREE.Mesh(box(1.9, 0.2, 0.2), frame)
      top.position.y = 2.15
      g.add(top)
      const veil = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 2), light('#ffffff', 0.3))
      veil.position.y = 1.05
      g.add(veil)
      const bar = canvasTexture(512, 64, (c, w, h) => {
        c.fillStyle = '#ff7a1a'
        c.fillRect(0, 0, w, h)
        c.fillStyle = INK
        c.font = '900 44px Archivo'
        c.fillText('BLOCKED × BLOCKED × BLOCKED', 8, 48)
      })
      const cross = [-0.5, 0.5].map(a => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.28), new THREE.MeshBasicMaterial({ map: bar, side: THREE.DoubleSide }))
        m.position.set(0, 1.1, 0.14 + a * 0.02)
        m.rotation.z = a
        g.add(m)
        return m
      })
      g.visible = false
      this.crowd.add(g)
      return { g, frame, veil, cross, show: new Spring(0, 60, 10), x: (i - 1) * GATE }
    })
    this.beacon = new THREE.Mesh(ring(1, 0.05, 64), glow(ACID, 1.4))
    this.beacon.rotation.x = -Math.PI / 2
    this.beacon.visible = false
    this.crowd.add(this.beacon)
  }

  /** Two bands of huge type turn around the open world, one far and one near the floor. */
  #banners() {
    const band = (radius, height, y) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 96, 1, true), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false }))
      mesh.position.y = y
      // The same print reads correctly from inside and from outside the band.
      mesh.material.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, gl_FrontFacing ? vec2(-vMapUv.x, vMapUv.y) : vMapUv);')
      }
      this.scene.add(mesh)
      return mesh
    }
    this.bands = [band(17, 5.4, 5.6), band(12.5, 1.1, -2.1)]
    this.bands[0].material.side = THREE.BackSide
    this.bandText = null
  }

  #turn(island, env, t) {
    const [far, near] = this.bands
    far.visible = near.visible = env > 0.04 && Boolean(island)
    if (!far.visible) return
    if (this.bandText !== island.id) {
      this.bandText = island.id
      const write = (text, colour, back, repeat) => {
        const map = canvasTexture(2048, 256, (c, w, h) => {
          if (back) {
            c.fillStyle = back
            c.fillRect(0, 0, w, h)
          }
          c.fillStyle = colour
          c.font = '900 250px Archivo'
          const width = c.measureText(text).width
          c.scale(w / width, 1.28)
          c.fillText(text, 0, 190)
        })
        map.wrapS = THREE.RepeatWrapping
        map.repeat.x = repeat
        return map
      }
      for (const m of [far, near]) m.material.map?.dispose()
      far.material.map = write(island.name.toUpperCase() + ' × ', island.theme.ink, null, 3)
      near.material.map = write('WHO’S REALLY HERE? × ' + island.theme.note.toUpperCase() + ' × ', INK, island.theme.accent, 6)
      far.material.needsUpdate = near.material.needsUpdate = true
    }
    const { x, z } = island.holder.position
    far.position.set(x, 5.6, z)
    near.position.set(x, -2.1, z)
    far.rotation.set(0.05, t * 0.045, 0.04)
    near.rotation.set(-0.07, -t * 0.09, 0.05)
    far.scale.setScalar(1.6 - clamp(env, 0, 1.1) * 0.6)
    near.scale.setScalar(1.9 - clamp(env, 0, 1.1) * 0.9)
    far.material.opacity = clamp(env) * 0.9
    near.material.opacity = clamp(env * 1.4 - 0.4)
  }

  /* ---------------------------------------------------------------- state */

  go(stage, id = this.active) {
    this.stage = stage
    if (stage === 'map') this.hover = null
    if (id) this.active = id
    this.env.goal = stage === 'inside' ? 1 : 0
    this.burst.goal = stage === 'inside' ? 1 : 0
    if (stage !== 'inside') this.#empty()
    const island = this.byId.get(this.active)
    if (island && stage !== 'map') this.ripple(island.at.x, island.at.z)
  }

  ripple(x, z) {
    Object.assign(this.wake, { x, z, r: 0, power: 1 })
  }

  #empty() {
    this.agents.forEach(a => { a.leaving = true })
    this.works.forEach(w => { w.leaving = true })
    this.result = null
  }

  /** One figure per response in the latest period, one card per external work. */
  show(result, step, pick) {
    const island = this.byId.get(this.active)
    const fresh = !this.result
    this.result = result
    this.step = step
    this.pick = pick
    if (fresh) {
      const { current } = result
      const kinds = []
      for (const g of current.groups) for (let i = 0; i < g.count; i++) kinds.push(g.id)
      while (kinds.length < current.observed) kinds.push('reader')
      const roll = dice(3)
      this.agents = kinds.slice(0, CAPACITY).map((kind, i) => ({
        kind, i, size: 0, p: new THREE.Vector3(roll(-1, 1), -1, roll(1, 3)), v: new THREE.Vector3(roll(-3, 3), roll(5, 11), roll(-2, 3)), goal: new THREE.Vector3(), delay: roll(0.9), spin: roll(TAU), r: roll(), shade: new THREE.Color('#888'),
      }))
      const m = current.market
      const origin = i => (i < m.generated ? 'generated' : i < m.generated + m.assisted ? 'assisted' : i < m.generated + m.assisted + m.unknown ? 'unknown' : 'documented')
      const order = Array.from({ length: Math.min(m.works, CARDS) }, (_, i) => [roll(), origin(i)]).sort((a, b) => a[0] - b[0])
      this.works = order.map(([r, kind], i) => ({ kind, i, r, size: 0, drop: new Spring(0, 40, 7), shade: new THREE.Color('#888') }))
      this.crowd.position.copy(island.holder.position)
    }
    this.#arrange()
  }

  #arrange() {
    const { rules, current, options } = this.result
    const kept = a => a.kind === 'reader' || rules[a.kind] !== 'exclude'
    const inside = this.agents.filter(kept)
    const outside = this.agents.filter(a => !kept(a))
    const scatter = (list, place) => list.forEach((a, n) => {
      place(a, n)
      a.kept = kept(a)
      a.wait = a.delay + Math.random() * 0.25
    })
    const spiral = (n, gap) => [Math.sqrt(n + 0.5) * gap * Math.cos(n * 2.39996), Math.sqrt(n + 0.5) * gap * Math.sin(n * 2.39996)]

    if (this.step === 0) {
      // Towers: one per post, counted people below, set aside above.
      const posts = current.perPost
      const gap = Math.min(0.98, 8.4 / posts.length)
      let a = 0
      let b = 0
      posts.forEach((post, p) => {
        const x = (p - (posts.length - 1) / 2) * gap
        const stack = (list, base, n) => scatter(list, (agent, k) => agent.goal.set(x + ((k % 2) - 0.5) * 0.33, base + Math.floor(k / 4) * 0.5, n + (Math.floor(k / 2) % 2 - 0.5) * 0.33))
        const own = inside.slice(a, (a += post.filtered))
        stack(own, 0.06, 1.7)
        const rest = outside.slice(b, (b += post.observed - post.filtered))
        stack(rest, 0.06 + Math.ceil(own.length / 4) * 0.5 + 0.75, 1.7)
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
        agent.goal.set(x + dx, kept(agent) ? 0.06 : 1.5 + (n % 5) * 0.24, z + dz)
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
        const n = Math.min(option.own.accounts, queue.length)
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
  }

  /* ---------------------------------------------------------------- frame */

  resize(width, height) {
    this.width = width
    this.height = height
    this.portrait = width < height * 0.82
    this.camera.aspect = width / height
  }

  update(dt) {
    const still = this.still
    this.time += still ? 0 : dt
    this.clock = (this.clock ?? 0) + dt
    const t = this.time
    const env = this.env.step(dt, still)
    const burst = this.burst.step(dt, still)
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
    const home = island && env > 0.02 ? island.holder.position : { x: 0, y: 0, z: 0 }
    const focus = clamp(env)
    this.sun.target.position.set(home.x * focus, 0, home.z * focus)
    const from = theme?.sunAt ?? [-4, 9, 6]
    this.sun.position.set(home.x * focus + lerp(-14, from[0] * 2.4, focus), lerp(44, from[1] * 2.4, focus), home.z * focus + lerp(18, from[2] * 2.4, focus))
    const reach = lerp(34, 9.5, focus)
    const s = this.sun.shadow.camera
    if (Math.abs(s.right - reach) > 0.05) {
      Object.assign(s, { left: -reach, right: reach, top: reach, bottom: -reach })
      s.updateProjectionMatrix()
    }

    // The map.
    const f = this.floor.material.uniforms
    f.time.value = t
    f.env.value = clamp(env * 1.15)
    this.floor.visible = env < 0.9
    this.wake.r += dt * 26
    this.wake.power *= Math.exp(-dt * 1.1)
    f.wake.value.set(this.wake.x, this.wake.z, this.wake.r, still ? 0 : this.wake.power)
    this.tapes.forEach(({ mesh, map, speed }) => {
      map.offset.x -= still ? 0 : speed * dt * 6
      mesh.material.opacity = clamp(1 - env * 1.2)
      mesh.visible = env < 0.85
    })
    this.#drift(t, env, burst)
    this.#turn(island, env, t)
    this.#people(dt, t, still)
  }

  #place(dt, t, env) {
    // On a phone the islands stand closer together, so they are a little smaller until one opens.
    this.pack = this.portrait && this.stage === 'map' ? lerp(this.pack ?? 0.76, 0.76, Math.min(1, dt * 5)) : lerp(this.pack ?? 1, 1, this.still ? 1 : Math.min(1, dt * 5))
    const spots = this.floor.material.uniforms.spots.value
    this.islands.forEach((island, i) => {
      const { theme, holder, phase } = island
      const [x, z] = this.portrait ? theme.tall : theme.map
      const open = this.active === island.id && this.stage !== 'map'
      const matched = !this.filter || this.filter.has(island.id)
      island.swell.goal = this.hover === island.id && this.stage === 'map' ? 1 : 0
      // The empty room comes first, then the islands surface one after another.
      const surfaced = this.still || this.stage !== 'map' || this.clock > 1.25 + i * 0.16
      island.show.goal = !surfaced ? 0 : matched ? 1 : 0.42
      island.away.goal = this.stage !== 'map' && !open ? 1 : 0
      const swell = island.swell.step(dt, this.still)
      const show = island.show.step(dt, this.still)
      const away = island.away.step(dt, this.still)
      const bob = open ? 0 : Math.sin(t * 0.8 + phase) * 0.28
      island.at.set(x, 0, z)
      holder.position.set(x, bob + swell * 0.9 - away * 3 - (1 - show) * 2, z)
      holder.rotation.y = open ? 0 : Math.sin(t * 0.22 + phase) * 0.12 + swell * 0.1
      // The other islands shrink away while one world takes over.
      const room = this.active === island.id ? 1 : clamp(1 - env * 1.7)
      holder.scale.setScalar(Math.max(0.001, theme.size * show * room * (1 + swell * 0.09) * this.pack))
      holder.visible = room > 0
      island.key.intensity = theme.key * (1 + swell)
      if (holder.visible) island.world.update(t + phase * 4, this.still ? 0 : dt, open || swell > 0.1 || this.stage === 'map')
      spots[i]?.set(x, z, 6 * theme.size * show, 1)
    })
  }

  #camera(dt, island, t) {
    const { cam } = this
    const look = this.still ? { x: 0, y: 0 } : this.pointer
    const aspect = this.width / this.height
    let shiftX = 0
    let shiftY = 0
    if (this.stage === 'map' || !island) {
      const reach = this.portrait ? 1 : 0
      const limitX = reach ? 8 : 20
      const limitZ = reach ? 20 : 11
      this.pan.x.goal = clamp(this.pan.x.goal, -limitX, limitX)
      this.pan.z.goal = clamp(this.pan.z.goal, -limitZ, limitZ)
      this.zoom.goal = clamp(this.zoom.goal, 0.5, 1.3)
      const wide = 64 / (2 * Math.tan((30 * Math.PI) / 360) * aspect)
      const base = this.portrait ? 27 / (2 * Math.tan((30 * Math.PI) / 360) * aspect) : Math.max(wide, 75)
      cam.x.goal = this.pan.x.goal + look.x * 1.6
      cam.y.goal = 0
      cam.z.goal = this.pan.z.goal + (this.portrait ? 1.5 : 2.6) + look.y * 1.2
      cam.dist.goal = Math.log(base * this.zoom.goal)
      cam.az.goal = look.x * 0.05
      cam.el.goal = this.portrait ? 1.06 : 0.99
      cam.fov.goal = 30
    } else {
      const [x, z] = this.portrait ? island.theme.tall : island.theme.map
      const size = island.theme.size
      const inside = this.stage === 'inside'
      const view = inside ? VIEWS[this.step] : { az: -0.46, el: 0.5, dist: 33, y: 1.5 }
      const fit = this.portrait ? 1.5 : Math.max(1, 1.25 / Math.min(aspect, 1.5))
      cam.x.goal = x
      cam.y.goal = view.y * size
      cam.z.goal = z + 0.4
      cam.dist.goal = Math.log(view.dist * size * fit * (this.portrait && inside ? 1.12 : 1))
      cam.az.goal = view.az + look.x * 0.09 + (inside ? Math.sin(t * 0.13) * 0.05 : 0)
      cam.el.goal = view.el - look.y * 0.05
      cam.fov.goal = inside ? 36 : 30
      if (this.portrait) shiftY = inside ? 0.31 : 0.2
      else shiftX = inside ? -0.235 : -0.17
    }
    cam.shiftX.goal = shiftX
    cam.shiftY.goal = shiftY
    for (const spring of Object.values(cam)) spring.step(dt, this.still)
    const dist = Math.exp(cam.dist.x)
    const flat = Math.cos(cam.el.x) * dist
    this.camera.position.set(cam.x.x + Math.sin(cam.az.x) * flat, cam.y.x + Math.sin(cam.el.x) * dist, cam.z.x + Math.cos(cam.az.x) * flat)
    this.camera.up.set(0, 1, 0)
    this.camera.lookAt(cam.x.x, cam.y.x, cam.z.x)
    // Lean into the turn while flying.
    this.camera.rotateZ(clamp(cam.az.v * 0.06, -0.12, 0.12))
    this.camera.fov = cam.fov.x + clamp(Math.abs(cam.dist.v) * 3, 0, 9)
    this.camera.setViewOffset(this.width, this.height, cam.shiftX.x * this.width, cam.shiftY.x * this.height, this.width, this.height)
    this.camera.updateProjectionMatrix()
    this.camera.updateMatrixWorld()
    this.speed = this.still ? 0 : Math.abs(cam.dist.v)
  }

  #drift(t, env, burst) {
    const at = new THREE.Object3D()
    const open = this.stage !== 'map' ? this.active : null
    this.comments.visible = env < 0.97
    if (!this.comments.visible) return
    this.comments.material.uniforms.fade.value = clamp(1.3 - env * 1.4)
    this.bits.forEach((bit, i) => {
      const { island } = bit
      if (island) {
        const here = island.holder
        const out = island.id === open ? burst : 0
        const size = island.theme.size * island.show.x
        const a = bit.a + t * bit.v
        const r = (bit.r + island.swell.x * 0.9) * size + out * 26
        at.position.set(here.position.x + Math.cos(a) * r, here.position.y + bit.y + out * bit.y * 3, here.position.z + Math.sin(a) * r * 0.92)
        at.scale.set(bit.length * size, bit.height * size, 1).multiplyScalar(open && island.id !== open ? 0.001 : 1)
        at.quaternion.copy(this.camera.quaternion)
        at.rotateZ(bit.tilt * 0.4 + out * 2 * bit.tilt)
      } else {
        const x = ((bit.x + t * bit.dash * (bit.v > 0 ? 1 : -1) + 148) % 100) - 48
        at.position.set(x, -2.6 + bit.y * 0.18, bit.z)
        at.rotation.set(-Math.PI / 2, 0, bit.tilt * 0.35)
        at.scale.set(bit.length * 1.5, bit.height * 1.6, 1)
      }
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
    const tint = new THREE.Color()
    const lit = this.step === 2 ? '#e6e6dc' : ACID
    const h = Math.min(dt, 0.033)
    let alive = 0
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
      }
      const want = a.leaving || a.goal.y < -2 ? 0 : 1
      a.size += (want - a.size) * (still ? 1 : Math.min(1, dt * (a.wait ? 0.5 : 5)))
      if (a.size > 0.01) alive++
      const idle = still ? 0 : a.kept ? Math.max(0, Math.sin(t * 2.6 + a.spin * 2)) ** 10 * 0.12 : Math.sin(t * 2 + a.spin) * 0.07
      at.position.set(a.p.x, a.p.y + idle, a.p.z)
      at.rotation.set(0, a.spin, 0)
      if (!a.kept) at.rotation.set(t * 1.3 + a.spin, t * 0.9, a.spin)
      tint.set(a.kind === 'prompt' ? '#ff9a3d' : a.kept ? (a.kind === 'reader' ? (a.r > 0.72 ? theme.accent : lit) : '#ffffff') : '#5b5b58')
      a.shade.lerp(tint, still ? 1 : Math.min(1, dt * 5))
      const size = Math.max(a.size, 0.0001)
      at.scale.setScalar(person ? size : 0.0001)
      at.updateMatrix()
      this.pawns.setMatrixAt(i, at.matrix)
      this.pawns.setColorAt(i, a.shade)
      if (!person) at.position.y += 0.12
      at.scale.setScalar(person ? 0.0001 : size * 1.1)
      at.updateMatrix()
      this.bots.setMatrixAt(i, at.matrix)
      this.bots.setColorAt(i, a.shade)
    })
    this.pawns.count = this.bots.count = this.agents.length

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
      at.rotation.set(-drop * 1.5, (w.r - 0.5) * 0.3, 0)
      at.scale.setScalar(Math.max(0.0001, w.size * (w.kind === 'generated' ? 1 : 1.05)))
      at.updateMatrix()
      this.cards.setMatrixAt(i, at.matrix)
      tint.set({ generated: drop > 0.4 ? '#2c2c2b' : '#ff7a1a', assisted: '#ffd43b', unknown: '#8f8f88', documented: ACID }[w.kind])
      w.shade.lerp(tint, still ? 1 : Math.min(1, dt * 7))
      this.cards.setColorAt(i, w.shade)
    })
    this.cards.count = this.works.length
    for (const m of [this.pawns, this.bots, this.cards]) {
      m.instanceMatrix.needsUpdate = true
      m.instanceColor.needsUpdate = true
    }

    const choosing = this.step === 3 && this.stage === 'inside'
    this.gates.forEach((gate, i) => {
      const option = this.result?.options[i]
      gate.show.goal = choosing && option ? 1 : 0
      const s = gate.show.step(dt, still)
      gate.g.visible = s > 0.01
      if (!gate.g.visible || !option) return
      const chosen = this.pick === i
      gate.g.position.set(gate.x, 0, 1.4)
      gate.g.scale.set(1, Math.max(0.001, s), 1)
      gate.frame.color.set(option.blocked ? '#3a3a38' : chosen ? ACID : theme.accent)
      gate.frame.emissive.copy(gate.frame.color)
      gate.frame.emissiveIntensity = chosen ? 1.1 : 0.25
      gate.veil.visible = !option.blocked
      gate.veil.material.color.set(chosen ? ACID : theme.accent).multiplyScalar(chosen ? 0.55 + Math.sin(t * 3) * 0.12 : 0.16)
      gate.cross.forEach(c => { c.visible = Boolean(option.blocked) })
    })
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

  /** Where an island sits on screen, in CSS pixels. */
  frame(island) {
    const { theme, holder } = island
    const scale = holder.scale.x
    tmp.copy(holder.position)
    tmp.y += theme.height * 0.55 * scale
    const depth = tmp.distanceTo(this.camera.position)
    tmp.project(this.camera)
    const px = this.height / (2 * Math.tan((this.camera.fov * Math.PI) / 360)) / depth
    const r = 6.5 * scale * px
    return { x: (tmp.x * 0.5 + 0.5) * this.width, y: (0.5 - tmp.y * 0.5) * this.height, w: r * theme.lens.w, h: r * theme.lens.h * 0.9, px }
  }

  /** The point on the map under the pointer. */
  ground(x, y) {
    const ray = new THREE.Vector3((x / this.width) * 2 - 1, 1 - (y / this.height) * 2, 0.5).unproject(this.camera).sub(this.camera.position).normalize()
    const k = (-3.4 - this.camera.position.y) / ray.y
    return { x: this.camera.position.x + ray.x * k, z: this.camera.position.z + ray.z * k }
  }
}
const tmp = new THREE.Vector3()
