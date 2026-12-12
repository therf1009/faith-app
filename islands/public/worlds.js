import * as THREE from './vendor/three.js'
import { Kit, TAU, ball, box, canvasTexture, cone, dice, glow, light, lerp, paint, pipe, polygon, ring, roundRect, slab, tube } from './kit.js'

/**
 * One world per creator. Each is about 6 units in radius. Scenery stays at the back
 * (negative z) and on the sides, so the audience has the front of the plate to itself.
 *
 * `lens` shapes the glass on the map, `sky` is the light once you are inside.
 */

const ACID = '#c6ff1a'
const flatTop = [-Math.PI / 2, 0, 0]

/** Thin stacked layers, like a product chip. The top sits at y = 0. */
function plate(kit, shape, layers) {
  let y = 0
  layers.forEach(([color, depth, scale, more], i) => {
    y -= depth + 0.08
    kit.fix(slab(shape, depth, 0.05), paint(color, more), [0, y + (i ? 0 : 0.03), 0], flatTop, [scale, scale, 1])
    y -= 0.1
  })
}

/* ------------------------------------------------ Vlad: everything has an edge */

function sharp() {
  const kit = new Kit()
  const roll = dice(7)
  const cut = (color, more) => paint(color, { flatShading: true, roughness: 0.6, ...more })
  const sand = cut('#ffcf8a')
  const coral = cut('#ff3d2e')
  const pink = cut('#ff4f9a')
  const bone = cut('#f2efe2')
  const ink = cut('#141414')
  const acid = cut(ACID)
  const outline = [[-6.6, 1], [-5.1, 4.2], [-2.2, 4.4], [-0.6, 6.3], [2.4, 5], [5.6, 4.9], [5.4, 1.6], [6.9, -1.4], [4.4, -3.6], [2.6, -5.9], [-0.6, -5], [-3.4, -6], [-5.6, -3.1]]
  plate(kit, polygon(outline), [['#ffcf8a', 0.3, 1], ['#ff3d2e', 0.12, 1.03], ['#141414', 0.24, 0.96], [ACID, 0.08, 0.9]])

  // Sea of shards. Heights change every frame, flat shading finds the facets.
  const inside = (x, z) => {
    let hit = false
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const [xi, yi] = outline[i]
      const [xj, yj] = outline[j]
      if (yi > -z !== yj > -z && x < ((xj - xi) * (-z - yi)) / (yj - yi) + xi) hit = !hit
    }
    return hit
  }
  const step = 0.62
  const points = []
  const at = (i, j) => [i * step + (j % 2 ? step / 2 : 0) + Math.sin(i * 7 + j * 3) * 0.12, 0, j * step * 0.86 + Math.cos(i * 5 + j) * 0.1]
  for (let j = -9; j < -1; j++) {
    for (let i = -11; i < 11; i++) {
      const o = j % 2 ? 1 : 0
      for (const tri of [[at(i, j), at(i + o, j + 1), at(i + 1, j)], [at(i + 1, j), at(i + o, j + 1), at(i + o + 1, j + 1)]]) {
        const mid = [(tri[0][0] + tri[1][0] + tri[2][0]) / 3, (tri[0][2] + tri[1][2] + tri[2][2]) / 3]
        if (inside(...mid) && mid[1] < -0.9 + Math.sin(mid[0] * 1.3) * 0.5) points.push(...tri.flat())
      }
    }
  }
  const sea = new THREE.BufferGeometry()
  sea.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  sea.computeVertexNormals()
  kit.move(sea, cut('#00b8d9', { roughness: 0.18, metalness: 0.35, emissive: '#003a5c', emissiveIntensity: 0.6, side: THREE.DoubleSide }))
  const wave = (x, z, t) => {
    const saw = v => Math.abs(((v % 2) + 2) % 2 - 1)
    return 0.12 + Math.pow(saw(x * 0.35 + z * 0.5 + t * 0.45), 3) * 0.75 + saw(x * 0.8 - t * 0.6) * 0.16
  }

  // Three counter-rotating star suns.
  const star = (n, r, inner) => polygon(Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * TAU
    const k = i % 2 ? inner : r
    return [Math.cos(a) * k, Math.sin(a) * k]
  }))
  const suns = [
    kit.move(slab(star(22, 3.5, 2.5), 0.1, 0), glow('#ff2f7d', 0.9), [-1.6, 3.7, -5.2]),
    kit.move(slab(star(16, 2.8, 1.9), 0.1, 0), glow('#ff6a1a', 1.25), [-1.6, 3.7, -4.95]),
    kit.move(slab(star(11, 1.75, 1.15), 0.12, 0), glow('#ffd83a', 1.7), [-1.6, 3.7, -4.7]),
  ]

  // The cliff that gave the creator a name.
  for (let i = 0; i < 9; i++) {
    const x = -5.3 + i * 0.36 + roll(-0.1, 0.1)
    const h = 1.1 + roll(2.2) * (1 - i / 11)
    kit.fix(cone(0.62, h, 4), i % 3 ? coral : pink, [x, h / 2, -2.6 + roll(-0.9, 1.6)], [roll(-0.1, 0.1), roll(3), roll(-0.16, 0.16)])
  }

  // Stage: truss, screen, speakers, beams.
  const stage = kit.holder([3, 0, -2.5])
  stage.rotation.y = -0.42
  const on = (g, m, p, r, s) => kit.move(g, m, p, r, s, stage)
  on(box(4.6, 0.4, 2.2), ink, [0, 0.2, 0])
  on(box(4.64, 0.1, 2.24), glow(ACID, 1.1), [0, 0.06, 0])
  for (const x of [-2.15, 2.15]) {
    on(box(0.14, 3.6, 0.14), bone, [x, 2, -0.8])
    on(box(0.14, 3.2, 0.14), bone, [x * 0.94, 1.8, 0.5], [0.2, 0, 0])
    for (let k = 0; k < 4; k++) on(box(0.72, 0.5, 0.6), ink, [x * 1.16, 0.65 + k * 0.52, 0.2], [k * 0.05, 0, 0])
    for (let k = 0; k < 4; k++) on(cone(0.17, 0.12, 6), coral, [x * 1.16, 0.65 + k * 0.52, 0.52], [Math.PI / 2, 0, 0])
  }
  const roof = polygon([[-2.7, 0], [-1.7, 0.75], [-0.6, 0.3], [0, 1.25], [0.7, 0.35], [1.9, 0.9], [2.7, 0]])
  on(slab(roof, 1.9, 0), coral, [0, 3.65, -1.1])
  let beat = 0
  const screen = canvasTexture(256, 128, (c, w, h, t = 0) => {
    c.fillStyle = '#0a0a0a'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 16; i++) {
      const v = Math.abs(Math.sin(t * 3 + i * 0.9) * Math.sin(t * 1.7 + i * 0.37))
      c.fillStyle = i % 5 === 0 ? '#ff3d2e' : '#c6ff1a'
      c.beginPath()
      c.moveTo(i * 16 + 2, h)
      c.lineTo(i * 16 + 8, h - 12 - v * 104)
      c.lineTo(i * 16 + 14, h)
      c.fill()
    }
  })
  on(new THREE.PlaneGeometry(3.7, 1.9), new THREE.MeshBasicMaterial({ map: screen, color: '#ffffff' }), [0, 1.95, -0.72])
  const beams = Array.from({ length: 6 }, (_, i) => {
    const pivot = kit.holder([-1.8 + i * 0.72, 3.5, 0.2], stage)
    kit.move(cone(0.5, 6, 4), light(['#ff2f7d', ACID, '#00d5ff'][i % 3], 0.16), [0, 3, 0], [Math.PI, 0.78, 0], [1, 1, 0.25], pivot)
    return pivot
  })

  // Origami palms, parasols, boards, bunting.
  const blade = new THREE.BufferGeometry()
  blade.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.8, 0.35, -0.24, 1.9, -0.45, 0, 0, 0, 0, 1.9, -0.45, 0, 0.8, 0.35, 0.24, 0, 0, 0, 0.8, 0.1, 0, 0.8, 0.35, -0.24, 0, 0, 0, 0.8, 0.35, 0.24, 0.8, 0.1, 0], 3))
  blade.computeVertexNormals()
  const palms = [[-4.9, -0.2, 1.1], [5.3, 0.4, 0.95], [-3.9, 1.2, 0.8], [5, -1, 1.2], [0.1, -1.6, 0.9]].map(([x, z, s], i) => {
    const palm = kit.holder([x, 0, z])
    palm.scale.setScalar(s)
    let px = 0
    for (let k = 0; k < 6; k++) {
      px += k * 0.035
      kit.move(tube(0.1, 0.16, 0.5, 5), k % 2 ? coral : sand, [px, 0.25 + k * 0.46, 0], [0, k, -k * 0.05], 1, palm)
    }
    const crown = kit.holder([px + 0.05, 2.9, 0], palm)
    const leaf = cut(i % 2 ? '#00d18f' : ACID, { side: THREE.DoubleSide })
    for (let k = 0; k < 8; k++) kit.move(blade, leaf, [0, 0, 0], [0, (k / 8) * TAU + i, 0], roll(0.75, 1), crown)
    return { palm, crown, phase: i * 1.7 }
  })
  for (const [x, z, a, b] of [[-5.1, 1.9, coral, bone], [-3.2, -0.6, pink, bone], [5.4, 2, acid, ink], [4.3, 0.2, coral, bone]]) {
    kit.fix(tube(0.04, 0.04, 1.3, 5), bone, [x, 0.65, z])
    for (let k = 0; k < 8; k++) {
      const a0 = (k / 8) * TAU
      const a1 = ((k + 1) / 8) * TAU
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.42, 0, Math.cos(a1) * 0.85, 0, Math.sin(a1) * 0.85, Math.cos(a0) * 0.85, 0, Math.sin(a0) * 0.85], 3))
      g.computeVertexNormals()
      kit.fix(g, k % 2 ? a : b, [x, 1.2, z], [0.12, 0, 0.1])
    }
  }
  const board = polygon([[0, 1.15], [0.24, 0.5], [0.2, -0.8], [0, -1.1], [-0.2, -0.8], [-0.24, 0.5]])
  ;[coral, acid, pink, bone].forEach((m, i) => kit.fix(slab(board, 0.06, 0), m, [-5.6 + i * 0.36, 1.1, 0.9 - i * 0.12], [-0.16, 0.5, 0.05 * i]))
  const flags = Array.from({ length: 15 }, (_, i) => {
    const u = i / 14
    const tri = new THREE.BufferGeometry()
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.17, 0, 0, 0, -0.42, 0, 0.17, 0, 0], 3))
    tri.computeVertexNormals()
    return kit.move(tri, cut(['#ff3d2e', ACID, '#f2efe2', '#00b8d9', '#ff4f9a'][i % 5], { side: THREE.DoubleSide }),
      [lerp(-4.7, 1.2, u), 3.1 - Math.sin(u * Math.PI) * 0.9, lerp(-0.2, -1.5, u)])
  })
  const shards = Array.from({ length: 14 }, (_, i) =>
    kit.move(cone(0.14 + roll(0.16), 0.5 + roll(0.6), 3), [coral, acid, pink, bone][i % 4], [0, 0, 0], [roll(3), roll(3), roll(3)]))

  kit.done()
  return {
    group: kit.group,
    update(t, dt, awake) {
      const p = sea.attributes.position
      for (let i = 0; i < p.count; i++) p.setY(i, wave(p.getX(i), p.getZ(i), t))
      p.needsUpdate = true
      suns.forEach((s, i) => {
        s.rotation.z = t * (i % 2 ? -0.22 : 0.16) * (1 + i * 0.4)
        s.scale.setScalar(1 + Math.max(0, Math.sin(t * 4.2)) ** 6 * 0.06 * (i + 1))
      })
      beams.forEach((b, i) => b.rotation.set(Math.sin(t * 1.1 + i) * 0.35 + 0.3, 0, Math.sin(t * 0.8 + i * 1.4) * 0.6))
      palms.forEach(({ palm, crown, phase }) => {
        palm.rotation.z = Math.sin(t * 1.2 + phase) * 0.04
        crown.rotation.set(Math.sin(t * 1.9 + phase) * 0.08, 0, Math.cos(t * 1.6 + phase) * 0.08)
      })
      flags.forEach((f, i) => { f.rotation.x = Math.sin(t * 3.4 + i * 0.7) * 0.5 })
      shards.forEach((s, i) => {
        const a = t * 0.16 + (i / shards.length) * TAU
        const r = 7 + Math.sin(i * 5) * 0.7
        s.position.set(Math.cos(a) * r, 1.4 + Math.sin(t * 0.7 + i * 2) * 1.3, Math.sin(a) * r * 0.8)
        s.rotation.x += dt * 0.8
        s.rotation.y += dt * 1.1
      })
      beat += dt
      if (awake && beat > 0.05) {
        beat = 0
        screen.redraw(t)
      }
    },
  }
}

