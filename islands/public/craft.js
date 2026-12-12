import * as THREE from './vendor/three.js'
import { TAU, Spring, ball, box, canvasTexture, clamp, cone, dice, lerp, light, matrixOf, pipe, polygon, ring, roundRect, slab, tube } from './kit.js'

/**
 * The workshop behind the islands: cut paper, stacked card, small card models and
 * screens. Nothing in here knows about a particular creator.
 *
 * Paper moves eight times a second, as if by hand. Water and glass move on every frame.
 */

const flat = [-Math.PI / 2, 0, 0]

export const ART = ['wave', 'crowd', 'grove', 'angel', 'bouquet', 'cloud', 'oud', 'player', 'horse', 'alexander', 'temple', 'parrot', 'cicada', 'king']
export const art = {}

export async function loadArt() {
  const loader = new THREE.TextureLoader()
  await Promise.all(ART.map(async name => {
    const t = await loader.loadAsync(`/art/${name}.webp`)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    art[name] = t
  }))
}

/* ---------------------------------------------------------------- paper */

export const paper = (map, more) => new THREE.MeshStandardMaterial({
  map, color: '#b9b9b9', emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.36, roughness: 1, envMapIntensity: 0,
  alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, ...more,
})
let back = null

/** A sheet that curls slightly and folds up from its lower edge. */
function sheet(map, height, { curl = 0.05 } = {}) {
  const width = (height * map.image.width) / map.image.height
  const g = new THREE.PlaneGeometry(width, height, 10, 6).translate(0, height / 2, 0)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, (p.getX(i) / width) ** 2 * -curl * width + (p.getY(i) / height) ** 2 * curl * height * 0.6)
  g.computeVertexNormals()
  const pivot = new THREE.Group()
  const face = new THREE.Mesh(g, paper(map))
  // A second sheet behind gives the cutout the thickness of card.
  back ??= new THREE.Color('#cfc6b2')
  const card = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: back, map, roughness: 1, alphaTest: 0.5, side: THREE.DoubleSide, envMapIntensity: 0 }))
  card.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a *= texture2D(map, vMapUv).a;') }
  card.position.z = -0.07
  face.castShadow = face.receiveShadow = card.receiveShadow = true
  pivot.add(face, card)
  return pivot
}

/** An outline with a hand-torn, cut or pixel edge. */
export function outline(points, { tear = 0, seed = 1, scale = 1 } = {}) {
  const roll = dice(seed)
  const shape = new THREE.Shape()
  const out = []
  points.forEach(([x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length]
    const n = tear ? Math.max(1, Math.round(Math.hypot(nx - x, ny - y) / 0.14)) : 1
    for (let k = 0; k < n; k++) {
      const a = lerp(x, nx, k / n)
      const b = lerp(y, ny, k / n)
      const push = 1 + (tear ? (roll(-1, 1) * 0.5 + Math.sin((i * n + k) * 0.31 + seed) * 0.5) * tear / 6 : 0)
      out.push(new THREE.Vector2(a * scale * push, b * scale * push))
    }
  })
  return shape.setFromPoints(out)
}
export const circle = (r, n = 90, wobble = () => 0) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * TAU
  const k = r + wobble(a)
  return [Math.cos(a) * k, Math.sin(a) * k]
})