/* ------------------------------------------------ Teo: no edges at all */

function soft() {
  const kit = new Kit()
  const roll = dice(21)
  const felt = (color, more) => paint(color, { roughness: 1, ...more })
  const sage = felt('#8eb487')
  const moss = felt('#648c66')
  const mist = felt('#b4cda6')
  const cream = felt('#ece4cd')
  const bark = felt('#c7ab8b')
  const blob = new THREE.Shape()
  const outline = Array.from({ length: 64 }, (_, i) => {
    const a = (i / 64) * TAU
    const r = 6.1 + Math.sin(a * 3 + 1) * 0.35 + Math.sin(a * 2) * 0.3
    return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)
  })
  blob.setFromPoints(outline)
  plate(kit, blob, [['#8fb388', 0.36, 1], ['#f4efe0', 0.2, 1.04], ['#7fa07c', 0.2, 0.97], ['#cfdcc4', 0.14, 0.88]])

  for (const [x, z, w, h, d, m] of [
    [-3.4, -3.2, 2.8, 1.9, 2], [0.4, -4.1, 3.2, 1.5, 1.6], [3.7, -3, 2.6, 2.2, 2], [-5, -0.8, 1.2, 0.9, 1.6], [5.2, -0.3, 1, 0.75, 1.5],
  ].map((row, i) => [...row, [sage, mist, moss, mist, sage][i]])) kit.fix(ball(1, 48), m, [x, -0.15, z], [0, 0, 0], [w, h, d])

  // A doorway with light behind it.
  const haze = (inner, outer) => canvasTexture(256, 256, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
    g.addColorStop(0, inner)
    g.addColorStop(1, outer)
    c.fillStyle = g
    c.fillRect(0, 0, w, w)
  })
  const doorway = roundRect(2.3, 3.5, 1.14)
  const hole = new THREE.Path()
  hole.setFromPoints(roundRect(1.66, 2.86, 0.82).getPoints(24).map(p => new THREE.Vector2(p.x, p.y - 0.12)).reverse())
  const wall = roundRect(2.3, 3.5, 1.14)
  wall.holes.push(hole)
  kit.fix(slab(wall, 0.42, 0.12, 6), cream, [0, 1.75, -2.3])
  const door = kit.move(new THREE.ShapeGeometry(doorway, 24), glow('#fff3c9', 1.25), [0, 1.7, -2.2], [0, 0, 0], 0.82)
  const halo = kit.move(new THREE.PlaneGeometry(9, 9), light('#fff1c4', 0.5, { map: haze('rgba(255,244,205,.9)', 'rgba(255,244,205,0)') }), [0, 2, -2.6])
  for (let i = 0; i < 3; i++) kit.fix(slab(roundRect(2.7 + i * 0.55, 1 + i * 0.5, 0.45), 0.1, 0.06, 5), cream, [0, 0.36 - i * 0.14, -1.55 + i * 0.12], flatTop)
  for (let i = 0; i < 7; i++) kit.fix(ball(0.42, 24), cream, [Math.sin(i * 1.1) * 0.5, 0.02, -0.5 + i * 0.72], [0, 0, 0], [1, 0.16, 0.72])

  // Pond and reeds.
  kit.fix(tube(1.25, 1.25, 0.06, 64), paint('#d5ebe4', { roughness: 0.08, metalness: 0.4 }), [-3.2, 0.03, 0.2], [0, 0, 0], [1.25, 1, 0.8])
  const ripples = [0, 1, 2].map(() => kit.move(ring(1, 0.012, 64), light('#ffffff', 0.5), [-3.2, 0.09, 0.2], flatTop))

  const trees = [[-4.4, -1.9, 1.15], [4.4, -1.2, 1.3], [2.7, -2.9, 0.95], [-2.4, -2.5, 0.85], [5, 0.9, 0.72], [-5.2, 0.9, 0.68], [1.9, -3.9, 1.2]].map(([x, z, s], i) => {
    const tree = kit.holder([x, 0.1, z])
    tree.scale.setScalar(s)
    kit.move(new THREE.CapsuleGeometry(0.1, 1, 6, 12), bark, [0, 0.6, 0], [0, 0, 0], 1, tree)
    const crown = kit.holder([0, 1.5, 0], tree)
    const m = [sage, mist, moss][i % 3]
    for (const [cx, cy, cz, r] of [[0, 0.25, 0, 0.72], [0.5, 0, 0.1, 0.5], [-0.46, -0.02, 0.12, 0.54], [0.05, 0.05, 0.45, 0.48], [0.1, 0.72, 0, 0.44]])
      kit.move(ball(r, 28), m, [cx, cy, cz], [0, 0, 0], 1, crown)
    return { crown, phase: i * 1.3 }
  })

  // Conversations, floating.
  const bubbleShape = roundRect(1.5, 0.92, 0.42)
  const tail = new THREE.Shape()
  tail.moveTo(-0.3, 0).quadraticCurveTo(-0.28, -0.5, -0.62, -0.66).quadraticCurveTo(-0.05, -0.62, 0.16, 0)
  const bubbles = [[-2.6, 3.5, -1.4, 0.95, '#f7f3e6'], [2.5, 3.3, -1.2, 1.1, '#dfeccf'], [-4.5, 2.7, 0.2, 0.7, '#e9f1dc'], [4.5, 2.5, 0.6, 0.75, '#f7f3e6'], [1.2, 5, -2.8, 0.8, '#cfe2c4']].map(([x, y, z, s, color], i) => {
    const b = kit.holder([x, y, z])
    b.scale.setScalar(s)
    const m = paint(color, { roughness: 0.45 })
    kit.move(slab(bubbleShape, 0.16, 0.12, 8), m, [0, 0, 0], [0, 0, 0], 1, b)
    kit.move(slab(tail, 0.14, 0.05, 5), m, [i % 2 ? 0.35 : -0.15, -0.3, 0], [0, i % 2 ? Math.PI : 0, 0], 1, b)
    const dots = [-0.36, 0, 0.36].map(dx => kit.move(ball(0.1, 16), paint('#6f9270', { roughness: 0.6 }), [dx, 0, 0.3], [0, 0, 0], 1, b))
    return { b, y, dots, phase: i * 1.9 }
  })
  const orbs = Array.from({ length: 16 }, (_, i) => ({
    mesh: kit.move(ball(0.07 + roll(0.08), 16), glow('#fff0b8', 1.35)), a: (i / 16) * TAU, r: roll(3.2, 6.6), y: roll(0.7, 4.2), v: roll(0.05, 0.14),
  }))
  const clouds = [[-4.6, 4.6, -3.4], [4.8, 5, -3.6], [0.4, 6, -4.6]].map(([x, y, z], i) => {
    const c = kit.holder([x, y, z])
    for (const [cx, cy, r] of [[0, 0, 0.75], [0.8, -0.1, 0.55], [-0.78, -0.12, 0.5], [0.35, 0.36, 0.5]]) kit.move(ball(r, 28), felt('#fbf8ee'), [cx, cy, 0], [0, 0, 0], [1, 0.75, 0.8], c)
    return { c, x, phase: i * 2 }
  })
  const rays = Array.from({ length: 5 }, (_, i) =>
    kit.move(new THREE.PlaneGeometry(0.9 + (i % 2) * 0.6, 9), light('#fff2cc', 0.1), [-2.6 + i * 1.3, 3.8, -2.9], [0, 0, 0.5 - i * 0.25]))

  kit.done()
  return {
    group: kit.group,
    update(t) {
      trees.forEach(({ crown, phase }) => {
        const breath = 1 + Math.sin(t * 0.9 + phase) * 0.025
        crown.scale.set(breath, 2 - breath, breath)
        crown.rotation.z = Math.sin(t * 0.6 + phase) * 0.035
      })
      bubbles.forEach(({ b, y, dots, phase }) => {
        b.position.y = y + Math.sin(t * 0.75 + phase) * 0.22
        b.rotation.set(Math.sin(t * 0.5 + phase) * 0.08, Math.sin(t * 0.4 + phase) * 0.22, Math.sin(t * 0.6 + phase) * 0.05)
        dots.forEach((d, k) => { d.position.y = Math.max(0, Math.sin(t * 3.2 - k * 0.7 + phase)) * 0.13 })
      })
      orbs.forEach(o => {
        const a = o.a + t * o.v
        o.mesh.position.set(Math.cos(a) * o.r, o.y + Math.sin(t * 0.8 + o.a * 3) * 0.35, Math.sin(a) * o.r * 0.8)
      })
      clouds.forEach(({ c, x, phase }) => { c.position.x = x + Math.sin(t * 0.16 + phase) * 0.9 })
      ripples.forEach((r, i) => {
        const k = (t * 0.22 + i / 3) % 1
        r.scale.set(0.2 + k * 1.25, 0.15 + k * 0.85, 1)
        r.material.opacity = (1 - k) * 0.7
      })
      rays.forEach((r, i) => { r.material.opacity = 0.6 + Math.sin(t * 0.5 + i * 1.3) * 0.4 })
      halo.scale.setScalar(1 + Math.sin(t * 0.8) * 0.05)
      door.material.color.setRGB(1.25, 1.14, 0.8).multiplyScalar(1 + Math.sin(t * 0.8) * 0.08)
    },
  }
}