let grain = null
const fibres = () => (grain ??= (() => {
  const t = canvasTexture(512, 512, (c, w) => {
    const roll = dice(5)
    c.fillStyle = '#f4f4f4'
    c.fillRect(0, 0, w, w)
    for (let i = 0; i < 5200; i++) {
      const v = Math.floor(roll(200, 255))
      c.strokeStyle = `rgba(${v},${v},${v},.35)`
      c.beginPath()
      const x = roll(w)
      const y = roll(w)
      c.moveTo(x, y)
      c.lineTo(x + roll(-9, 9), y + roll(-9, 9))
      c.stroke()
    }
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(0.16, 0.16)
  return t
})())

/** Stacked card. The first layer is the ground the audience stands on, its top at y = 0. */
export function stack(group, points, layers, { tear = 0, ground } = {}) {
  let y = 0
  layers.forEach(([color, depth, scale], i) => {
    y -= depth
    const g = new THREE.ExtrudeGeometry(outline(points, { tear, seed: i * 13 + 3, scale }), { depth, bevelEnabled: false, curveSegments: 4 })
    const side = new THREE.MeshStandardMaterial({ color: i ? color : '#e9e2d0', map: fibres(), roughness: 1, envMapIntensity: 0.1 })
    const top = i === 0 && ground ? ground : side
    const mesh = new THREE.Mesh(g, [top, side])
    mesh.rotation.x = flat[0]
    mesh.position.y = y
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  })
}
/** A printed ground. Extruded shapes use their own coordinates as texture coordinates. */
export function print(map, size, more) {
  const t = map.clone()
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(1 / size, 1 / size)
  t.offset.set(0.5, 0.5)
  return new THREE.MeshStandardMaterial({ map: t, color: '#dcdcdc', roughness: 1, envMapIntensity: 0.1, ...more })
}

/**
 * Builds a world from a list of pieces: [picture or model, x, y, z, height, options].
 * `sway` rocks a piece, `drift` floats it, `flap` folds its wings. For a model the
 * height is a scale.
 */
export function diorama(pieces, base, live = () => {}) {
  const group = new THREE.Group()
  base(group)
  const items = pieces.map(([piece, x, y, z, height, o = {}], i) => {
    const solid = Boolean(piece.isObject3D)
    const pivot = solid ? new THREE.Group().add(piece) : sheet(piece, height, o)
    if (solid) piece.scale.multiplyScalar(height)
    pivot.position.set(x, y, z)
    pivot.rotation.order = 'YXZ'
    group.add(pivot)
    return { pivot, solid, x, y, z, o, phase: i * 1.9, open: new Spring(0, 46, solid ? 10 : 7.5) }
  })
  const slot = new THREE.Group()
  group.add(slot)
  return {
    group, items, slot,
    /** `up` is how far the book is open, `lean` tips the pieces towards a camera above. */
    update(t, dt, { up = 1, lean = 0.1, size = 1, still = false }) {
      const beat = still ? 0 : Math.floor(t * 8) / 8
      for (const [i, { pivot, solid, x, y, z, o, phase, open }] of items.entries()) {
        open.goal = up > 0.35 + i * 0.07 ? 1 : 0
        const k = open.step(dt, still)
        const sway = Math.sin(beat * (o.pace ?? 0.9) + phase) * (o.sway ?? (solid ? 0 : 0.02))
        pivot.rotation.set(-lerp(1.5, solid ? lean * 0.5 : lean + (o.lean ?? 0), k), o.turn ?? 0, sway)
        pivot.position.set(x + Math.sin(beat * 0.7 + phase) * (o.slide ?? 0), y + Math.sin((solid ? t : beat) * 0.9 + phase) * (o.drift ?? 0), z)
        pivot.scale.setScalar(size * (solid ? Math.max(0.01, k) : 1))
        if (o.flap) pivot.scale.x *= 1 - Math.max(0, Math.sin(beat * 5 + phase)) * o.flap
        pivot.visible = k > 0.02
      }
      slot.scale.setScalar(size)
      slot.rotation.x = -lerp(1.5, lean, Math.min(1, items[0]?.open.x ?? 1))
      live(t, beat)
    },
  }
}

/* ---------------------------------------------------------------- drawn and recoloured paper */

/** Draws a picture and cuts it out with a rim of card, or of light. */
export function cut(width, height, draw, { edge = '#f4ecdc', rim = 10 } = {}) {
  const layer = document.createElement('canvas')
  layer.width = width
  layer.height = height
  draw(layer.getContext('2d'), width, height)
  const shade = document.createElement('canvas')
  shade.width = width
  shade.height = height
  const s = shade.getContext('2d')
  s.drawImage(layer, 0, 0)
  s.globalCompositeOperation = 'source-in'
  s.fillStyle = edge
  s.fillRect(0, 0, width, height)
  return canvasTexture(width, height, c => {
    for (let i = 0; i < 24; i++) c.drawImage(shade, Math.cos((i / 24) * TAU) * rim, Math.sin((i / 24) * TAU) * rim)
    c.drawImage(layer, 0, 0)
  })
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
/** Reprints a museum picture in two or three inks. `pixel` turns it into a dithered screen image. */
export function duo(name, inks, pixel = 0) {
  const { image } = art[name]
  const shrink = pixel || 1
  const w = Math.round(image.width / shrink)
  const h = Math.round(image.height / shrink)
  const texture = canvasTexture(w, h, c => {
    c.drawImage(image, 0, 0, w, h)
    const data = c.getImageData(0, 0, w, h)
    const d = data.data
    const tones = inks.map(hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)))
    for (let i = 0; i < d.length; i += 4) {
      const x = (i / 4) % w
      const y = Math.floor(i / 4 / w)
      let v = clamp(((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255 - 0.12) * 1.25) * (tones.length - 1)
      if (pixel) v = Math.floor(v + (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16)
      const a = tones[Math.min(Math.floor(v), tones.length - 1)]
      const b = tones[Math.min(Math.floor(v) + 1, tones.length - 1)]
      for (let j = 0; j < 3; j++) d[i + j] = lerp(a[j], b[j], v - Math.floor(v))
      if (pixel) d[i + 3] = d[i + 3] > 127 ? 255 : 0
    }
    c.putImageData(data, 0, 0)
  })
  if (pixel) texture.magFilter = THREE.NearestFilter
  return texture
}

/* ---------------------------------------------------------------- card models */

const SHAPES = {
  box, ball, tube, cone, ring, pipe,
  /** A flat outline with a thickness, standing up and centred on its depth. */
  poly: (points, depth = 0.1) => new THREE.ExtrudeGeometry(polygon(points), { depth, bevelEnabled: false }).translate(0, 0, -depth / 2),
  slab: (w, h, r, depth) => slab(roundRect(w, h, r), depth, 0, 1).translate(0, 0, -depth / 2),
}
let cards = null
const materials = () => (cards ??= (() => {
  // Painted card with pale cut edges. It carries a little light of its own, like the printed sheets.
  const card = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, envMapIntensity: 0.15, side: THREE.DoubleSide })
  card.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rim; varying vec2 vRim;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRim = rim;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRim;').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 line = min(vRim, 1. - vRim) / max(fwidth(vRim), 1e-5);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .35 + .6, (1. - smoothstep(.6, 2., min(line.x, line.y))) * .55);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb * .3; diffuseColor.rgb *= .8;')
  }
  return { card, lamp: new THREE.MeshBasicMaterial({ vertexColors: true }) }
})())

/**
 * A card model from parts: [shape, its sizes, colour, position, turn, scale]. Parts that
 * never move against each other become one mesh. A colour with a star in front glows.
 */
export function model(parts) {
  const group = new THREE.Group()
  for (const glowing of [false, true]) {
    const list = parts.filter(p => p[2].startsWith('*') === glowing)
    if (!list.length) continue
    const position = []
    const normal = []
    const color = []
    const rim = []
    for (const [shape, sizes, paintName, at, turn, size] of list) {
      const source = SHAPES[shape](...sizes)
      const g = (source.index ? source.toNonIndexed() : source).applyMatrix4(matrixOf(at, turn, size))
      const c = new THREE.Color(paintName.replace('*', ''))
      if (glowing) c.multiplyScalar(1.35)
      const n = g.attributes.position.count
      for (const v of g.attributes.position.array) position.push(v)
      for (const v of g.attributes.normal.array) normal.push(v)
      for (let i = 0; i < n; i++) {
        color.push(c.r, c.g, c.b)
        if (shape === 'box') rim.push(g.attributes.uv.getX(i), g.attributes.uv.getY(i))
        else rim.push(0.5, 0.5)
      }
      source.dispose()
    }
    const g = new THREE.BufferGeometry()
    for (const [name, data, size] of [['position', position, 3], ['normal', normal, 3], ['color', color, 3], ['rim', rim, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data, size))
    const mesh = new THREE.Mesh(g, materials()[glowing ? 'lamp' : 'card'])
    mesh.castShadow = mesh.receiveShadow = !glowing
    group.add(mesh)
  }
  return group
}
/** Puts several things in one group. Items are objects or [object, x, y, z]. */
export function set(...items) {
  const group = new THREE.Group()
  for (const item of items) {
    const [object, x = 0, y = 0, z = 0] = Array.isArray(item) ? item : [item]
    object.position.add(tmp.set(x, y, z))
    group.add(object)
  }
  return group
}
const tmp = new THREE.Vector3()

/* ---------------------------------------------------------------- screens */

/** Shared by every screen, so one assignment per frame keeps them all running. */
export const CLOCK = { value: 0 }

/**
 * A wall of light points. `mode` 0 is a stage show with running text, 1 a film leader,
 * 2 a rack of status lights, 3 a feed that swipes to the next video.
 */
export function display(width, height, { mode = 0, inks, dots = 20, text = null }) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.ShaderMaterial({
    uniforms: {
      time: CLOCK, mode: { value: mode }, ink: { value: inks.map(c => new THREE.Color(c)) }, size: { value: new THREE.Vector2(width, height) }, dots: { value: dots },
      words: { value: text ?? blank() }, wide: { value: text ? text.image.width / text.image.height : 1 },
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `
      uniform float time, dots, wide; uniform int mode; uniform vec3 ink[4]; uniform vec2 size; uniform sampler2D words; varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      vec3 scene(vec2 p, float n) {
        float r = length(p), a = atan(p.y, p.x);
        float k = mod(n, 3.);
        float s = k < 1. ? step(.5, fract(r * 2.2 - time * .7)) : k < 2. ? step(.5, fract(a * 1.2732 + time * .25)) : step(0., sin(p.x * 5. + sin(p.y * 4. + time * 1.6) * 1.4));
        return mix(mix(ink[0], ink[1], s), ink[2], step(r, .34 + .06 * sin(time * 3. + n)));
      }
      void main() {
        vec2 q = vUv * size * dots;
        vec2 uv = mode == 1 || mode == 3 ? vUv : (floor(q) + .5) / (size * dots);
        vec2 p = (uv - .5) * size;
        vec3 c = ink[0];
        if (mode == 0) {
          // Shards open from the centre, level meters rise below, words run on top.
          float a = atan(p.y + size.y * .2, p.x) * 3.8197;
          float ray = step(.5, fract(a + floor(time * 4.) * .125));
          c = mix(ink[0], ink[1], ray * smoothstep(size.x * .6, 0., length(p)));
          float bar = floor(uv.x * size.x * 3.);
          float level = .12 + .5 * abs(sin(bar * 1.7 + time * 3.1) * sin(bar * .53 - time * 2.2));
          c = mix(c, mix(ink[2], ink[3], uv.y * 2.4), step(uv.y, level) * step(.2, fract(uv.x * size.x * 3.)));
          vec2 w = vec2((uv.x * size.x / (size.y * .42) + time * .5) / wide, (uv.y - .5) / .42);
          float word = step(0., w.y) * step(w.y, 1.) * step(.45, texture2D(words, vec2(fract(w.x), w.y)).r);
          c = mix(c, ink[3], word);
        } else if (mode == 1) {
          // A film leader counts down.
          float beat = mod(time, 3.);
          float sweep = step(atan(p.x, p.y) / 6.2832 + .5, fract(time));
          float r = length(p);
          c = mix(ink[0], ink[1], sweep * .55);
          c = mix(c, ink[2], smoothstep(.04, .02, abs(r - size.y * .40)) + smoothstep(.04, .02, abs(r - size.y * .33)) + step(abs(p.x), .015) + step(abs(p.y), .015));
          vec2 w = p / (size.y * .62) + .5;
          if (w.x > 0. && w.x < 1. && w.y > 0. && w.y < 1.) c = mix(c, ink[2], texture2D(words, vec2((floor(beat) + w.x) / 3., w.y)).r);
          c *= .92 + .08 * hash(floor(q) + floor(time * 12.));
        } else if (mode == 2) {
          vec2 id = floor(uv * size * dots * .5);
          float on = step(.35, hash(id + floor(time * (.6 + hash(id) * 2.5))));
          c = mix(ink[0], mix(ink[1], mix(ink[2], ink[3], step(.9, hash(id + 5.))), step(.6, hash(id + 9.))), on);
        } else {
          float turn = time / 2.6, n = floor(turn), swipe = smoothstep(.82, 1., fract(turn));
          float y = p.y - swipe * size.y;
          bool up = y < -size.y * .5;
          c = scene(vec2(p.x, up ? y + size.y : y), up ? n + 1. : n);
          // A caption and the buttons of any short video app.
          c = mix(c, ink[3], step(abs(p.y + size.y * .36), .07) * step(p.x, size.x * .12) * step(-size.x * .4, p.x));
          for (int i = 0; i < 3; i++) c = mix(c, ink[3], step(length(p - vec2(size.x * .37, -size.y * .06 - float(i) * .42)), .13));
        }
        if (mode == 0 || mode == 2) {
          vec2 d = fract(mode == 2 ? q * .5 : q) - .5;
          // Seen from far away the points blend into an even picture.
          float far = clamp(fwidth(q.x) * 1.6, 0., 1.);
          c *= mix(smoothstep(.5, .34, length(d)) * 1.25 + .06, .8, far);
        }
        gl_FragColor = vec4(c * 1.15, 1.);
      }`,
  }))
  return mesh
}
let none = null
const blank = () => (none ??= canvasTexture(4, 4, c => c.fillRect(0, 0, 4, 4)))
/** White words on black, for a display. */
export const lettering = (text, width = 1024) => canvasTexture(width, 96, (c, w, h) => {
  c.fillStyle = '#000'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#fff'
  c.font = '900 88px Archivo'
  c.textBaseline = 'middle'
  const natural = c.measureText(text).width
  c.scale((w * 0.97) / natural, 1)
  c.fillText(text, 0, h / 2 + 5)
})