/* ------------------------------------------------ Mara: a record the size of a room */

function vinyl() {
  const kit = new Kit()
  const orange = paint('#ff6a1f', { roughness: 0.45 })
  const bone = paint('#e9e6da', { roughness: 0.6 })
  const ink = paint('#121212', { roughness: 0.55 })
  const steel = paint('#b9b9b2', { roughness: 0.22, metalness: 0.9 })
  const disc = new THREE.Shape()
  disc.absarc(0, 0, 6.2, 0, TAU)
  plate(kit, disc, [['#211c19', 0.34, 1], ['#ff6a1f', 0.16, 1.05], ['#e9e6da', 0.16, 1.01], ['#121212', 0.2, 0.92]])
  for (let i = 0; i < 14; i++) kit.fix(ring(1.3 + i * 0.35, i % 4 ? 0.01 : 0.03, 96), i % 4 ? paint('#57504a', { metalness: 0.6, roughness: 0.4 }) : orange, [0, 0.04, 0], flatTop)

  const face = canvasTexture(1024, 1024, (c, w) => {
    const m = w / 2
    c.fillStyle = '#0b0b0b'
    c.fillRect(0, 0, w, w)
    for (let r = 190; r < 505; r += 3) {
      c.strokeStyle = `rgba(255,255,255,${0.05 + 0.08 * Math.abs(Math.sin(r * 0.13))})`
      c.beginPath()
      c.arc(m, m, r, 0, TAU)
      c.stroke()
    }
    // Light streaks make the turning visible.
    for (const a of [0.4, 2.5, 4.1]) {
      const g = c.createConicGradient(a, m, m)
      g.addColorStop(0, 'rgba(255,240,220,0)')
      g.addColorStop(0.03, 'rgba(255,240,220,.3)')
      g.addColorStop(0.07, 'rgba(255,240,220,0)')
      c.fillStyle = g
      c.beginPath()
      c.arc(m, m, 505, 0, TAU)
      c.arc(m, m, 190, 0, TAU, true)
      c.fill()
    }
    c.fillStyle = '#ff6a1f'
    c.beginPath()
    c.arc(m, m, 176, 0, TAU)
    c.fill()
    c.fillStyle = '#121212'
    c.textAlign = 'center'
    c.font = '900 70px Archivo'
    c.fillText('TUESDAY', m, m - 62)
    c.font = '700 24px "Space Mono"'
    c.fillText('SIDE A · MADE BY A PERSON', m, m + 70)
    c.beginPath()
    c.arc(m, m, 14, 0, TAU)
    c.fill()
  })
  const record = kit.holder([-0.5, 3.4, -3.6])
  record.rotation.x = -0.16
  const platter = kit.holder([0, 0, 0], record)
  kit.move(tube(3.35, 3.35, 0.12, 96), ink, [0, 0, 0], [Math.PI / 2, 0, 0], 1, platter)
  kit.move(new THREE.CircleGeometry(3.32, 96), new THREE.MeshStandardMaterial({ map: face, roughness: 0.32, metalness: 0.25, emissive: '#ffffff', emissiveMap: face, emissiveIntensity: 0.3 }), [0, 0, 0.08], [0, 0, 0], 1, platter)
  for (const s of [-1, 1]) kit.fix(box(0.35, 2.6, 0.7), ink, [-0.5 + s * 1.9, 0.5, -3.75], [0, 0, s * 0.35])
  const arm = kit.holder([3.25, 5.4, -3.2])
  kit.move(tube(0.34, 0.4, 0.5, 32), steel, [0, 0, 0], [Math.PI / 2, 0, 0], 1, arm)
  kit.move(pipe([[0, 0, 0.25], [-0.2, -1, 0.35], [-0.5, -2.1, 0.32], [-1.3, -2.8, 0.25]], 0.07), steel, [0, 0, 0], [0, 0, 0], 1, arm)
  kit.move(box(0.3, 0.6, 0.22), orange, [-1.4, -2.95, 0.22], [0, 0, -0.9], 1, arm)

  // Equaliser running around the back of the plate.
  const bars = new THREE.InstancedMesh(box(0.2, 1, 0.2), new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: '#ff5a10', emissiveIntensity: 0.55, color: '#ff8a3d' }), 58)
  kit.group.add(bars)

  const cones = []
  const speaker = (x, z, turn, scale) => {
    const s = kit.holder([x, 0, z])
    s.rotation.y = turn
    s.scale.setScalar(scale)
    kit.move(slab(roundRect(1.5, 2.5, 0.12), 1, 0.05), ink, [0, 1.3, -0.5], [0, 0, 0], 1, s)
    kit.move(slab(roundRect(1.36, 2.36, 0.08), 0.03, 0), bone, [0, 1.3, 0.56], [0, 0, 0], 1, s)
    for (const [y, r] of [[0.86, 0.54], [2, 0.33]]) {
      kit.move(ring(r, 0.07, 40), ink, [0, y, 0.6], [0, 0, 0], 1, s)
      const c = kit.move(new THREE.SphereGeometry(r, 32, 12, 0, TAU, 0, 1.1), orange, [0, y, 0.2], [Math.PI / 2, 0, 0], [1, 0.8, 1], s)
      kit.move(ball(r * 0.3, 20), ink, [0, 0.95 * r, 0], [0, 0, 0], 1, c)
      cones.push(c)
    }
  }
  speaker(4.6, -1.8, -0.6, 1.1)
  speaker(5.3, -0.2, -0.85, 0.78)
  speaker(-4.9, -1.7, 0.62, 1.1)
  speaker(-5.4, 0, 0.9, 0.72)

  // Microphone.
  const mic = kit.holder([3.5, 0, 0.5])
  kit.move(tube(0.55, 0.62, 0.12, 40), ink, [0, 0.08, 0], [0, 0, 0], 1, mic)
  kit.move(tube(0.045, 0.045, 2.2), steel, [0, 1.15, 0], [0, 0, 0], 1, mic)
  const head = kit.holder([0, 2.3, 0], mic)
  head.rotation.set(0.5, -0.5, 0)
  kit.move(tube(0.17, 0.11, 0.8, 24), ink, [0, -0.3, 0], [0, 0, 0], 1, head)
  kit.move(ball(0.3, 28), steel, [0, 0.24, 0], [0, 0, 0], 1, head)
  kit.move(new THREE.IcosahedronGeometry(0.31, 3), paint('#e0e0d8', { wireframe: true }), [0, 0.24, 0], [0, 0, 0], 1, head)

  // Cassette with turning reels.
  const tape = kit.holder([-3.6, 0.5, 0.7])
  tape.rotation.set(-0.95, 0.35, 0.1)
  kit.move(slab(roundRect(2.1, 1.35, 0.1), 0.22, 0.03), bone, [0, 0, 0], [0, 0, 0], 1, tape)
  kit.move(slab(roundRect(1.85, 0.75, 0.06), 0.02, 0), orange, [0, 0.14, 0.26], [0, 0, 0], 1, tape)
  const reels = [-0.48, 0.48].map(x => {
    const r = kit.holder([x, 0.1, 0.31], tape)
    kit.move(ring(0.2, 0.05, 28), ink, [0, 0, 0], [0, 0, 0], 1, r)
    for (let k = 0; k < 3; k++) kit.move(box(0.36, 0.05, 0.05), ink, [0, 0, 0], [0, 0, (k / 3) * Math.PI], 1, r)
    return r
  })
  for (const [pts, m] of [
    [[[4.2, 0.1, -1.2], [2.6, 0.07, 0.2], [3.2, 0.07, 1.1], [3.5, 0.1, 0.6]], ink],
    [[[-4.6, 0.1, -1.2], [-2.4, 0.07, -1.4], [0.2, 0.07, -2.2], [2, 0.07, -2.4], [4.3, 0.1, -2.1]], orange],
  ]) kit.fix(pipe(pts, 0.05, 90), m)
  const waves = [0, 1, 2].map(i => kit.move(ring(1, 0.018, 96), light('#ff8a3d', 0.9), [-0.5, 3.4, -3.3], [-0.16, 0, 0]))

  kit.done()
  const at = new THREE.Object3D()
  return {
    group: kit.group,
    update(t) {
      platter.rotation.z = -t * 0.9
      arm.rotation.z = Math.sin(t * 0.35) * 0.05
      const kick = Math.max(0, Math.sin(t * 5.2)) ** 8
      for (let i = 0; i < bars.count; i++) {
        const a = Math.PI + (i / (bars.count - 1)) * Math.PI
        const v = Math.abs(Math.sin(t * 2.3 + i * 0.55) * Math.sin(t * 1.3 + i * 0.21)) + kick * 0.3
        const h = 0.18 + v * 1.7
        at.position.set(Math.cos(a) * 5.6, h / 2, Math.sin(a) * 5.6)
        at.rotation.y = -a
        at.scale.set(1, h, 1)
        at.updateMatrix()
        bars.setMatrixAt(i, at.matrix)
      }
      bars.instanceMatrix.needsUpdate = true
      cones.forEach((c, i) => { c.position.z = 0.2 + kick * (i % 2 ? 0.05 : 0.14) })
      reels.forEach(r => { r.rotation.z = -t * 1.6 })
      head.rotation.y = -0.5 + Math.sin(t * 0.6) * 0.12
      waves.forEach((w, i) => {
        const k = (t * 0.4 + i / 3) % 1
        w.scale.setScalar(3.4 + k * 2.2)
        w.material.opacity = (1 - k) ** 2
      })
    },
  }
}