/** A beam of light. */
export function beam(width, length, color, power = 0.4) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, width / 2, length, 0, -width / 2, length, 0], 3))
  return new THREE.Mesh(g, light(color, power))
}

/** Teeth and a hole, as an outline for `poly`. */
export const gear = (teeth, r, depth = 0.16) => Array.from({ length: teeth * 4 }, (_, i) => {
  const a = (i / (teeth * 4)) * TAU
  const k = i % 4 < 2 ? r : r * (1 - depth)
  return [Math.cos(a) * k, Math.sin(a) * k]
})

/* ---------------------------------------------------------------- portraits */

/** A creator's own photo, cut the same way as the rest of their island. */
export function portrait(image, style) {
  const roll = dice(31)
  const n = style === 'cut' ? 9 : style === 'pixel' ? 0 : 150
  const texture = canvasTexture(560, 600, (c, w, h) => {
    const trace = (r, rough, seed) => {
      c.beginPath()
      if (style === 'pixel') return c.rect(w / 2 - r, h / 2 - r, r * 2, r * 2)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU - 1.2
        const k = style === 'cut' ? r * (i % 2 ? 0.93 : 1.06) : style === 'soft' ? r : r + (Math.sin(i * 0.9 + seed) + Math.sin(i * 2.3 + seed * 2)) * rough * 0.5 + roll(-rough, rough)
        c.lineTo(w / 2 + Math.cos(a) * k, h / 2 + Math.sin(a) * k * (style === 'soft' ? 1.08 : 1))
      }
      c.closePath()
    }
    c.fillStyle = '#f4eee0'
    trace(252, 7, 1)
    c.fill()
    trace(style === 'soft' ? 228 : 232, 4, 5)
    c.clip()
    const s = 520
    if (style === 'pixel') {
      const small = document.createElement('canvas')
      small.width = small.height = 34
      small.getContext('2d').drawImage(image, 0, 0, 34, 34)
      c.imageSmoothingEnabled = false
      c.drawImage(small, (w - s) / 2, (h - s) / 2, s, s)
    } else c.drawImage(image, (w - s) / 2, (h - s) / 2, s, s)
  })
  return texture
}

export function hang(world, theme, image) {
  for (const old of [...world.slot.children]) {
    old.children.forEach(m => { m.material.map?.dispose(); m.material.dispose(); m.geometry.dispose() })
    world.slot.remove(old)
  }
  if (!image) return
  const { at, height } = theme.photo
  world.slot.position.set(...at)
  world.slot.add(sheet(portrait(image, theme.style), height))
}