/* ------------------------------------------------ Toni: lunch, at giant scale */

function kitchen() {
  const kit = new Kit()
  const roll = dice(33)
  const glaze = (color, more) => paint(color, { roughness: 0.28, ...more })
  const cream = glaze('#fff6e4')
  const red = glaze('#ff4a2e')
  const violet = glaze('#8d74ff')
  const ink = paint('#17131f')
  const green = paint('#58c26a')
  const yolk = glaze('#ffb01f')
  const wood = paint('#d99a5b')
  const tiles = canvasTexture(512, 512, (c, w) => {
    c.fillStyle = '#efe9ff'
    c.fillRect(0, 0, w, w)
    c.fillStyle = '#b9a8ff'
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) c.fillRect(i * 64, j * 64, 64, 64)
  })
  const shape = roundRect(12, 11.2, 3)
  plate(kit, shape, [['#cfc3ff', 0.34, 1], ['#17131f', 0.12, 1.015], ['#ff4a2e', 0.16, 0.97], ['#fff6e4', 0.18, 0.9]])
  const top = new THREE.ShapeGeometry(roundRect(11.8, 11, 2.9), 24)
  const uv = top.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 8, uv.getY(i) / 8)
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping
  kit.move(top, paint('#ffffff', { map: tiles, roughness: 0.4 }), [0, 0.03, 0], flatTop).castShadow = false

  // The bowl.
  const bowl = kit.holder([-0.3, 0, -2.5])
  const profile = [[0, 0.16], [1.1, 0.16], [1.2, 0], [1.35, 0], [1.4, 0.34], [2.3, 1.1], [2.75, 2.05], [2.86, 2.12], [2.92, 2.02], [2.5, 1], [1.5, 0.42], [0, 0.34]]
  kit.move(new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 72), glaze('#fff6e4', { side: THREE.DoubleSide }), [0, 0, 0], [0, 0, 0], 1, bowl)
  for (const [r, y] of [[2.02, 0.84], [2.44, 1.34]]) kit.move(ring(r + 0.03, 0.055, 80), red, [0, y, 0], flatTop, 1, bowl)
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU
    kit.move(box(0.2, 0.2, 0.04), i % 2 ? violet : red, [Math.cos(a) * 2.28, 1.08, Math.sin(a) * 2.28], [0.62, Math.PI / 2 - a, 0.78, 'YXZ'], 1, bowl)
  }
  const broth = kit.move(tube(2.62, 2.5, 0.06, 64), glaze('#e8862e', { roughness: 0.08, metalness: 0.15 }), [0, 1.78, 0], [0, 0, 0], 1, bowl)
  const noodle = glaze('#ffdf8e')
  for (let i = 0; i < 13; i++) {
    const pts = []
    const a0 = roll(TAU)
    const r0 = roll(0.5, 1.5)
    for (let k = 0; k < 9; k++) {
      const a = a0 + k * 0.75
      pts.push([Math.cos(a) * (r0 + Math.sin(k * 1.7 + i) * 0.5), 1.82 + Math.abs(Math.sin(k * 1.3 + i)) * 0.16, Math.sin(a) * (r0 + Math.cos(k * 1.2 + i) * 0.4)])
    }
    kit.move(pipe(pts, 0.085, 70, 7), noodle, [0, 0, 0], [0, 0, 0], 1, bowl)
  }
  const eggs = [[-1.35, 0.95, 0.4], [-0.45, 1.6, -0.3]].map(([x, z, turn]) => {
    const e = kit.holder([x, 1.98, z], bowl)
    e.rotation.set(0.35, turn, 0.1)
    kit.move(new THREE.SphereGeometry(0.56, 36, 18, 0, TAU, Math.PI / 2, Math.PI / 2), cream, [0, 0, 0], [0, 0, 0], [1, 0.85, 1.25], e)
    kit.move(new THREE.CircleGeometry(0.56, 40), cream, [0, 0, 0], flatTop, [1, 1.25, 1], e)
    kit.move(ball(0.3, 28), yolk, [0, 0.01, 0.06], [0, 0, 0], [1, 0.35, 1], e)
    return e
  })
  for (let i = 0; i < 16; i++) kit.move(ring(0.13 + roll(0.07), 0.04, 20), green, [roll(-1.8, 1.9), 2 + roll(0.06), roll(-1.5, 1.4)], [-Math.PI / 2 + roll(-0.3, 0.3), 0, 0], 1, bowl)
  kit.move(slab(roundRect(1.3, 1.9, 0.06), 0.05, 0), paint('#1f3a2c'), [1.75, 2.5, -1.15], [-0.18, -0.5, -0.2], 1, bowl)
  kit.move(slab(roundRect(1.2, 1.7, 0.06), 0.05, 0), paint('#27493a'), [1.1, 2.5, -1.65], [-0.16, -0.25, -0.05], 1, bowl)

  // Chopsticks keep lifting the same noodles.
  const sticks = kit.holder([0.7, 3.6, 0.1], bowl)
  for (const dx of [-0.11, 0.11]) kit.move(tube(0.1, 0.055, 4.4, 10), red, [1.5 + dx, 1.15, 0], [0, 0, -0.95 + dx * 0.5], 1, sticks)
  const strands = [-0.24, -0.08, 0.08, 0.24].map((z, i) =>
    kit.move(pipe([[0, 0.1, z], [-0.22, -0.4, z * 1.2], [0.1, -1, z * 1.1], [-0.08, -1.9, z * 1.4]], 0.075, 40, 7), noodle, [-0.2 + i * 0.05, 0, 0], [0, 0, 0], 1, sticks))

  const puff = canvasTexture(128, 128, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2)
    g.addColorStop(0, 'rgba(255,255,255,.55)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g
    c.fillRect(0, 0, w, w)
  })
  const steam = Array.from({ length: 14 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: '#ffffff', transparent: true, depthWrite: false }))
    bowl.add(s)
    return { s, phase: i / 14, x: roll(-1.6, 1.6), z: roll(-1.2, 1.2) }
  })

  // Pan and a pancake that never lands wrong.
  const pan = kit.holder([4.1, 0.55, 0.1])
  kit.move(tube(1.25, 1.05, 0.3, 48), ink, [0, 0, 0], [0, 0, 0], 1, pan)
  kit.move(tube(1.12, 1.12, 0.02, 48), paint('#3a3347', { roughness: 0.35, metalness: 0.5 }), [0, 0.15, 0], [0, 0, 0], 1, pan)
  kit.move(new THREE.CapsuleGeometry(0.12, 1.5, 6, 14), red, [1.55, 0.14, 1.2], [0, -0.66, Math.PI / 2], 1, pan)
  const cake = kit.move(tube(0.78, 0.82, 0.14, 40), glaze('#f2b45c'), [4.1, 1, 0.1])
  for (let i = 0; i < 3; i++) kit.fix(ring(0.5 + i * 0.28, 0.05, 40), light('#ff7a3a', 0.9), [4.1, 0.1, 0.1], flatTop)

  // Pantry.
  const label = (text, bg, fg) => canvasTexture(512, 192, (c, w, h) => {
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    c.fillStyle = fg
    c.font = '900 96px Archivo'
    c.textAlign = 'center'
    c.fillText(text, w * 0.25, 128)
    c.fillText(text, w * 0.75, 128)
  })
  for (const [x, y, z, text, bg, fg] of [[-4.6, 0, -2.6, 'BEANS', '#ff4a2e', '#fff6e4'], [-5, 0, -1.2, 'LESS', '#17131f', ACID], [-4.75, 1.46, -2, 'SALT', '#8d74ff', '#fff6e4']]) {
    kit.fix(tube(0.66, 0.66, 1.36, 40), paint('#d9d6e6', { metalness: 0.8, roughness: 0.25 }), [x, y + 0.72, z])
    kit.move(new THREE.CylinderGeometry(0.675, 0.675, 1, 40, 1, true), paint('#ffffff', { map: label(text, bg, fg), roughness: 0.5 }), [x, y + 0.72, z], [0, 2.2, 0])
  }
  kit.fix(slab(roundRect(2.2, 1.4, 0.2), 0.14, 0.04), wood, [-4.3, 0.06, 0.9], [-Math.PI / 2, 0, 0.35])
  for (let i = 0; i < 5; i++) kit.fix(tube(0.34, 0.34, 0.07, 28), [red, green, cream, red, yolk][i], [-4.85 + i * 0.28, 0.32, 0.72 + i * 0.1], [0.2, 0, 0.5])
  const tag = canvasTexture(256, 160, (c, w, h) => {
    c.fillStyle = ACID
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#0a0a0a'
    c.font = '900 104px Archivo'
    c.textAlign = 'center'
    c.fillText('€5', w / 2, 118)
  })
  const price = kit.move(new THREE.PlaneGeometry(1.5, 0.94), new THREE.MeshBasicMaterial({ map: tag, side: THREE.DoubleSide }), [2.7, 3.1, -1.4], [0, -0.3, 0.14])

  const chili = new THREE.LatheGeometry([[0, 0], [0.13, 0.08], [0.16, 0.35], [0.1, 0.8], [0, 1.15]].map(p => new THREE.Vector2(...p)), 16)
  const slice = (skin, flesh) => {
    const g = new THREE.Group()
    kit.move(tube(0.5, 0.5, 0.12, 36), skin, [0, 0, 0], [0, 0, 0], 1, g)
    kit.move(tube(0.43, 0.43, 0.125, 36), flesh, [0, 0, 0], [0, 0, 0], 1, g)
    for (let k = 0; k < 4; k++) kit.move(box(0.84, 0.13, 0.03), cream, [0, 0, 0], [0, (k / 4) * Math.PI, 0], 1, g)
    return g
  }
  const flying = Array.from({ length: 12 }, (_, i) => {
    let item
    if (i % 4 === 0) item = slice(yolk, glaze('#ffe27a'))
    else if (i % 4 === 1) item = slice(red, glaze('#ff8a6b'))
    else if (i % 4 === 2) item = new THREE.Mesh(chili, i % 8 === 2 ? red : green)
    else item = new THREE.Mesh(ball(0.24, 20), violet)
    item.scale.setScalar(roll(0.75, 1.1))
    kit.group.add(item)
    return { item, a: (i / 12) * TAU, r: roll(4.6, 6.6), y: roll(2.4, 5), v: 0.12 + roll(0.06) }
  })

  kit.done()
  return {
    group: kit.group,
    update(t, dt) {
      const lift = Math.sin(t * 1.1) * 0.5 + 0.5
      sticks.position.y = 2.9 + lift * 0.9
      sticks.rotation.z = Math.sin(t * 1.1 + 1) * 0.05
      strands.forEach((s, i) => { s.scale.y = 0.6 + lift * 0.42; s.rotation.z = Math.sin(t * 2.2 + i) * 0.05 })
      broth.rotation.y = t * 0.1
      eggs.forEach((e, i) => { e.position.y = 1.98 + Math.sin(t * 1.3 + i * 2) * 0.035 })
      steam.forEach(({ s, phase, x, z }) => {
        const k = (t * 0.16 + phase) % 1
        s.position.set(x + Math.sin(t * 0.7 + phase * 9) * 0.4 * k, 2 + k * 4, z)
        s.scale.setScalar(0.8 + k * 2.2)
        s.material.opacity = Math.sin(k * Math.PI) * 0.34
      })
      const k = (t * 0.5) % 1
      const air = k < 0.55 ? k / 0.55 : 1
      cake.position.y = 0.86 + Math.sin(air * Math.PI) * 2.3
      cake.rotation.x = k < 0.55 ? air * TAU : 0
      pan.rotation.z = (k > 0.94 || k < 0.1 ? 0.13 : 0) * Math.sin(t * 20) * 0.4
      price.rotation.z = 0.14 + Math.sin(t * 1.4) * 0.08
      flying.forEach((f, i) => {
        const a = f.a + t * f.v
        f.item.position.set(Math.cos(a) * f.r, f.y + Math.sin(t + i) * 0.35, Math.sin(a) * f.r * 0.75 - 0.6)
        f.item.rotation.x += dt * (0.5 + (i % 3) * 0.2)
        f.item.rotation.z += dt * 0.4
      })
    },
  }
}

/* ------------------------------------------------ Ivo: the level is loading */

function arcade() {
  const kit = new Kit()
  const roll = dice(55)
  const teal = paint('#2fb5a8', { roughness: 0.5 })
  const deep = paint('#0f3b44', { roughness: 0.6 })
  const ink = paint('#0c1416')
  const bone = paint('#eaf3ea')
  const pink = paint('#ff4d8d')
  const gold = paint('#ffc629', { roughness: 0.3, metalness: 0.4 })
  const u = 1.12
  const steps = [[-5, 2], [-4, 2], [-4, 4], [-2, 4], [-2, 5], [2, 5], [2, 4], [4, 4], [4, 2], [5, 2], [5, -2], [4, -2], [4, -4], [2, -4], [2, -5], [-2, -5], [-2, -4], [-4, -4], [-4, -2], [-5, -2]]
  plate(kit, polygon(steps.map(([x, y]) => [x * u * 1.08, y * u * 1.08])), [['#17545c', 0.34, 1], ['#57e6d2', 0.12, 1.015], ['#0c1416', 0.2, 0.96], ['#ff4d8d', 0.1, 0.9]])
  const grid = light('#57e6d2', 0.5)
  for (let i = -4; i <= 4; i++) {
    kit.fix(box(0.025, 0.01, 8.4), grid, [i * u, 0.06, 0])
    kit.fix(box(8.4, 0.01, 0.025), grid, [0, 0.06, i * u])
  }

  // Terrain that never stops loading.
  const cells = []
  for (let x = -8; x <= 8; x++) for (let z = -9; z <= -5; z++) {
    if (Math.abs(x) + Math.abs(z) > 14) continue
    cells.push([x * 0.6, z * 0.6, roll(), Math.abs(x) / 8])
  }
  const land = new THREE.InstancedMesh(box(0.56, 1, 0.56), new THREE.MeshStandardMaterial({ roughness: 0.55 }), cells.length)
  const shades = ['#2fb5a8', '#57e6d2', '#147a7d', '#ff4d8d', '#eaf3ea'].map(c => new THREE.Color(c))
  cells.forEach(([, , r], i) => land.setColorAt(i, shades[r > 0.93 ? 3 : r > 0.86 ? 4 : r > 0.5 ? 1 : r > 0.25 ? 0 : 2]))
  land.castShadow = land.receiveShadow = true
  kit.group.add(land)

  // Cabinet with a game that plays itself.
  let game = { ball: [60, 60, 88, 63], a: 60, b: 60, score: [0, 0] }
  const screen = canvasTexture(160, 128, (c, w, h, dt = 0) => {
    const g = game
    g.ball[0] += g.ball[2] * dt
    g.ball[1] += g.ball[3] * dt
    if (g.ball[1] < 4 || g.ball[1] > h - 8) g.ball[3] *= -1
    g.ball[1] = Math.min(h - 8, Math.max(4, g.ball[1]))
    if (g.ball[0] < 14) g.ball[2] = Math.abs(g.ball[2])
    if (g.ball[0] > w - 18) g.ball[2] = -Math.abs(g.ball[2])
    g.a += (g.ball[1] - g.a) * Math.min(1, dt * 7)
    g.b += (g.ball[1] - g.b) * Math.min(1, dt * 5)
    c.fillStyle = '#04211f'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#57e6d2'
    for (let y = 4; y < h; y += 12) c.fillRect(w / 2 - 1, y, 2, 6)
    c.fillRect(8, g.a - 12, 5, 28)
    c.fillRect(w - 13, g.b - 12, 5, 28)
    c.fillStyle = ACID
    c.fillRect(g.ball[0], g.ball[1], 7, 7)
    c.font = '700 12px "Space Mono"'
    c.fillText('1UP', 22, 16)
    c.fillText('PLAY', w - 54, 16)
    c.fillStyle = 'rgba(0,0,0,.25)'
    for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1)
  })
  const cab = kit.holder([0, 0, -2.5])
  const side = polygon([[-1.1, 0], [1, 0], [1, 1.5], [1.45, 1.95], [0.75, 2.3], [0.5, 4], [0.95, 4.5], [0.8, 5.1], [-1.1, 5.1]])
  for (const x of [-1.62, 1.5]) kit.move(slab(side, 0.12, 0.02), pink, [x, 0, 0], [0, -Math.PI / 2, 0], 1, cab)
  kit.move(box(3, 5, 1.6), ink, [0, 2.5, -0.35], [0, 0, 0], 1, cab)
  kit.move(box(3, 0.16, 1.15), deep, [0, 1.92, 0.9], [-0.18, 0, 0], 1, cab)
  kit.move(new THREE.PlaneGeometry(2.7, 2.05), new THREE.MeshBasicMaterial({ map: screen, color: new THREE.Color(1.25, 1.25, 1.25) }), [0, 3.1, 0.6], [-0.14, 0, 0], 1, cab)
  const sign = canvasTexture(512, 128, (c, w, h) => {
    c.fillStyle = '#ffc629'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#0c1416'
    c.textAlign = 'center'
    c.font = '900 84px Archivo'
    c.fillText('CO-OP?', w / 2, 94)
  })
  kit.move(new THREE.PlaneGeometry(2.96, 0.64), new THREE.MeshBasicMaterial({ map: sign }), [0, 4.78, 0.72], [0.18, 0, 0], 1, cab)
  const stick = kit.holder([-0.8, 1.98, 1], cab)
  kit.move(tube(0.05, 0.05, 0.5, 10), bone, [0, 0.25, 0], [0, 0, 0], 1, stick)
  kit.move(ball(0.16, 20), gold, [0, 0.55, 0], [0, 0, 0], 1, stick)
  ;[ACID, '#ffc629', '#57e6d2'].forEach((color, i) => kit.move(tube(0.14, 0.14, 0.1, 24), glow(color, 1), [0.3 + i * 0.4, 2.08, 0.9], [-0.18, 0, 0], 1, cab))

  // Giant controller buttons.
  const pad = kit.holder([-4.1, 0.1, 0.5])
  pad.rotation.y = 0.25
  kit.move(box(2, 0.36, 0.68), ink, [0, 0.2, 0], [0, 0, 0], 1, pad)
  kit.move(box(0.68, 0.36, 2), ink, [0, 0.2, 0], [0, 0, 0], 1, pad)
  const buttons = [[0, -0.66, '#ffc629'], [0.66, 0, '#ff4d8d'], [0, 0.66, ACID], [-0.66, 0, '#57e6d2']].map(([x, z, color]) =>
    kit.move(tube(0.36, 0.4, 0.34, 36), paint(color, { roughness: 0.3 }), [4.2 + x, 0.25, 0.5 + z]))

  const voxels = (rows, colors, s, at) => {
    const g = kit.holder(at)
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch !== '.') kit.move(box(s * 0.96, s * 0.96, s * 1.6), colors[ch], [(x - row.length / 2 + 0.5) * s, (rows.length / 2 - y) * s, 0], [0, 0, 0], 1, g)
    }))
    return g
  }
  const hearts = [[-3.6, 3.7, -1.6, 0.2], [3.7, 4.3, -1.8, 0.16]].map(([x, y, z, s]) =>
    voxels(['.##.##.', '#o#####', '#######', '.#####.', '..###..', '...#...'], { '#': pink, o: bone }, s, [x, y, z]))
  const coins = Array.from({ length: 7 }, (_, i) => kit.move(tube(0.28, 0.28, 0.08, 8), gold, [lerp(-3, 3, i / 6), 5.9 - Math.abs(i - 3) * 0.22, -2.4], [Math.PI / 2, 0, 0]))
  const pieces = [['#ffc629', [[0, 0], [1, 0], [0, 1], [1, 1]]], ['#ff4d8d', [[0, 0], [0, 1], [0, 2], [1, 2]]], ['#57e6d2', [[0, 0], [1, 0], [2, 0], [3, 0]]], [ACID, [[0, 0], [1, 0], [1, 1], [2, 1]]], ['#eaf3ea', [[0, 0], [1, 0], [2, 0], [1, 1]]]].map(([color, blocks], i) => {
    const g = kit.holder([0, 0, 0])
    blocks.forEach(([x, y]) => kit.move(box(0.42, 0.42, 0.42), paint(color, { roughness: 0.4 }), [x * 0.44 - 0.5, y * 0.44 - 0.4, 0], [0, 0, 0], 1, g))
    return { g, x: [-5.3, 5.4, -4.6, 4.8, 5.9][i], z: [-1.8, -1.4, -3, -3.1, 0.2][i], phase: i / 5 }
  })

  kit.done()
  const at = new THREE.Object3D()
  let wait = 0
  return {
    group: kit.group,
    update(t, dt, awake) {
      cells.forEach(([x, z, r, edge], i) => {
        // Heights snap between levels instead of sliding, like a low frame rate.
        const tick = Math.floor(t * 2.4 + r * 3) / 2.4
        const h = 0.3 + Math.round((Math.sin(x * 0.9 + tick * 0.9) + Math.cos(z * 1.4 - tick * 0.7) + 2) * 2) * 0.22 * (0.7 + edge) + r * 0.3
        at.position.set(x, h / 2, z)
        at.scale.set(1, h, 1)
        at.rotation.set(0, 0, 0)
        at.updateMatrix()
        land.setMatrixAt(i, at.matrix)
      })
      land.instanceMatrix.needsUpdate = true
      stick.rotation.set(Math.sin(t * 3.1) * 0.35, 0, Math.sin(t * 2.3) * 0.4)
      buttons.forEach((b, i) => { b.position.y = 0.25 - (Math.floor(t * 3) % 4 === i ? 0.12 : 0) })
      hearts.forEach((h, i) => {
        h.rotation.y = t * (i ? -0.9 : 0.9)
        h.scale.setScalar(1 + Math.max(0, Math.sin(t * 5 + i)) ** 4 * 0.14)
      })
      coins.forEach((c, i) => { c.rotation.z = t * 2.6 + i * 0.4; c.position.y += Math.sin(t * 2 + i) * 0.0012 })
      pieces.forEach(({ g, x, z, phase }) => {
        const k = (t * 0.11 + phase) % 1
        g.position.set(x, lerp(6.6, 0.4, k), z)
        g.rotation.z = Math.floor(k * 7) * (Math.PI / 2)
        g.scale.setScalar(Math.min(1, k * 9, (1 - k) * 9))
      })
      wait += dt
      if (awake && wait > 0.033) {
        screen.redraw(wait)
        wait = 0
      }
    },
  }
}

export const THEMES = {
  vlad: {
    build: sharp, ink: '#ffd83a', accent: '#ff5a2c', second: '#ff2f7d', sky: ['#3a1173', '#ff3f5e', '#ffb054'], sun: '#ffe1b0', sunAt: [-5, 8, 5],
    key: 45, lens: { cut: 1, corner: 46, rim: 26, w: 1.16, h: 0.98, wobble: 0.4 }, size: 1.16, height: 2.2, note: 'no soft edges',
    map: [-20.5, -6.4], tall: [-5.4, -12.5],
  },
  teo: {
    build: soft, ink: '#fffbe9', accent: '#b8d8a8', second: '#fff0b8', sky: ['#8fb295', '#c9dcbf', '#fbf3dc'], sun: '#fff6e0', sunAt: [4, 9, 6],
    key: 10, lens: { cut: 0, corner: 400, rim: 36, w: 1.14, h: 1.06, wobble: 4 }, size: 0.98, height: 2.1, note: 'breathe out',
    map: [0.4, -9.6], tall: [6.4, -7.6],
  },
  toni: {
    build: kitchen, ink: '#17131f', accent: '#b9a8ff', second: '#ff4a2e', sky: ['#4a2fb0', '#9a83ff', '#ffc3a1'], sun: '#fff1e0', sunAt: [-4, 9, 6],
    key: 22, lens: { cut: 0, corner: 92, rim: 28, w: 1.1, h: 1, wobble: 1.4 }, size: 0.96, height: 2.2, note: 'eat first',
    map: [20.5, -8], tall: [-5.6, 1.6],
  },
  mara: {
    build: vinyl, ink: '#0a0706', accent: '#ff7a1a', second: '#ffd9b8', sky: ['#0b0706', '#5a1d08', '#ff7a1a'], sun: '#ffd9b8', sunAt: [-5, 9, 7],
    key: 130, lens: { cut: 0, corner: 400, rim: 28, w: 1.16, h: 1.04, wobble: 1.6 }, size: 1.02, height: 2.4, note: 'side A',
    map: [-9.6, 8.8], tall: [6, 7.6],
  },
  ivo: {
    build: arcade, ink: '#eaf3ea', accent: '#57e6d2', second: '#ff4d8d', sky: ['#021417', '#0d5f66', '#57e6d2'], sun: '#e6fffa', sunAt: [5, 9, 6],
    key: 60, lens: { cut: 0, corner: 14, rim: 18, w: 1.08, h: 1.02, wobble: 0.2 }, size: 0.98, height: 2.4, note: 'press start',
    map: [11.8, 9.2], tall: [-5.2, 15.6],
  },
}
