import * as THREE from './vendor/three.js'
import { TAU, canvasTexture, dice, lerp, light } from './kit.js'
import { art, beam, circle, cut, diorama, display, duo, gear, lettering, model, print, set, stack } from './craft.js'

/**
 * One world per creator, about what that person does all day. Each plate is about 6 units
 * in radius. Models stay at the back (negative z), so the audience has the front to itself.
 */

const flat = -Math.PI / 2
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i))
const floor = (draw, size = 1024) => canvasTexture(size, size, draw)
/** A printed ground seen from above: the top of the picture is the back of the island. */
const ground = (draw, size) => ({ ground: print(floor(draw, size), 13) })
const card = (a, b, c, deep) => [[a, 0.18, 1], ['#f4ecdc', 0.1, 1.045], [b, 0.14, 1], ['#f4ecdc', 0.1, 1.03], [c, 0.14, 0.98], [deep, 0.24, 0.93]]
const fill = (c, w, color) => {
  c.fillStyle = color
  c.fillRect(0, 0, w, w)
}
const dots = (c, w, color, step, radius) => {
  c.fillStyle = color
  for (let y = 0; y * step < w + step; y++) for (let x = 0; x * step < w + step; x++) {
    const r = radius(x * step / w, y * step / w)
    if (r < 0.6) continue
    c.beginPath()
    c.arc(x * step + (y % 2) * step * 0.5, y * step, r, 0, TAU)
    c.fill()
  }
}
const path = (c, points) => {
  c.beginPath()
  points.forEach(([x, y]) => c.lineTo(x, y))
}

/* ---------------------------------------------------------------- festivals and film */

/** Vlad: a main stage made of shards and light points. Nothing here is round. */
function shore() {
  const G = '#7dff1f'
  const P = '#8a2bff'
  const points = [[-7, -0.8], [-5.2, 1], [-6.6, 4.5], [-3.3, 3.9], [-1.6, 6], [0.5, 4.4], [4, 5.7], [4.7, 3.2], [7.2, 2.4], [5.5, -0.6], [6.5, -4.3], [3.2, -3.9], [0.8, -6.3], [-1.3, -4.4], [-5, -5.7], [-4.7, -2.7]]
  const palm = (h, tilt) => {
    const top = [tilt, h]
    const leaf = (a, l, color, z) => ['poly', [[[0, 0], [l * 0.35, 0.34], [l, -0.5], [l * 0.45, -0.02]], 0.07], color, [...top, z], [0, 0, a]]
    const back = (a, l, color, z) => ['poly', [[[0, 0], [-l * 0.35, 0.34], [-l, -0.5], [-l * 0.45, -0.02]], 0.07], color, [...top, z], [0, 0, a]]
    return model([
      ['poly', [[[-0.24, 0], [0.24, 0], [tilt * 0.4 + 0.2, h * 0.35], [tilt * 0.4 + 0.02, h * 0.36], [tilt + 0.1, h], [tilt - 0.08, h], [tilt * 0.4 - 0.2, h * 0.35]], 0.16], '#2a0b66'],
      leaf(0.95, 1.5, P, -0.1), back(-0.95, 1.5, P, -0.1), leaf(0.35, 2, G, 0), back(-0.35, 2, G, 0), leaf(-0.25, 1.9, '#4fd60a', 0.1), back(0.25, 1.9, '#4fd60a', 0.1), ['poly', [[[-0.2, 0], [0, 1.3], [0.2, 0]], 0.07], G, [...top, 0.04]],
    ])
  }
  const shard = (points2, color, z) => ['poly', [points2, 0.18], color, [0, 0, z]]
  const wall = display(5.2, 2.5, { mode: 0, inks: ['#16043a', '#7a1dff', '#c01cff', '#9dff2e'], dots: 11, text: lettering('SEE YOU AT THE BEACH × LOUDER × ', 1600) })
  const side = s => {
    const m = display(1.1, 1.9, { mode: 0, inks: ['#0a2a04', '#3cc400', '#8dff2e', '#ffffff'], dots: 11 })
    m.position.set(s * 3.5, 1.75, 0.2)
    m.rotation.y = -s * 0.35
    return m
  }
  const lasers = range(6, i => [beam(0.16, 4.2, i % 2 ? '#a54bff' : G, 0.9), (i - 2.5) * 0.95, 1.3, -0.5])
  const stage = set(
    model([
      ['box', [8.6, 0.5, 1.7], '#1a0745', [0, 0.25, 0.1]], ['box', [8.6, 0.07, 1.74], '*' + G, [0, 0.46, 0.1]],
      ['box', [5.6, 2.9, 0.2], '#12042f', [0, 1.95, -0.06]],
      ...[-1, 1].flatMap(s => [
        ['box', [1.3, 2.1, 0.14], '#12042f', [s * 3.5, 1.75, 0.1], [0, -s * 0.35, 0]],
        shard([[s * 2.7, 3.3], [s * 4.4, 2.6], [s * 5, 4.6], [s * 3.9, 3.8], [s * 3.6, 5.5]], P, -0.3),
        shard([[s * 1.2, 3.3], [s * 3.1, 3.3], [s * 2.7, 4.9], [s * 2.1, 3.9]], G, -0.16),
        shard([[s * 4.5, 0.4], [s * 5.7, 0.2], [s * 4.8, 3.3], [s * 4.5, 1.8]], '#4d10c4', -0.2),
      ]),
      shard([[-1.5, 3.3], [1.5, 3.3], [0.9, 4.2], [0, 6], [-0.9, 4.2]], P, -0.24), ['poly', [[[-0.8, 3.5], [0.8, 3.5], [0, 5.2]], 0.1], '*' + G, [0, 0, -0.08]],
      ['poly', [[[-0.48, 3.6], [0.48, 3.6], [0, 4.6]], 0.12], '#12042f', [0, 0, -0.02]],
    ]),
    [wall, 0, 1.95, 0.06], side(-1), side(1), ...lasers)
  // The front row, drawn at the size of a game sprite.
  const rave = canvasTexture(210, 36, (c, w, h) => {
    const roll = dice(17)
    for (let i = 0; i < 25; i++) {
      const x = 4 + i * 8.2
      const y = Math.round(roll(12, 19))
      const lift = Math.round(roll(6, 13))
      c.fillStyle = ['#b277ff', G, '#f4ecff'][i % 3]
      c.fillRect(Math.round(x), y, 5, 5)
      c.fillRect(Math.round(x) - 1, y + 6, 7, h)
      c.fillRect(Math.round(x) - 3, y - lift + 8, 2, lift)
      if (i % 2) c.fillRect(Math.round(x) + 6, y - lift + 6, 2, lift + 2)
      c.fillStyle = '#12042f'
      c.fillRect(Math.round(x) + 1, y + 1, 4, 2)
    }
  })
  rave.magFilter = THREE.NearestFilter
  const crystal = model([['ball', [0.62, 5], G]])
  const spark = model([['ball', [0.4, 5], '#b277ff']])
  return diorama([
    [duo('wave', ['#12042f', '#5a17d6', '#7dff1f'], 6), -4.6, 0, -3.8, 1.7, { slide: 0.3, sway: 0, curl: 0 }],
    [duo('wave', ['#12042f', '#5a17d6', '#7dff1f'], 6), 4.7, 0, -3.9, 1.5, { slide: -0.3, sway: 0, curl: 0 }],
    [stage, 0, 0, -3, 1],
    [palm(3.6, -0.5), -4.9, 0, -1.7, 1, { sway: 0.04 }],
    [palm(2.9, 0.4), 5, 0, -1.6, 1, { sway: 0.05 }],
    [rave, 0, 0, -1.5, 1.05, { slide: 0.1, sway: 0, curl: 0 }],
    [crystal, -3.4, 4.1, -2.4, 0.8, { drift: 0.2 }],
    [spark, 3.5, 4.4, -2.6, 0.9, { drift: 0.25 }],
  ], group => stack(group, points, [['#4d10c4', 0.18, 1], [G, 0.1, 1.05], ['#12042f', 0.16, 1], [P, 0.12, 1.03], ['#0a0220', 0.3, 0.93]], ground((c, w) => {
    const n = 64
    const u = w / n
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
    const tones = ['#2a0b66', '#4413a8', '#6420e0', '#7dff1f']
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = lerp(0.1, 2.1, y / n) + 1.5 * Math.max(0, (y + Math.sin(x * 0.3) * 2.5) / n - 0.78) * 4 + Math.sin(x * 0.4 + y * 0.2) * 0.2
      c.fillStyle = tones[Math.min(3, Math.floor(v + (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16))]
      c.fillRect(x * u, y * u, u, u)
    }
    c.strokeStyle = 'rgba(157,255,46,.34)'
    c.lineWidth = 2
    for (let i = 0; i <= 16; i++) {
      path(c, [[i * 64, 0], [i * 64, w]])
      c.stroke()
      path(c, [[0, i * 64], [w, i * 64]])
      c.stroke()
    }
  })), t => {
    lasers.forEach(([m], i) => { m.rotation.z = (i - 2.5) * -0.14 + Math.sin(t * 0.9 + i * 1.3) * 0.22 })
    crystal.rotation.set(t * 0.5, t * 0.9, 0)
    spark.rotation.set(-t * 0.7, t * 0.6, 0)
  })
}

/** Alma: a film set that is also a cinema. */
function cinema() {
  const red = '#c4142f'
  const points = []
  const notch = (x, dir) => { for (let i = 0; i < 6; i++) { const y = dir * (-4.7 + i * 1.75); points.push([x, y], [x, y + dir * 0.55], [x * 0.93, y + dir * 0.55], [x * 0.93, y + dir * 1.2], [x, y + dir * 1.2]) } }
  notch(6.2, 1)
  notch(-6.2, -1)
  const digits = canvasTexture(768, 256, (c, w, h) => {
    c.fillStyle = '#000'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#fff'
    c.font = '900 250px Archivo'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    ;['3', '2', '1'].forEach((d, i) => c.fillText(d, 128 + i * 256, h / 2 + 14))
  })
  const fold = s => range(6, i => ['tube', [0.27, 0.32, 4.5, 7], i % 2 ? red : '#8c0c22', [s * (2.65 + i * 0.36), 2.35, 0.25 + (i % 2) * 0.12]])
  const house = set(
    model([
      ['box', [8.2, 0.4, 1.2], '#2a0f12', [0, 0.2, 0]], ['box', [5.6, 3.6, 0.2], '#140709', [0, 2.35, -0.1]],
      ...fold(-1), ...fold(1), ['box', [9, 0.5, 0.9], '#f0b429', [0, 4.75, 0.2]], ['box', [9, 0.12, 0.94], '#8c0c22', [0, 4.55, 0.2]],
      ...range(9, i => ['poly', [[[-0.5, 0], [0.5, 0], [0.36, -0.5], [0, -0.72], [-0.36, -0.5]], 0.14], i % 2 ? red : '#a3102a', [(i - 4) * 0.98, 4.6, 0.6]]),
      ...range(12, i => ['ball', [0.09, 8], '*#ffe9a8', [(i - 5.5) * 0.74, 4.76, 0.68]]),
    ]),
    [display(5.2, 3.2, { mode: 1, inks: ['#3a3128', '#1c1712', '#fff3d4', '#ffffff'], dots: 26, text: digits }), 0, 2.4, 0.02])
  const arm = model([['box', [2.5, 0.34, 0.16], '#161214', [1.25, 0.17, 0]], ...range(4, i => ['poly', [[[0, 0], [0.3, 0], [0.52, 0.34], [0.22, 0.34]], 0.18], '#f8f0de', [0.08 + i * 0.62, 0, 0]])])
  const clapper = set(model([
    ['box', [2.5, 1.6, 0.14], '#161214', [1.25, 0.8, 0]], ...range(4, i => ['poly', [[[0.22, 0], [0.52, 0], [0.3, 0.28], [0, 0.28]], 0.17], '#f8f0de', [0.06 + i * 0.62, 1.32, 0]]),
    ['box', [2.2, 0.05, 0.16], '#f8f0de', [1.25, 0.84, 0]], ['box', [0.05, 0.6, 0.16], '#f8f0de', [0.85, 0.5, 0]], ['box', [0.05, 0.6, 0.16], '#f8f0de', [1.7, 0.5, 0]], ['box', [0.5, 0.12, 0.16], '#f0b429', [0.5, 1.08, 0]],
  ]), [arm, 0, 1.62, 0])
  const reel = () => model([['ring', [0.68, 0.09, 20], '#f0b429'], ['tube', [0.2, 0.2, 0.16, 12], '#f0b429', [0, 0, 0], [Math.PI / 2, 0, 0]], ...range(5, i => ['box', [0.12, 1.3, 0.07], '#d1930f', [0, 0, 0], [0, 0, i * 0.63]]), ['ring', [0.46, 0.14, 20], '#161214']])
  const [front, rear] = [reel(), reel()]
  const projector = set(model([
    ['box', [1.3, 1, 0.9], '#2c4a52', [0, 1.75, 0]], ['tube', [0.22, 0.3, 0.5, 14], '#161214', [0.85, 1.75, 0], [0, 0, flat]], ['tube', [0.2, 0.2, 0.08, 14], '*#fff3c4', [1.12, 1.75, 0], [0, 0, flat]],
    ...[[-0.5, 0.3], [0.5, 0.3], [0, -0.5]].map(([x, z]) => ['pipe', [[[x * 0.3, 1.3, z * 0.3], [x * 0.8, 0.6, z * 0.9], [x * 1.1, 0, z * 1.3]], 0.06, 8, 5], '#161214']),
  ]), [front, -0.35, 2.75, 0.1], [rear, 0.75, 3, 0.1])
  const corn = dice(6)
  const popcorn = model([
    ...range(12, i => { const a = (i / 12) * TAU; return ['poly', [[[-0.19, 0], [0.19, 0], [0.27, 1.5], [-0.27, 1.5]], 0.04], i % 2 ? red : '#fbf3e2', [Math.sin(a) * 0.74, 0, Math.cos(a) * 0.74], [0.13, a, 0, 'YXZ']] }),
    ...range(30, () => ['ball', [corn(0.14, 0.24), 5], corn() > 0.4 ? '#fff0c0' : '#f7cf6a', [corn(-0.8, 0.8), corn(1.45, 1.95), corn(-0.7, 0.7)], [corn(3), corn(3), 0]]),
  ])
  return diorama([
    [house, 0, 0, -3.6, 1],
    [projector, -4.5, 0, -1.5, 0.95, { turn: -0.5 }],
    [clapper, 2.6, 0, -1.5, 1, { turn: -0.25 }],
    [popcorn, -2.4, 0, -1.4, 0.85],
  ], group => stack(group, points, card('#3a1216', red, '#161214', '#0d0506'), ground((c, w) => {
    fill(c, w, '#5c1420')
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
      const [a, b] = [x * 90 + (y % 2) * 45, y * 88]
      c.fillStyle = (x + y) % 3 ? '#7a1a2a' : '#a67424'
      path(c, range(8, i => { const r = i % 2 ? 9 : 26; return [a + Math.cos(i * TAU / 8) * r, b + Math.sin(i * TAU / 8) * r] }))
      c.fill()
    }
    c.fillStyle = '#161214'
    c.fillRect(0, 0, 100, w)
    c.fillRect(w - 100, 0, 100, w)
    c.fillStyle = red
    c.fillRect(w / 2 - 150, 0, 300, w)
    c.fillStyle = '#f0b429'
    for (const x of [-150, 138]) c.fillRect(w / 2 + x, 0, 12, w)
  })), (t, beat) => {
    front.rotation.z = rear.rotation.z = -t * 1.3
    const s = (t * 0.45) % 1
    arm.rotation.z = s > 0.9 ? lerp(0, 0.5, (s - 0.9) * 10) : s < 0.06 ? lerp(0.5, 0, s / 0.06) : s < 0.5 ? 0 : 0.5
  })
}

/** Costin: rows of adverts, and one inflatable man who believes in all of them. */
function billboards() {
  const O = '#ff5c1a'
  const B = '#1b4dff'
  const points = [[-6.3, -4.2], [-6, -0.4], [-6.4, 4.6], [-2, 4.3], [-1.7, 5.2], [6.1, 4.7], [6.4, 0.6], [5.9, -4.6], [1.4, -4.3], [1.1, -5.2]]
  const advert = (paintIt) => canvasTexture(960, 480, paintIt)
  const adverts = [
    advert((c, w, h) => {
      c.fillStyle = O
      c.fillRect(0, 0, w, h)
      dots(c, w, '#ffd23a', 30, (x, y) => 18 * (y * 1.7))
      c.fillStyle = '#f8f1e2'
      c.font = '900 190px Archivo'
      c.textAlign = 'center'
      c.fillText('YOUR', w / 2, 205)
      c.fillText('LOGO', w / 2, 395)
    }),
    advert((c, w, h) => {
      c.fillStyle = B
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#f8f1e2'
      c.beginPath()
      c.arc(w * 0.24, h / 2, 150, 0, TAU)
      c.fill()
      c.fillStyle = O
      path(c, [[w * 0.19, h * 0.3], [w * 0.34, h / 2], [w * 0.19, h * 0.7]])
      c.fill()
      c.fillStyle = '#f8f1e2'
      c.font = '900 118px Archivo'
      c.fillText('HERE', w * 0.5, h * 0.46)
      c.fillText('FOR 5', w * 0.5, h * 0.7)
      c.fillText('DAYS', w * 0.5, h * 0.94)
    }),
  ]
  // Each slat carries a strip of both adverts and turns over.
  const slats = range(8, i => {
    const g = new THREE.Group()
    adverts.forEach((map, side) => {
      const p = new THREE.PlaneGeometry(0.66, 2.64)
      for (let k = 0; k < 4; k++) p.attributes.uv.setX(k, (i + p.attributes.uv.getX(k)) / 8)
      const m = new THREE.Mesh(p, new THREE.MeshStandardMaterial({ map, roughness: 0.9, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.4, envMapIntensity: 0 }))
      m.position.z = side ? -0.03 : 0.03
      m.rotation.y = side ? Math.PI : 0
      g.add(m)
    })
    return [g, (i - 3.5) * 0.66, 3.35, 0.2]
  })
  const board = set(model([
    ['box', [5.7, 0.2, 0.5], '#23262d', [0, 1.9, 0.1]], ['box', [5.7, 0.2, 0.5], '#23262d', [0, 4.8, 0.1]], ['box', [0.2, 3.1, 0.5], '#23262d', [-2.76, 3.35, 0.1]], ['box', [0.2, 3.1, 0.5], '#23262d', [2.76, 3.35, 0.1]],
    ...[-1.9, 1.9].map(x => ['box', [0.26, 1.9, 0.26], '#23262d', [x, 0.95, -0.1]]), ['box', [4, 0.12, 0.12], '#23262d', [0, 1, -0.1], [0, 0, 0.4]],
    ...[-1.9, 0, 1.9].flatMap(x => [['box', [0.07, 0.07, 0.9], '#23262d', [x, 5, 0.5]], ['tube', [0.12, 0.24, 0.3, 10], '#23262d', [x, 4.98, 0.95], [0.5, 0, 0]], ['ball', [0.12, 8], '*#fff1c0', [x, 4.86, 1]]]),
  ]), ...slats)
  // The inflatable man is a chain of joints. Every joint bends a little later than the one below.
  const joints = []
  let grip = null
  const dancer = new THREE.Group()
  range(9, i => {
    const r = 0.36 - i * 0.012
    const parts = [['tube', [r, r + 0.012, 0.5, 12], i % 2 ? B : '#2f62ff', [0, 0.25, 0]]]
    if (i === 8) parts.push(['ball', [0.1, 8], '#f8f1e2', [-0.12, 0.3, 0.3]], ['ball', [0.1, 8], '#f8f1e2', [0.12, 0.3, 0.3]], ['ring', [0.12, 0.03, 10, Math.PI], '#161214', [0, 0.14, 0.32], [0, 0, Math.PI]], ...range(5, k => ['poly', [[[-0.05, 0], [0.05, 0], [0, 0.7]], 0.02], O, [(k - 2) * 0.12, 0.5, 0], [0, 0, (2 - k) * 0.3]]))
    const joint = model(parts)
    joint.position.y = i ? 0.5 : 0.2
    ;(grip ?? dancer).add(joint)
    joints.push((grip = joint))
  })
  const arms = [-1, 1].map(s => {
    const a = model([['tube', [0.13, 0.17, 1.5, 8], '#2f62ff', [0, 0.75, 0]], ...range(3, k => ['poly', [[[-0.05, 0], [0.05, 0], [0, 0.45]], 0.02], O, [0, 1.45, 0], [0, 0, (k - 1) * 0.5]])])
    a.position.set(s * 0.25, 0.3, 0)
    joints[5].add(a)
    return [a, s]
  })
  dancer.add(model([['box', [1.1, 0.4, 0.9], '#23262d', [0, 0.1, 0]], ['tube', [0.4, 0.46, 0.2, 12], O, [0, 0.36, 0]]]))
  const roll = dice(21)
  const pile = model(range(18, n => {
    const i = n % 9
    const at = [roll(-0.1, 0.1), 0.09 + i * 0.175, 0]
    return n > 8 ? ['box', [1.2 - (i % 3) * 0.3, 0.06, 0.02], '#3a2a26', [-0.15 * (i % 3), at[1], 0.68]] : ['box', [1.7, 0.17, 1.2], i % 3 ? '#f0e8d6' : i % 2 ? '#e7b79a' : '#ddd3bd', at, [0, roll(-0.1, 0.1), 0]]
  }))
  const pass = cut(360, 560, (c, w) => {
    c.strokeStyle = O
    c.lineWidth = 26
    path(c, [[110, 20], [w / 2, 170], [w - 110, 20]])
    c.stroke()
    c.fillStyle = '#f8f1e2'
    c.fillRect(50, 150, 260, 380)
    c.fillStyle = B
    c.fillRect(50, 150, 260, 120)
    c.fillStyle = '#23262d'
    c.font = '900 64px Archivo'
    c.textAlign = 'center'
    c.fillText('ALL', w / 2, 350)
    c.fillText('AREAS', w / 2, 416, 230)
    for (let i = 0; i < 16; i++) c.fillRect(74 + i * 13.5, 450, 3 + (i * 7) % 8, 54)
  }, { rim: 12 })
  return diorama([
    [board, -0.7, 0, -3.4, 1.06],
    [dancer, 4.5, 0, -2, 1.02],
    [duo('temple', ['#23262d', '#b8a890', '#f5ecd8']), -5, 0, -2.3, 3.1, { turn: 0.22 }],
    [pile, -3.4, 0, -1.3, 1, { turn: 0.2 }],
    [pass, 2, 0, -1.3, 2.1, { sway: 0.05, pace: 1.6 }],
  ], group => stack(group, points, card('#e8a98a', O, B, '#16181d'), ground((c, w) => {
    fill(c, w, '#d9977a')
    const r = dice(4)
    c.fillStyle = '#3a2a26'
    c.font = '900 92px Archivo'
    c.fillText('FIVE DAYS,', 70, 150)
    c.fillText('MANY PARTNERS', 70, 236)
    for (let col = 0; col < 5; col++) for (let y = 300; y < w; y += 15) {
      if (col % 2 === 1 && y > 420 && y < 700) continue
      c.fillStyle = 'rgba(58,42,38,.42)'
      c.fillRect(60 + col * 184, y, (y * 7 + col) % 11 === 0 ? r(50, 110) : 160, 5)
    }
    c.save()
    for (const x of [244, 612]) {
      c.fillStyle = '#f0c9ae'
      c.fillRect(x, 428, 160, 262)
      c.save()
      c.beginPath()
      c.rect(x, 428, 160, 262)
      c.clip()
      dots(c, w, '#3a2a26', 12, (u, v) => 7 * Math.abs(Math.sin(u * 9 + v * 7)))
      c.restore()
    }
    c.restore()
  })), (t, beat) => {
    slats.forEach(([g], i) => {
      const s = (t * 0.22 + 10 - i * 0.02) % 2
      g.rotation.y = Math.PI * (s < 1 ? Math.min(1, s * 5) : 1 + Math.min(1, (s - 1) * 5))
    })
    joints.forEach((j, i) => { if (i) j.rotation.z = Math.sin(t * 3.4 - i * 0.55) * (0.07 + i * 0.012) + Math.sin(t * 1.3) * 0.05 })
    arms.forEach(([a, s]) => { a.rotation.z = -s * (1.1 + Math.sin(t * 4.1 + s) * 0.7) })
  })
}

/** Mihnea: a help page you can walk on. */
function browser() {
  const B = '#1244e8'
  const C = '#ff5f4d'
  const points = [[-6, -5], [-6, 4.1], [-5.2, 4.1], [-5.2, 5.1], [-1.6, 5.1], [-1.6, 4.1], [6, 4.1], [6, -3.6], [4.8, -3.6], [4.8, -5]]
  const sheetOf = (w, h, body) => {
    const t = canvasTexture(640, Math.round(640 * h / w), (c, cw, ch) => {
      c.fillStyle = '#f7f9ff'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#0b1e66'
      c.fillRect(0, 0, cw, 58)
      ;[C, '#ffd23f', '#45e0a8'].forEach((k, i) => { c.fillStyle = k; c.fillRect(22 + i * 38, 18, 24, 24) })
      c.fillStyle = '#4d6bd9'
      c.fillRect(150, 16, cw - 180, 28)
      body(c, cw, ch)
    })
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }))
    return set(model([['box', [w + 0.12, h + 0.12, 0.16], '#0b1e66', [0, h / 2, -0.1]]]), [face, 0, h / 2, 0])
  }
  const roll = dice(44)
  // The code looks like a QR square but holds no address.
  const cells = range(13, y => range(13, x => ((x < 4 && y < 4) || (x > 8 && y < 4) || (x < 4 && y > 8) ? false : roll() > 0.52)))
  const code = model([
    ['box', [3, 3, 0.3], '#f7f9ff', [0, 1.5, 0]],
    ...cells.flatMap((row, y) => row.flatMap((on, x) => (on ? [['box', [0.205, 0.205, 0.16], '#0b1e66', [(x - 6) * 0.21, 1.5 + (6 - y) * 0.21, 0.18]]] : []))),
    ...[[-1, 1], [1, 1], [-1, -1]].flatMap(([x, y]) => [['box', [0.64, 0.64, 0.14], '#0b1e66', [x * 1.02, 1.5 + y * 1.02, 0.18]], ['box', [0.42, 0.42, 0.16], '#f7f9ff', [x * 1.02, 1.5 + y * 1.02, 0.2]], ['box', [0.22, 0.22, 0.2], C, [x * 1.02, 1.5 + y * 1.02, 0.22]]]),
  ])
  const cursor = model([['poly', [[[0, 0], [0, -1.5], [0.36, -1.18], [0.6, -1.72], [0.86, -1.6], [0.62, -1.08], [1.08, -1.06]], 0.22], C]])
  const arms = model(range(3, i => ['pipe', [[[0, 0, 0], [Math.cos(i * 2.094) * 0.5, Math.sin(i * 2.094) * 0.5, 0.06], [Math.cos(i * 2.094) * 1.15, Math.sin(i * 2.094) * 1.15, 0.1]], 0.075, 5, 6], '#e9eefc']))
  const gate = set(model([['box', [0.8, 1.9, 1], '#0b1e66', [0, 0.95, 0]], ['box', [0.6, 0.44, 0.06], '*#45e0a8', [0, 1.55, 0.52]], ['box', [0.9, 0.14, 1.1], C, [0, 1.95, 0]]]), [arms, 0.45, 1.1, 0.3])
  const main = sheetOf(4.6, 3.1, (c, w, h) => {
    c.fillStyle = B
    c.font = '900 72px Archivo'
    c.fillText('YOU’RE IN.', 34, 150, 350)
    c.fillStyle = '#b9c6f2'
    ;[180, 206, 232].forEach((y, i) => c.fillRect(34, y, [330, 300, 210][i], 12))
    c.fillStyle = C
    c.fillRect(34, 280, 250, 66)
    c.fillStyle = '#fff'
    c.font = '900 30px Archivo'
    c.fillText('GET THE PASS', 54, 324, 210)
    c.fillStyle = '#dfe6ff'
    c.fillRect(410, 90, 200, 300)
    c.fillStyle = B
    for (let i = 0; i < 18; i++) c.fillRect(430 + i * 9, 310, 2 + (i * 5) % 6, 56)
    c.beginPath()
    c.arc(510, 180, 54, 0, TAU)
    c.fill()
  })
  const small = sheetOf(2.7, 2, (c, w) => {
    ;['PAY', 'CHECK', 'ENTER'].forEach((word, i) => {
      c.fillStyle = i < 2 ? '#45e0a8' : '#dfe6ff'
      c.fillRect(34, 92 + i * 120, 76, 76)
      c.fillStyle = '#0b1e66'
      c.font = '900 60px Archivo'
      c.fillText(word, 140, 152 + i * 120)
    })
  })
  return diorama([
    [main, 0.2, 1.3, -3.7, 1.1, { drift: 0.06 }],
    [duo('wave', ['#0b1e66', '#3f74ff', '#f7f9ff'], 6), 4.4, 0, -3, 2.1, { slide: 0.3, sway: 0, curl: 0 }],
    [code, -4.4, 0, -2, 0.92, { turn: 0.3 }],
    [small, 4, 0.3, -1.8, 0.95, { turn: -0.2, drift: 0.08 }],
    [gate, -1.4, 0, -1.4, 0.9],
    [cursor, 1.9, 2.4, -1.2, 0.8],
  ], group => stack(group, points, card('#1a3fb8', C, '#0b1e66', '#050d33'), ground((c, w) => {
    fill(c, w, '#1a3fb8')
    c.strokeStyle = 'rgba(190,208,255,.28)'
    for (let i = 0; i <= 32; i++) {
      c.lineWidth = i % 4 ? 1.5 : 4
      path(c, [[i * 32, 0], [i * 32, w]])
      c.stroke()
      path(c, [[0, i * 32], [w, i * 32]])
      c.stroke()
    }
    c.lineWidth = 6
    c.strokeStyle = '#dfe6ff'
    c.setLineDash([22, 14])
    for (const p of [[[190, 330], [190, 700], [420, 700]], [[600, 700], [830, 700], [830, 420]]]) {
      path(c, p)
      c.stroke()
    }
    c.setLineDash([])
    c.strokeRect(420, 620, 180, 160)
    c.strokeRect(100, 170, 180, 160)
    c.strokeRect(740, 260, 180, 160)
  })), t => {
    arms.rotation.x = -t * 0.9
    const s = (t * 0.28) % 1
    const go = Math.sin(Math.min(1, s * 2) * Math.PI)
    cursor.position.set(-go * 1.5, -go * 1, s > 0.22 && s < 0.28 ? -0.25 : 0)
  })
}

/* ---------------------------------------------------------------- music */

/** Mara: the stage is the record. */
function record() {
  const face = floor((c, w) => {
    const m = w / 2
    fill(c, w, '#131110')
    for (let r = 175; r < 505; r += 3) {
      c.strokeStyle = `rgba(255,235,215,${0.05 + 0.13 * Math.abs(Math.sin(r * 0.11)) ** 3})`
      c.beginPath()
      c.arc(m, m, r, 0, TAU)
      c.stroke()
    }
    for (const a of [0.4, 3.5]) {
      const g = c.createConicGradient(a, m, m)
      g.addColorStop(0, 'rgba(255,225,200,0)')
      g.addColorStop(0.05, 'rgba(255,225,200,.2)')
      g.addColorStop(0.11, 'rgba(255,225,200,0)')
      fill(c, w, g)
    }
    c.fillStyle = '#ff6a1f'
    c.beginPath()
    c.arc(m, m, 165, 0, TAU)
    c.fill()
    c.fillStyle = '#131110'
    c.textAlign = 'center'
    c.font = '900 66px Archivo'
    c.fillText('TUESDAY', m, m - 56)
    c.font = '700 22px "Space Mono"'
    c.fillText('SIDE A', m, m + 78)
    c.beginPath()
    c.arc(m, m, 13, 0, TAU)
    c.fill()
  })
  let disc
  const hubs = [-0.62, 0.62].map(x => [model([['tube', [0.3, 0.3, 0.2, 6], '#f4ecdc', [0, 0, 0], [Math.PI / 2, 0, 0]], ['box', [0.5, 0.1, 0.24], '#131110']]), x, 1.02, 0.14])
  const tape = set(model([
    ['slab', [3, 1.9, 0.16, 0.3], '#ff6a1f', [0, 0.95, 0]], ['box', [2.5, 0.94, 0.06], '#f4ecdc', [0, 1.12, 0.16]], ['slab', [1.9, 0.62, 0.3, 0.06], '#131110', [0, 1.02, 0.2]],
    ['poly', [[[-1, 0], [1, 0], [0.8, 0.36], [-0.8, 0.36]], 0.1], '#c94a0c', [0, 0.04, 0.16]],
  ]), ...hubs)
  const mic = model([
    ['tube', [0.7, 0.8, 0.12, 20], '#131110', [0, 0.06, 0]], ['tube', [0.06, 0.06, 2.9, 8], '#8d867a', [0, 1.5, 0]], ['tube', [0.1, 0.1, 0.4, 8], '#131110', [0, 2.9, 0]],
    ['slab', [0.86, 1.3, 0.42, 0.6], '#d8cfbd', [0, 3.7, 0]], ...range(5, i => ['box', [0.94, 0.07, 0.68], '#4a443c', [0, 3.32 + i * 0.19, 0]]), ['box', [0.1, 1.34, 0.7], '#ff6a1f', [0, 3.7, 0]],
  ])
  return diorama([
    [art.player, -1.5, 0, -3, 5.6, { sway: 0.035, pace: 2.4 }],
    [art.oud, 2.2, 0, -2.5, 4.7, { sway: 0.05, pace: 2.4, lean: 0.06 }],
    [mic, 4.5, 0, -1.5, 1, { turn: -0.35 }],
    [tape, -4.4, 0, -1.5, 0.82, { turn: 0.3 }],
  ], group => {
    stack(group, circle(6, 120), [['#e9e2d0', 0.12, 1], ['#ff6a1f', 0.12, 1.05], ['#e9e2d0', 0.1, 1.02], ['#120d0b', 0.3, 0.95]], { tear: 0.1 })
    disc = new THREE.Mesh(new THREE.CircleGeometry(5.75, 96), new THREE.MeshStandardMaterial({ map: face, roughness: 0.42, metalness: 0.1 }))
    disc.rotation.x = flat
    disc.position.y = 0.02
    disc.receiveShadow = true
    group.add(disc)
  }, t => {
    disc.rotation.z = -t * 0.35
    hubs.forEach(([m]) => { m.rotation.z = -t * 1.6 })
  })
}

/** Sandu: a beat machine with its own toy DJ. */
function machine() {
  const C = '#2647ff'
  const O = '#ff7a1a'
  const N = '#0d1233'
  const points = [[-6, -5], [-6.2, 4], [-5, 5], [5, 5], [6.2, 4], [6, -5], [4.6, -5], [4.2, -4.3], [-4.2, -4.3], [-4.6, -5]]
  let pads
  const shades = ['#2a3470', C, O, '#f6efdf'].map(c => new THREE.Color(c))
  const cones = []
  const speaker = () => {
    const g = model([['box', [2, 2, 1.5], N, [0, 1, 0]], ['box', [1.7, 1.5, 1.3], C, [0, 2.78, 0]], ['box', [1.84, 1.84, 0.06], '#1b2460', [0, 1, 0.76]], ['ring', [0.72, 0.08, 24], O, [0, 1, 0.8]], ['ring', [0.5, 0.06, 24], '#f6efdf', [0, 2.78, 0.68]]])
    for (const [y, r, z] of [[1, 0.64, 0.8], [2.78, 0.44, 0.68]]) {
      const cone = model([['tube', [r, r * 0.45, 0.16, 20], '#232c63', [0, 0, 0], [Math.PI / 2, 0, 0]], ['ball', [r * 0.4, 10], O, [0, 0, -0.04]]])
      cone.position.set(0, y, z)
      cones.push(cone)
      g.add(cone)
    }
    return g
  }
  const head = model([
    ['slab', [1.7, 1.3, 0.24, 1.1], '#f6efdf', [0, 0.65, 0]], ['slab', [1.36, 0.62, 0.18, 0.1], N, [0, 0.72, 0.56]], ['ball', [0.16, 10], '*' + O, [-0.34, 0.74, 0.62]], ['ball', [0.16, 10], '*' + O, [0.34, 0.74, 0.62]],
    ['box', [0.6, 0.08, 0.06], C, [0, 0.24, 0.58]], ['tube', [0.04, 0.04, 0.5, 6], N, [0, 1.5, 0]], ['ball', [0.13, 8], '*' + O, [0, 1.8, 0]],
    ['ring', [0.98, 0.1, 20, Math.PI], C, [0, 0.6, 0]], ['tube', [0.42, 0.42, 0.3, 14], C, [-0.98, 0.62, 0], [0, 0, flat]], ['tube', [0.42, 0.42, 0.3, 14], C, [0.98, 0.62, 0], [0, 0, flat]],
  ])
  const hands = [-1, 1].map(s => [model([['tube', [0.12, 0.12, 1.1, 8], '#c9c2b0', [0, -0.5, 0.1], [-0.25, 0, 0]], ['ball', [0.22, 8], O, [0, -1.02, 0.24]]]), s * 0.95, 1.9, 0.1])
  const robot = set(model([['slab', [1.6, 1.4, 0.2, 0.9], C, [0, 1.35, 0]], ['tube', [0.26, 0.26, 0.2, 10], '#c9c2b0', [0, 2.12, 0]], ['box', [0.9, 0.5, 0.06], N, [0, 1.5, 0.47]], ...range(4, i => ['box', [0.12, 0.12 + i * 0.09, 0.08], '*#f6efdf', [-0.28 + i * 0.19, 1.36 + i * 0.045, 0.5]])]), [head, 0, 2.2, 0], ...hands)
  const keys = range(15, i => [model([['box', [0.37, 0.12, 1], '#f6efdf', [0, 0, 0.5]]]), (i - 7) * 0.39, 1.02, -0.35])
  const synth = set(model([
    ['slab', [6.3, 1.5, 0.14, 0.34], O, [0, 0.8, 0], [flat, 0, 0]], ['box', [6.2, 0.5, 0.3], N, [0, 1.12, -0.6], [-0.4, 0, 0]],
    ...range(8, i => ['tube', [0.1, 0.1, 0.16, 8], i % 3 ? '#f6efdf' : '*' + O, [(i - 3.5) * 0.7, 1.28, -0.5], [1.1, 0, 0]]),
    ...range(14, i => i % 7 === 2 || i % 7 === 6 ? null : ['box', [0.22, 0.16, 0.56], N, [(i - 6.5) * 0.39, 1.14, -0.06]]).filter(Boolean),
    ...[-2.6, 2.6].map(x => ['box', [0.2, 0.8, 1], N, [x, 0.4, 0]]),
  ]), ...keys)
  return diorama([
    [speaker(), -4.5, 0, -2.6, 1.12, { turn: 0.28 }],
    [speaker(), 4.5, 0, -2.6, 1.12, { turn: -0.28 }],
    [robot, 0, 0.35, -3, 1.16],
    [synth, 0, 0, -1.6, 0.9],
  ], group => {
    stack(group, points, card('#1a2258', O, C, '#05071c'), ground((c, w) => {
      fill(c, w, '#1a2258')
      c.fillStyle = '#121842'
      for (let i = 0; i < 90; i++) c.fillRect((i % 10) * 104 + 14, Math.floor(i / 10) * 115 + 14, 78, 88)
      c.fillStyle = '#f6efdf'
      c.font = '700 26px "Space Mono"'
      c.fillText('KICK   SNARE   HAT   CLAP', 120, w * 0.46)
    }))
    pads = new THREE.InstancedMesh(new THREE.BoxGeometry(0.98, 0.05, 0.78), new THREE.MeshStandardMaterial({ roughness: 0.8, envMapIntensity: 0.1, emissive: '#10163c' }), 32)
    const at = new THREE.Object3D()
    for (let i = 0; i < 32; i++) {
      at.position.set(((i % 8) - 3.5) * 1.2, 0.02, 0.6 + Math.floor(i / 8) * 1.05)
      at.updateMatrix()
      pads.setMatrixAt(i, at.matrix)
      pads.setColorAt(i, shades[0])
    }
    pads.receiveShadow = true
    group.add(pads)
  }, t => {
    const step = Math.floor(t * 4) % 8
    const hit = 1 - ((t * 4) % 1)
    const pattern = [0b10001000, 0b00100010, 0b11111111, 0b00010100]
    for (let i = 0; i < 32; i++) {
      const on = (pattern[i >> 3] >> (7 - (i & 7))) & 1
      pads.setColorAt(i, (i & 7) === step ? shades[on ? 3 : 1] : shades[on ? 2 : 0])
    }
    pads.instanceColor.needsUpdate = true
    const kick = step % 4 === 0 ? hit : 0
    cones.forEach((c, i) => { c.scale.setScalar(1 + (i % 2 ? hit * 0.07 : kick * 0.16)) })
    head.rotation.set(kick * 0.16, Math.sin(t * 1.5) * 0.25, Math.sin(t * Math.PI) * 0.08)
    hands.forEach(([h], i) => { h.rotation.x = -0.3 - ((step + i * 2) % 4 === 0 ? hit * 0.7 : 0) })
    keys.forEach(([k], i) => { k.rotation.x = (i * 5 + step * 3) % 8 === 0 ? 0.1 : 0 })
  })
}

/** Ada: the whole city is a poster. */
function posters() {
  const K = '#ff2f86'
  const Y = '#ffd60a'
  const I = '#1c1030'
  const points = [[-6.4, -2.4], [-5.7, 2], [-6, 4.5], [-1.2, 4.8], [0.6, 5.4], [5.6, 4.7], [6.5, 1], [5.8, -3.8], [2.6, -4.6], [1.4, -5.6], [-0.4, -4.6], [-4.8, -5]]
  const heart = [...range(24, i => { const a = (i / 24) * TAU; return [0.05 * 16 * Math.sin(a) ** 3, 0.05 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))] })].reverse()
  const wrap = canvasTexture(1536, 640, (c, w, h) => {
    const r = dice(15)
    c.fillStyle = '#f7efe0'
    c.fillRect(0, 0, w, h)
    const one = (x, y, pw, ph, bg, ink, a, b) => {
      c.save()
      c.translate(x + pw / 2, y + ph / 2)
      c.rotate(r(-0.05, 0.05))
      c.fillStyle = bg
      c.fillRect(-pw / 2, -ph / 2, pw, ph)
      c.fillStyle = ink
      c.beginPath()
      c.arc(0, -ph * 0.1, pw * 0.3, 0, TAU)
      c.fill()
      c.textAlign = 'center'
      c.font = '900 64px Archivo'
      c.fillText(a, 0, ph * 0.34, pw * 0.86)
      c.font = '900 40px Archivo'
      c.fillText(b, 0, ph * 0.46, pw * 0.8)
      c.restore()
    }
    ;[[K, Y, 'CLUJ', 'FRIDAY'], [Y, I, 'IAȘI', 'SATURDAY'], [I, K, 'BRAȘOV', 'SUNDAY'], ['#17b5a6', '#f7efe0', 'ARAD', 'MONDAY'], [K, I, 'SIBIU', 'FRIDAY'], [Y, K, 'GALAȚI', 'TONIGHT']].forEach(([bg, ink, a, b], i) => one(i * 256 + 8, 30 + (i % 2) * 40, 240, 540, bg, ink, a, b))
  })
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 3, 28, 1, true), new THREE.MeshStandardMaterial({ map: wrap, roughness: 0.9, emissive: '#ffffff', emissiveMap: wrap, emissiveIntensity: 0.35, envMapIntensity: 0 }))
  barrel.castShadow = true
  const column = set(model([['tube', [1.2, 1.25, 0.4, 28], I, [0, 0.2, 0]], ['tube', [1.3, 1.2, 0.3, 28], I, [0, 3.5, 0]], ['cone', [1.2, 0.8, 28], K, [0, 4.05, 0]], ['ball', [0.2, 8], Y, [0, 4.5, 0]]]), [barrel, 0, 1.9, 0])
  const horn = model([
    ['tube', [1.5, 0.42, 2.3, 24], K, [0, 1.15, 0]], ['tube', [1.62, 1.5, 0.2, 24], '#f7efe0', [0, 2.35, 0]], ['tube', [1.3, 0.3, 2.2, 24], I, [0, 1.35, 0]], ['tube', [0.46, 0.46, 0.8, 20], I, [0, -0.35, 0]], ['tube', [0.3, 0.46, 0.3, 20], Y, [0, -0.88, 0]], ['box', [0.24, 1, 0.3], I, [0.5, -0.4, 0], [0, 0, 0.5]],
  ])
  horn.rotation.set(0.5, 0, 0.85)
  const waves = range(3, () => new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 4, 30), light(Y, 0.8)))
  const shout = new THREE.Group().add(...waves)
  shout.rotation.copy(horn.rotation)
  const megaphone = set(model([['tube', [0.1, 0.1, 2.2, 8], I, [0, 1.1, 0]], ['tube', [0.8, 0.9, 0.16, 20], I, [0, 0.08, 0]]]), [horn, 0, 2.4, 0], [shout, 0, 2.4, 0])
  const pin = color => model([['ball', [0.62, 14], color, [0, 1.6, 0]], ['cone', [0.5, 1.3, 14], color, [0, 0.72, 0], [Math.PI, 0, 0]], ['tube', [0.26, 0.26, 0.1, 14], '#f7efe0', [0, 1.66, 0.58], [Math.PI / 2, 0, 0]]])
  const pins = [pin(Y), pin('#17b5a6'), pin(K)]
  const hearts = range(3, i => model([['poly', [heart, 0.24], [K, '#ff7ab2', Y][i]]]))
  return diorama([
    [duo('angel', ['#1c1030', '#ff2f86', '#ffe9c9']), 1.1, 2.2, -4, 3.3, { drift: 0.2, sway: 0.04 }],
    [column, 4, 0, -2.6, 1.08],
    [megaphone, -1.7, 0, -2.5, 0.96],
    [pins[0], -5, 0, -1.4, 1], [pins[1], 1.6, 0, -1.7, 1.15], [pins[2], 5.4, 0, -0.7, 0.8],
    [hearts[0], -4.6, 4.4, -2.6, 0.8, { drift: 0.3, sway: 0.2 }], [hearts[1], 2.1, 4.9, -2.9, 0.6, { drift: 0.35, sway: 0.25 }], [hearts[2], -0.2, 4.4, -2.2, 0.45, { drift: 0.3, sway: 0.2 }],
  ], group => stack(group, points, card('#d81e6c', Y, I, '#2a0620'), ground((c, w) => {
    fill(c, w, '#c41c62')
    dots(c, w, '#e0347c', 22, (x, y) => 12 * (1 - y) + 1)
    const r = dice(11)
    c.lineCap = 'round'
    for (const [line, wide] of [['#1c1030', 46], [Y, 34]]) {
      c.strokeStyle = line
      c.lineWidth = wide
      for (const p of [[[0, 300], [380, 420], [w, 250]], [[260, 0], [380, 420], [330, w]], [[0, 800], [340, 700], [760, 760], [w, 620]], [[760, 0], [700, 330], [760, 760], [820, w]]]) {
        path(c, p)
        c.stroke()
      }
    }
    c.strokeStyle = '#1c1030'
    c.lineWidth = 3
    for (let i = 0; i < 26; i++) c.strokeRect(r(0, w), r(0, w), r(30, 80), r(26, 60))
  })), t => {
    waves.forEach((m, i) => {
      const k = (t * 0.7 + i / 3) % 1
      m.position.y = 2.5 + k * 1.2
      m.rotation.x = Math.PI / 2
      m.scale.setScalar(1.3 + k * 0.7)
      m.material.opacity = 1 - k
    })
    barrel.rotation.y = t * 0.3
    pins.forEach((p, i) => { p.position.y = Math.abs(Math.sin(t * 2 + i * 1.1)) * 0.35 })
  })
}

/** Crina: every song filed, every link checked. */
function archive() {
  const L = '#a487ff'
  const M = '#6df0c2'
  const I = '#22154a'
  const points = [[-6.2, -4.4], [-6.2, 4.6], [-3.4, 4.6], [-3.4, 5.2], [3.4, 5.2], [3.4, 4.6], [6.2, 4.6], [6.2, -4.4], [2, -4.4], [1.2, -5.2], [-1.2, -5.2], [-2, -4.4]]
  const roll = dice(33)
  const shades = [L, M, '#f4eefe', '#ff9ecb', '#5b3fd6', '#ffd873', I]
  const movers = []
  const row = y => range(21, i => {
    const color = shades[Math.floor(roll(shades.length))]
    const h = roll(1.28, 1.46)
    const spec = ['box', [0.2, h, 1.1], color, [(i - 10) * 0.255, y + h / 2, 0.05], [0, 0, roll(-0.05, 0.05)]]
    if (i % 7 === 3) {
      movers.push(model([spec]))
      return null
    }
    return spec
  }).filter(Boolean)
  const frame = model([
    ['box', [6, 0.18, 1.5], I, [0, 0.2, 0]], ['box', [6, 0.18, 1.5], I, [0, 1.95, 0]], ['box', [6, 0.18, 1.5], I, [0, 3.7, 0]], ['box', [0.18, 3.9, 1.5], I, [-3, 1.95, 0]], ['box', [0.18, 3.9, 1.5], I, [3, 1.95, 0]], ['box', [6, 3.6, 0.1], '#4a34a3', [0, 1.95, -0.7]],
    ...row(0.3), ...row(2.05),
  ])
  const shelf = set(frame, ...movers)
  const eye = model([['tube', [1.5, 0.3, 0.6, 20], '#f4eefe', [0, 0.3, 0]], ['tube', [1.3, 0.2, 0.56, 20], L, [0, 0.36, 0]], ['tube', [0.05, 0.05, 1.3, 6], I, [0, 0.9, 0]], ['ball', [0.17, 8], '*' + M, [0, 1.6, 0]]])
  eye.rotation.x = 0.9
  const turret = set([eye, 0, 1.5, 0])
  const dish = set(model([['tube', [0.2, 0.5, 1.5, 10], I, [0, 0.75, 0]], ['box', [1.3, 0.16, 1.1], I, [0, 0.08, 0]]]), turret)
  const link = color => model([['slab', [1.9, 1, 0.5, 0.3], color], ['slab', [1.1, 0.34, 0.17, 0.34], '#22154a']])
  const links = [link(M), link('#f4eefe')]
  links[1].rotation.set(1, 0, 0)
  const chain = set([links[0], -0.6, 0, 0], [links[1], 0.6, 0, 0])
  const crate = model([
    ['box', [2, 1, 0.1], '#ffd873', [0, 0.5, 0.75]], ['box', [2, 1, 0.1], '#e0b64c', [0, 0.5, -0.75]], ['box', [0.1, 1, 1.5], '#e0b64c', [-1, 0.5, 0]], ['box', [0.1, 1, 1.5], '#e0b64c', [1, 0.5, 0]], ['box', [0.7, 0.2, 0.14], I, [0, 0.72, 0.76]],
    ...range(8, i => ['box', [1.7, 1.5, 0.06], shades[(i * 3) % 7], [0, 0.82, -0.6 + i * 0.16], [-0.12 - i * 0.015, 0, 0]]),
  ])
  return diorama([
    [shelf, -0.9, 0, -3.5, 1.16],
    [dish, 4.5, 0, -2.3, 1.1],
    [crate, -4.8, 0, -1.2, 0.86, { turn: 0.3 }],
    [chain, 3.3, 4.8, -3, 0.72, { drift: 0.18, sway: 0.08 }],
    [duo('oud', ['#22154a', '#a487ff', '#f4eefe']), 2, 0, -1.4, 2.9, { sway: 0.03, turn: -0.2 }],
  ], group => stack(group, points, card('#6a50c9', M, I, '#130a30'), ground((c, w) => {
    fill(c, w, '#6a50c9')
    const r = dice(52)
    const nodes = range(26, () => [r(60, w - 60), r(60, w - 60)])
    c.strokeStyle = 'rgba(244,238,254,.4)'
    c.lineWidth = 4
    nodes.forEach(([x, y], i) => nodes.slice(i + 1).forEach(([a, b]) => {
      if (Math.hypot(a - x, b - y) > 250) return
      path(c, [[x, y], [a, y], [a, b]])
      c.stroke()
    }))
    nodes.forEach(([x, y], i) => {
      c.fillStyle = i % 3 ? '#f4eefe' : M
      c.fillRect(x - 13, y - 13, 26, 26)
      c.fillStyle = I
      c.fillRect(x - 6, y - 6, 12, 12)
    })
  })), t => {
    movers.forEach((m, i) => { m.position.z = Math.max(0, Math.sin(t * 0.8 + i * 1.7)) * 0.7 })
    turret.rotation.y = Math.sin(t * 0.4) * 0.9
    const pull = Math.max(0, Math.sin(t * 0.9)) ** 3 * 0.28
    links[0].position.x = -0.6 - pull
    links[1].position.x = 0.6 + pull
  })
}

/** Luca: one song, many flags. */
function globe() {
  const N = '#10275c'
  const G = '#f2b632'
  const R = '#e8412f'
  const points = circle(6.1, 48, a => Math.cos(a * 24) * 0.16)
  // Ten degrees per sign, north at the top. Coarse on purpose.
  const land = [
    '...........######...................', '....#####..#####.......##.####.##...', '..########..###...##################', '..########...#...###################', '....#######......####.#############.', '.....######.....###..#############..', '.....#####......#.##.############...', '......###......########.#########...', '......###.....##########.###.##.#...', '........##....########....#..##.....', '.........####..#######.......#.##...', '..........####..#####.........##.##.', '..........#####..###...........#....', '..........####...###.#........####..', '..........###....##..........######.', '..........##.................#####..', '..........#.......................#.', '....................................',
  ]
  const skin = canvasTexture(1152, 576, (c, w, h) => {
    c.fillStyle = '#1d4a9e'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = 'rgba(255,255,255,.2)'
    c.lineWidth = 2
    for (let i = 0; i < 12; i++) {
      path(c, [[i * 96, 0], [i * 96, h]])
      c.stroke()
    }
    land.forEach((line, y) => [...line].forEach((k, x) => {
      if (k !== '#') return
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
        c.fillStyle = (x + y + a) % 9 ? '#f6efdc' : G
        c.beginPath()
        c.arc(x * 32 + 8 + a * 16, y * 32 + 8 + b * 16, 7.2, 0, TAU)
        c.fill()
      }
    }))
  })
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.9, 40, 26), new THREE.MeshStandardMaterial({ map: skin, roughness: 0.8, emissive: '#ffffff', emissiveMap: skin, emissiveIntensity: 0.4, envMapIntensity: 0.1 }))
  ball.castShadow = true
  const tilt = new THREE.Group().add(ball)
  tilt.rotation.z = -0.4
  const plane = color => model([['poly', [[[0.9, 0], [-0.7, 0.5], [-0.35, 0]], 0.04], color, [0, 0, 0], [flat, 0, 0]], ['poly', [[[0.9, 0], [-0.7, -0.5], [-0.35, 0]], 0.04], '#e3d9c2', [0, 0, 0], [flat, 0, 0]], ['poly', [[[0.9, 0], [-0.5, 0], [-0.5, -0.34]], 0.04], '#c9bd9f']])
  const planes = ['#f6efdc', R, G].map(plane)
  const world = set(model([
    ['tube', [1.1, 1.4, 0.36, 28], '#6b3f1c', [0, 0.18, 0]], ['tube', [0.16, 0.3, 0.8, 12], G, [0, 0.7, 0]], ['ring', [2.15, 0.09, 40, Math.PI], G, [0, 3, 0], [0, 0, flat - 0.4]], ['ball', [0.17, 8], G, [0.84, 4.98, 0]], ['ball', [0.17, 8], G, [-0.84, 1.02, 0]],
  ]), [tilt, 0, 3, 0], ...planes)
  const gold = (color, label) => model([['box', [1.9, 2.5, 0.16], '#231a12', [0, 1.25, 0]], ['box', [1.66, 2.26, 0.04], '#f6efdc', [0, 1.25, 0.08]], ['tube', [0.68, 0.68, 0.06, 32], color, [0, 1.5, 0.12], [Math.PI / 2, 0, 0]], ...[0.6, 0.53, 0.46, 0.39, 0.32].map(r => ['ring', [r, 0.012, 32], '#7d5a0e', [0, 1.5, 0.155]]), ['poly', [[[-0.1, 0.12], [0.5, 0.36], [0.36, 0.52], [0.06, 0.2]], 0.01], '#fff6d0', [0, 1.5, 0.17]], ['tube', [0.2, 0.2, 0.08, 20], label, [0, 1.5, 0.13], [Math.PI / 2, 0, 0]], ['tube', [0.05, 0.05, 0.1, 8], '#231a12', [0, 1.5, 0.14], [Math.PI / 2, 0, 0]], ['box', [1, 0.22, 0.04], G, [0, 0.46, 0.11]]])
  const suitcase = model([['slab', [2, 1.4, 0.2, 0.7], R, [0, 0.8, 0]], ['ring', [0.3, 0.06, 12, Math.PI], '#231a12', [0, 1.5, 0]], ['box', [0.16, 1.42, 0.74], '#231a12', [-0.55, 0.8, 0]], ['box', [0.16, 1.42, 0.74], '#231a12', [0.55, 0.8, 0]], ['tube', [0.26, 0.26, 0.04, 14], G, [0, 0.95, 0.37], [Math.PI / 2, 0, 0]], ['box', [0.42, 0.26, 0.04], '#f6efdc', [0.02, 0.45, 0.37], [0, 0, 0.2]]])
  return diorama([
    [world, 0.2, 0, -3.3, 1.02],
    [gold(G, R), -3.6, 0, -3, 1.3, { turn: 0.24 }],
    [gold('#dfe3ea', '#1d4a9e'), 4, 0, -2.9, 1.2, { turn: -0.24 }],
    [duo('king', ['#4a2c06', '#d9992a', '#fff0bd']), -5.1, 0, -1.2, 2.9, { sway: 0.02, turn: 0.2 }],
    [suitcase, 3.6, 0, -1.3, 0.96, { turn: -0.25 }],
  ], group => stack(group, points, card('#1f4488', G, N, '#060f28'), ground((c, w) => {
    const m = w / 2
    fill(c, w, '#1f4488')
    c.strokeStyle = 'rgba(246,239,220,.3)'
    c.lineWidth = 3
    for (let i = 1; i < 6; i++) {
      c.beginPath()
      c.arc(m, m, i * 88, 0, TAU)
      c.stroke()
      path(c, [[m + Math.cos(i * 0.628) * 600, m + Math.sin(i * 0.628) * 600], [m - Math.cos(i * 0.628) * 600, m - Math.sin(i * 0.628) * 600]])
      c.stroke()
    }
    c.lineWidth = 7
    c.setLineDash([4, 18])
    c.lineCap = 'round'
    for (const [a, b, x, y, k, l] of [[180, 640, 420, 380, 860, 560], [240, 760, 560, 560, 780, 820], [300, 420, 540, 720, 880, 700]]) {
      c.strokeStyle = G
      c.beginPath()
      c.moveTo(a, b)
      c.quadraticCurveTo(x, y, k, l)
      c.stroke()
    }
    c.setLineDash([])
    for (const [x, y] of [[180, 640], [860, 560], [240, 760], [780, 820], [300, 420], [880, 700]]) {
      c.fillStyle = R
      c.beginPath()
      c.arc(x, y, 15, 0, TAU)
      c.fill()
    }
  })), t => {
    ball.rotation.y = t * 0.25 + 4.4
    planes.forEach((p, i) => {
      const a = t * (0.6 + i * 0.1) + i * 2.1
      p.position.set(Math.cos(a) * 2.7, 3 + Math.sin(a + i) * (0.6 + i * 0.25), Math.sin(a) * 1.5)
      p.rotation.set(0.25, -a - Math.PI / 2, 0)
      p.scale.setScalar(0.62)
    })
  })
}

/* ---------------------------------------------------------------- apps and technology */

/** Teo: nothing has a corner. */
function garden() {
  const points = circle(6, 120, a => Math.sin(a * 3 + 1) * 0.35 + Math.sin(a * 2) * 0.3)
  const leaf = side => model([['slab', [1.5, 2, 0.12, 0.05], '#fdf8ea', [side * 0.78, 0, 0]], ...range(5, i => ['slab', [i === 4 ? 0.6 : 1, 0.07, 0.03, 0.03], '#9fb79c', [side * (i === 4 ? 0.6 : 0.78), 0.6 - i * 0.3, 0.04]])])
  const turning = leaf(1)
  const book = set(model([['slab', [3.5, 2.3, 0.16, 0.14], '#6f9272', [0, 0, -0.14]]]), leaf(-1), leaf(1), [turning, 0, 0, 0.02])
  book.rotation.x = -0.45
  const stand = set(model([['tube', [0.16, 0.22, 1.2, 12], '#c9a66b', [0, 0.6, -0.2]], ['tube', [0.6, 0.7, 0.16, 20], '#c9a66b', [0, 0.08, -0.2]]]), [book, 0, 2, 0])
  return diorama([
    [art.grove, -1.2, 0, -3.2, 4.1, { sway: 0.012, pace: 0.5 }],
    [art.cloud, 1.6, 4.3, -4, 1.7, { drift: 0.12, slide: 0.5, sway: 0.01, pace: 0.4 }],
    [art.angel, -4.3, 0.5, -1.8, 4, { drift: 0.18, sway: 0.03, pace: 0.6, turn: 0.2 }],
    [art.bouquet, 4.2, 0, -1.7, 3.6, { sway: 0.02, pace: 0.6, turn: -0.16 }],
    [stand, 0.9, 0, -1.5, 0.95],
  ], group => stack(group, points, [['#a9c79f', 0.18, 1], ['#fbf6e6', 0.14, 1.05], ['#7fa585', 0.14, 1], ['#fbf6e6', 0.12, 1.03], ['#56785f', 0.26, 0.94]], ground((c, w) => {
    fill(c, w, '#a9c79f')
    c.lineWidth = 22
    for (let r = 30; r < 760; r += 44) {
      c.strokeStyle = 'rgba(240,247,226,.34)'
      c.beginPath()
      c.ellipse(w / 2, w * 0.42, r, r * 0.92, 0, 0, TAU)
      c.stroke()
    }
  })), t => {
    const s = (t * 0.22) % 1
    turning.rotation.y = -Math.PI * Math.min(1, Math.max(0, (s - 0.6) * 3.2))
  })
}

/** Tudor: the machine room of a quiet app, built like a church organ. */
function organ() {
  const S = '#8fb39a'
  const B = '#d9b25a'
  const D = '#2f4a3d'
  const points = circle(6, 100, a => (Math.abs(Math.cos(a)) ** 0.4) * 0.2 + Math.sin(a * 6) * 0.12)
  const heights = [2.2, 2.7, 3.2, 3.7, 4.2, 4.7, 4.2, 3.7, 3.2, 2.7, 2.2]
  const pipes = heights.map((h, i) => [model([['tube', [0.27, 0.27, h, 14], i % 2 ? '#f3ead2' : B, [0, h / 2 + 0.35, 0]], ['cone', [0.27, 0.4, 14], '#b08a38', [0, 0.18, 0], [Math.PI, 0, 0]], ['box', [0.3, 0.14, 0.1], D, [0, 0.72, 0.24]], ['tube', [0.31, 0.31, 0.1, 14], '#fff7e2', [0, h + 0.36, 0]]]), (i - 5) * 0.64, 1.2, 0])
  const lights = display(6.6, 0.9, { mode: 2, inks: ['#1d3027', '#2f5a45', '#a8e0b4', '#ffe08a'], dots: 9 })
  const body = set(model([
    ['slab', [7.6, 1.3, 0.24, 1.3], S, [0, 0.65, 0]], ['slab', [7, 1.02, 0.14, 0.1], D, [0, 0.66, 0.64]], ['box', [7.5, 0.14, 1.5], '#f3ead2', [0, 1.26, 0]],
    ...[-1, 1].flatMap(s => [['slab', [0.9, 4.2, 0.4, 0.9], S, [s * 4.1, 2.1, 0]], ['ball', [0.36, 14], B, [s * 4.1, 4.5, 0]], ...range(3, i => ['slab', [0.56, 0.8, 0.26, 0.1], D, [s * 4.1, 0.9 + i * 1.1, 0.44]])]),
  ]), [lights, 0, 0.66, 0.71], ...pipes)
  const cables = model([-1, 1].flatMap(s => [
    ['pipe', [[[s * 3.2, 0.3, -2.2], [s * 4, 0.12, -0.8], [s * 5, 0.1, 0.6], [s * 4.8, 0.08, 2.6]], 0.1, 24, 8], '#5f8a6d'], ['pipe', [[[s * 2.4, 0.3, -2.2], [s * 3.2, 0.12, -0.6], [s * 4.4, 0.1, 0.8], [s * 4.2, 0.08, 3.2]], 0.07, 24, 8], B],
    ...[[4.6, 0], [5.1, 1.2], [4.9, 2.2]].flatMap(([x, z]) => [['ball', [0.22, 8], '#a9c79f', [s * x, 0.22, z], [0, 0.6, 0.5], [1.5, 0.4, 0.8]]]),
  ]))
  const notes = range(3, i => model([['ball', [0.24, 12], D, [0, 0, 0], [0, 0, 0.4], [1.25, 0.9, 0.7]], ['box', [0.07, 1, 0.07], D, [0.25, 0.5, 0]], ['poly', [[[0, 0], [0.42, -0.3], [0.36, -0.55], [0, -0.28]], 0.06], D, [0.28, 1, 0]]]))
  return diorama([
    [art.cloud, 0.4, 4.1, -4.3, 1.9, { drift: 0.12, slide: 0.5, sway: 0.01, pace: 0.4 }],
    [body, 0, 0, -2.9, 0.98],
    [cables, 0, 0, 0, 1],
    [duo('bouquet', ['#2f4a3d', '#8fb39a', '#fdf8ea']), -5, 0, -1.5, 2.5, { sway: 0.02, pace: 0.6, turn: 0.2 }],
    [duo('bouquet', ['#2f4a3d', '#d9b25a', '#fdf8ea']), 5, 0, -1.5, 2.3, { sway: 0.02, pace: 0.6, turn: -0.2 }],
    ...notes.map((n, i) => [n, [-2.6, 2.4, 0.3][i], [4.9, 5, 6][i], -2.2, 0.6, { drift: 0.35, sway: 0.16 }]),
  ], group => stack(group, points, [['#9dbba2', 0.18, 1], ['#fbf6e6', 0.14, 1.05], [B, 0.12, 1], ['#fbf6e6', 0.12, 1.03], [D, 0.26, 0.94]], ground((c, w) => {
    fill(c, w, '#93b49a')
    c.lineWidth = 12
    c.lineJoin = c.lineCap = 'round'
    const r = dice(19)
    for (let i = 0; i < 22; i++) {
      c.strokeStyle = i % 3 ? 'rgba(250,247,226,.4)' : 'rgba(217,178,90,.65)'
      const x = 40 + i * 45
      const y = 420 + r(120, 420)
      const s = x < w / 2 ? -1 : 1
      path(c, [[x, 200], [x, y], [x + s * 50, y + 50], [x + s * 50, w]])
      c.stroke()
      c.fillStyle = '#fbf6e6'
      c.beginPath()
      c.arc(x, y, 14, 0, TAU)
      c.fill()
    }
  })), t => pipes.forEach(([p], i) => { p.scale.y = 1 + Math.max(0, Math.sin(t * 2.2 - Math.abs(i - 5) * 0.7)) * 0.09 }))
}

/** Cezar: stained glass, except the saints are short videos. */
function glasshouse() {
  const S = '#9cc4a4'
  const R = '#ff9e7a'
  const B = '#3565d8'
  const I = '#26324a'
  const points = circle(6, 14, a => Math.sin(a * 3) * 0.5 + Math.cos(a * 5) * 0.2)
  const shades = [S, '#f7e3b0', R, '#c8dcc0', B, '#f4b9c4', '#7fb08c', '#fdf4dc']
  const pane = floor((c, w) => {
    // Every pixel takes the colour of the nearest point. Two equal distances make a lead line.
    const roll = dice(64)
    const spots = range(34, i => [roll(w), roll(w), i % shades.length])
    const data = c.createImageData(w, w)
    const tones = shades.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)))
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      let a = 1e9
      let b = 1e9
      let k = 0
      for (const [u, v, n] of spots) {
        const d = (x - u) ** 2 + (y - v) ** 2
        if (d < a) {
          b = a
          a = d
          k = n
        } else if (d < b) b = d
      }
      const lead = Math.sqrt(b) - Math.sqrt(a) < 5
      const i = (y * w + x) * 4
      const soft = 0.84 + 0.12 * Math.sin(x * 0.05 + y * 0.03)
      for (let j = 0; j < 3; j++) data.data[i + j] = lead ? [38, 50, 74][j] : tones[k][j] * soft
      data.data[i + 3] = 255
    }
    c.putImageData(data, 0, 0)
  }, 384)
  const feed = display(2.5, 4.5, { mode: 3, inks: [B, R, '#fdf4dc', '#ffffff'], dots: 20 })
  const phone = set(model([['slab', [2.9, 5.1, 0.42, 0.3], I, [0, 2.75, 0]], ['slab', [2.96, 0.9, 0.12, 0.1], I, [0, 2.75, -0.08]], ['box', [0.1, 0.8, 0.14], R, [1.5, 3.6, 0]]]), [feed, 0, 2.75, 0.17])
  const arch = side => {
    const shape = range(13, i => { const a = (i / 12) * Math.PI; return [Math.cos(a) * 1.1, 2.6 + Math.sin(a) * 1.3] })
    const m = set(model([['poly', [[[1.28, 0], ...shape.map(([x, y]) => [x * 1.16, (y - 2.6) * 1.16 + 2.6]), [-1.28, 0]], 0.2], I]]))
    const g = new THREE.ShapeGeometry(new THREE.Shape([[1.1, 0.16], ...shape, [-1.1, 0.16]].map(p => new THREE.Vector2(...p))))
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 6 + side * 0.4, uv.getY(i) / 6)
    const glass = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: pane }))
    glass.position.z = 0.13
    m.add(glass)
    return m
  }
  // Scissors cutouts in the manner of a studio wall.
  const weed = color => cut(300, 420, (c, w) => {
    c.fillStyle = color
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      c.beginPath()
      c.ellipse(w / 2 + s * (52 - i * 5), 350 - i * 66, 62 - i * 6, 21, s * -0.65, 0, TAU)
      c.fill()
    }
    c.fillRect(w / 2 - 9, 40, 18, 360)
    c.beginPath()
    c.ellipse(w / 2, 50, 18, 34, 0, 0, TAU)
    c.fill()
  }, { edge: '#fdf4dc', rim: 9 })
  const brush = model([['tube', [0.09, 0.15, 2.6, 10], '#e0a94f', [0, 1.6, 0]], ['tube', [0.17, 0.17, 0.5, 10], '#b9bfc9', [0, 3.1, 0]], ['cone', [0.2, 0.9, 10], B, [0, 3.75, 0]]])
  const pot = set(model([['tube', [0.6, 0.5, 1.3, 16], '#fdf4dc', [0, 0.65, 0]], ['tube', [0.62, 0.62, 0.16, 16], R, [0, 0.9, 0]]]), [brush, 0.1, 0.3, 0])
  brush.rotation.z = -0.2
  return diorama([
    [arch(0), -3.1, 0, -3.5, 1.12, { turn: 0.15 }],
    [arch(1), 3.1, 0, -3.5, 1.12, { turn: -0.15 }],
    [phone, 0, 0, -2.6, 1],
    [art.parrot, -5, 0, -1.8, 3.6, { sway: 0.03, pace: 0.8, turn: 0.2 }],
    [pot, 3, 0, -1.5, 1],
    [weed(B), -2.4, 0, -1.5, 2, { sway: 0.06 }],
    [weed(R), 4.9, 0, -1.7, 2.5, { sway: 0.05, pace: 0.7 }],
  ], group => stack(group, points, [['#c8dcc0', 0.18, 1], [I, 0.1, 1.04], [R, 0.14, 1], ['#fdf4dc', 0.12, 1.03], ['#4d7459', 0.26, 0.94]], { ground: print(pane, 13) }))
}

/** Radu: the whole island tells the time. */
function clockwork() {
  const K = '#d97b42'
  const T = '#2f5a80'
  const I = '#122334'
  const W = '#e6eef2'
  const points = range(96, i => { const a = (i / 96) * TAU; const k = i % 4 < 2 ? 6.25 : 5.85; return [Math.cos(a) * k, Math.sin(a) * k] })
  const hands = []
  const cog = (teeth, r, color, hub, depth = 0.4) => model([['poly', [gear(teeth, r, 0.15), depth], color], ['ring', [r * 0.6, 0.08, 28], hub, [0, 0, depth / 2]], ['tube', [r * 0.24, r * 0.24, depth + 0.2, 16], hub, [0, 0, 0], [Math.PI / 2, 0, 0]], ...range(5, i => ['tube', [r * 0.13, r * 0.13, depth + 0.04, 10], I, [Math.cos(i * 1.257) * r * 0.44, Math.sin(i * 1.257) * r * 0.44, 0], [Math.PI / 2, 0, 0]])])
  // Teeth mesh when speed is inversely proportional to their number.
  const train = [[cog(24, 2.15, K, W), -2.6, 2.2, 0, 24], [cog(14, 1.28, T, K), 0.62, 3, 0, 14], [cog(18, 1.64, W, T), 3.3, 2, 0, 18], [cog(10, 0.92, '#f0b26a', I), 2.35, 4.35, -0.05, 10]]
  const works = set(...train.map(([m, x, y, z]) => [m, x, y, z]), model([['box', [8.6, 0.3, 0.8], I, [0.3, 0.15, 0]], ...train.map(([, x, y]) => ['box', [0.22, y, 0.16], I, [x, y / 2, -0.35]])]))
  const strap = model(range(8, i => [
    ['slab', [i === 7 ? 1.9 : 2.4, 0.74, i === 7 ? 0.34 : 0.1, 0.2], i % 2 ? '#7a3f20' : '#6b361a', [0, 0.36 + i * 0.7, -0.03 * i * i]],
    ['box', [0.06, 0.4, 0.03], '#f0c79a', [-1.02 + (i === 7 ? 0.3 : 0), 0.36 + i * 0.7, 0.12 - 0.03 * i * i]], ['box', [0.06, 0.4, 0.03], '#f0c79a', [1.02 - (i === 7 ? 0.3 : 0), 0.36 + i * 0.7, 0.12 - 0.03 * i * i]],
    ...(i > 3 ? [['tube', [0.14, 0.14, 0.03, 12], I, [0, 0.36 + i * 0.7, 0.11 - 0.03 * i * i], [Math.PI / 2, 0, 0]]] : []),
  ]).flat())
  const answer = cut(640, 400, (c, w, h) => {
    c.fillStyle = W
    c.beginPath()
    c.roundRect(30, 30, w - 60, 270, 60)
    c.fill()
    path(c, [[130, 280], [130, 380], [230, 290]])
    c.fill()
    c.fillStyle = K
    path(c, range(8, i => { const r = i % 2 ? 22 : 76; const a = (i / 8) * TAU; return [150 + Math.cos(a) * r, 165 + Math.sin(a) * r] }))
    c.fill()
    c.fillStyle = T
    ;[[260, 100, 290], [260, 150, 240], [260, 200, 150]].forEach(([x, y, l]) => c.fillRect(x, y, l, 24))
  }, { edge: I, rim: 9 })
  return diorama([
    [strap, 0.3, 0, -4, 1.02],
    [works, -0.2, 0, -3.1, 1],
    [duo('cicada', ['#3a1a0a', '#d97b42', '#ffe9cf']), -5, 3.6, -2, 1.7, { drift: 0.25, sway: 0.06, flap: 0.18, curl: 0.09 }],
    [answer, 4.3, 3.9, -2, 1.7, { drift: 0.14, sway: 0.03, curl: 0.02 }],
  ], group => {
    stack(group, points, [['#3d6f96', 0.2, 1], [K, 0.14, 1.04], [W, 0.1, 1], [I, 0.3, 0.95]], ground((c, w) => {
      const m = w / 2
      fill(c, w, '#34638a')
      c.strokeStyle = '#4f86ad'
      c.lineWidth = 5
      for (const r of [150, 230, 455]) {
        c.beginPath()
        c.arc(m, m, r, 0, TAU)
        c.stroke()
      }
      for (let i = 0; i < 60; i++) {
        c.save()
        c.translate(m, m)
        c.rotate((i / 60) * TAU)
        c.fillStyle = i % 5 ? '#9fc3da' : W
        c.fillRect(i % 5 ? -3 : -9, -450, i % 5 ? 6 : 18, i % 5 ? 26 : 58)
        c.restore()
      }
      c.fillStyle = W
      c.font = '900 74px Archivo'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      for (let i = 1; i <= 12; i++) c.fillText(i, m + Math.sin(i * TAU / 12) * 340, m - Math.cos(i * TAU / 12) * 340)
    }))
    for (const [l, w, color, y] of [[3.1, 0.34, W, 0.03], [4.6, 0.22, W, 0.045], [4.9, 0.08, K, 0.06]]) {
      const hand = model([['poly', [[[-w / 2, -0.8], [w / 2, -0.8], [w / 2, l * 0.85], [0, l], [-w / 2, l * 0.85]], 0.02], color, [0, 0, 0], [flat, 0, 0]]])
      hand.position.y = y
      hands.push(hand)
      group.add(hand)
    }
    group.add(model([['tube', [0.3, 0.34, 0.12, 20], K, [0, 0.06, 0]]]))
  }, (t, beat) => {
    train.forEach(([m, , , , teeth], i) => { m.rotation.z = (i % 2 ? 1 : -1) * (i === 3 ? 1 : 1) * t * 7 / teeth + (i === 1 ? 0.1 : i === 3 ? 0.2 : 0) })
    const tick = Math.floor(t) + Math.min(1, (t % 1) * 8)
    ;[t * 0.02 + 5.2, t * 0.12 + 0.9, tick * TAU / 60].forEach((a, i) => { hands[i].rotation.y = -a })
  })
}

/** Dinu: the first lesson is always made of blocks. */
function classroom() {
  const R = '#e5402e'
  const B = '#2a59d6'
  const Y = '#ffc72e'
  const I = '#1d2130'
  const W = '#f7f1e2'
  const points = [[-5.8, -4.8], [-5.8, 4.6], [-1.8, 4.6], ...range(9, i => { const a = Math.PI - (i / 8) * Math.PI; return [Math.cos(a) * 1.8 + 0, 4.6 + Math.sin(a) * 0.9] }), [5.8, 4.6], [5.8, -2.6], [3.8, -4.8]]
  const chalk = canvasTexture(1024, 620, (c, w, h) => {
    c.fillStyle = '#23463d'
    c.fillRect(0, 0, w, h)
    c.lineWidth = 5
    const layers = [[130, 3], [330, 4], [530, 3], [710, 1]]
    const at = (l, i) => [layers[l][0], h * 0.5 + (i - (layers[l][1] - 1) / 2) * 118]
    c.strokeStyle = 'rgba(247,241,226,.45)'
    layers.slice(0, -1).forEach(([, n], l) => { for (let i = 0; i < n; i++) for (let j = 0; j < layers[l + 1][1]; j++) { path(c, [at(l, i), at(l + 1, j)]); c.stroke() } })
    layers.forEach(([, n], l) => { for (let i = 0; i < n; i++) {
      c.fillStyle = [R, Y, '#6f9bff', W][l]
      c.beginPath()
      c.arc(...at(l, i), 36, 0, TAU)
      c.fill()
    } })
    c.fillStyle = W
    c.font = '400 92px "Permanent Marker"'
    c.fillText('= ?', 790, h * 0.54)
  })
  const face = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 2.72), new THREE.MeshStandardMaterial({ map: chalk, roughness: 1, emissive: '#ffffff', emissiveMap: chalk, emissiveIntensity: 0.35, envMapIntensity: 0 }))
  const board = set(model([['box', [4.9, 3.1, 0.2], '#b9793a', [0, 2.5, 0]], ['box', [4.2, 0.12, 0.4], '#8f5a26', [0, 0.95, 0.2]], ['box', [0.2, 4, 0.2], '#8f5a26', [-1.9, 2, -0.2], [0.12, 0, 0]], ['box', [0.2, 4, 0.2], '#8f5a26', [1.9, 2, -0.2], [0.12, 0, 0]], ['box', [0.5, 0.1, 0.14], W, [0.6, 1.06, 0.24]], ['box', [0.4, 0.1, 0.14], Y, [-0.3, 1.06, 0.26]]]), [face, 0, 2.5, 0.12])
  const bow = range(13, i => { const a = (i / 12) * Math.PI; return [Math.cos(a), Math.sin(a)] })
  const tower = model([
    ['box', [1.3, 1.3, 1.3], B, [-0.9, 0.65, 0]], ['box', [1.3, 1.3, 1.3], Y, [0.9, 0.65, 0]],
    ['poly', [[[1.55, 0], ...bow.map(([x, y]) => [x * 1.55, y * 1.45]), ...bow.map(([x, y]) => [x * 0.7, y * 0.65]).reverse()], 1.2], R, [0, 1.3, 0]],
    ['tube', [0.5, 0.5, 1, 20], W, [0, 3.24, 0]], ['cone', [0.8, 1.2, 4], B, [0, 4.34, 0], [0, 0.78, 0]],
  ])
  const pencil = model([['tube', [0.32, 0.32, 3.2, 6], Y, [0, 2.1, 0]], ['cone', [0.32, 0.8, 6], '#f0d0a0', [0, 0.3, 0], [Math.PI, 0, 0]], ['cone', [0.11, 0.28, 6], I, [0, 0.04, 0], [Math.PI, 0, 0]], ['tube', [0.34, 0.34, 0.26, 12], '#b9bfc9', [0, 3.8, 0]], ['tube', [0.32, 0.32, 0.4, 12], R, [0, 4.1, 0]]])
  const bulb = model([['ball', [0.72, 16], '*#ffe07a', [0, 0.9, 0]], ['tube', [0.34, 0.3, 0.5, 14], '#b9bfc9', [0, 0.1, 0]], ['tube', [0.14, 0.24, 0.16, 12], I, [0, -0.22, 0]], ...range(7, i => ['box', [0.1, 0.42, 0.1], Y, [Math.cos(i * 0.6 - 0.23) * 1.15, 0.9 + Math.sin(i * 0.6 - 0.23) * 1.15, 0], [0, 0, i * 0.6 - 0.23 - Math.PI / 2]])])
  const dice3 = model([['box', [1.1, 1.1, 1.1], R, [0, 0.55, 0]], ['tube', [0.28, 0.28, 0.06, 16], W, [0, 0.55, 0.56], [Math.PI / 2, 0, 0]], ['ball', [0.5, 14], B, [1.15, 0.5, 0.2]]])
  return diorama([
    [board, -1.5, 0, -3.4, 1.05],
    [tower, 3.7, 0, -2.6, 1],
    [duo('alexander', ['#1d2130', '#2a59d6', '#ffe9b0']), -4.9, 0, -1.8, 3.5, { sway: 0.015, pace: 0.5, turn: 0.2 }],
    [pencil, 1.5, 0.05, -1.8, 0.92],
    [bulb, 1.45, 4.9, -3, 0.72, { drift: 0.16 }],
    [dice3, -2.7, 0, -1.2, 0.8, { turn: 0.3 }],
    [duo('horse', ['#7a130a', '#e5402e', '#ffd9b0']), 5.2, 0, -1.1, 2, { sway: 0.07, pace: 1.6, turn: -0.2 }],
  ], group => stack(group, points, card('#7fa3dc', R, B, '#141a33'), ground((c, w) => {
    fill(c, w, '#7fa3dc')
    c.strokeStyle = 'rgba(247,241,226,.5)'
    c.lineWidth = 2.5
    for (let i = 0; i <= 26; i++) {
      path(c, [[i * 40, 0], [i * 40, w]])
      c.stroke()
      path(c, [[0, i * 40], [w, i * 40]])
      c.stroke()
    }
    c.fillStyle = Y
    c.beginPath()
    c.arc(260, 660, 150, 0, TAU)
    c.fill()
    c.fillStyle = R
    c.fillRect(600, 470, 200, 200)
    c.fillStyle = B
    path(c, [[470, 900], [610, 690], [750, 900]])
    c.fill()
  })), t => {
    pencil.rotation.set(0, t * 0.4, -0.28 + Math.sin(t * 2.4) * 0.07)
    bulb.scale.setScalar(0.72 * (1 + Math.max(0, Math.sin(t * 1.6)) ** 8 * 0.12))
  })
}

/* ---------------------------------------------------------------- themes */

/**
 * `lens` shapes an island's glass, `sky` is the light inside, and `water` is how the
 * sea behaves around it. An island's place follows from its region.
 */
export const THEMES = {
  vlad: {
    build: shore, style: 'cut', accent: '#8dff2e', sky: ['#10022e', '#6414e6', '#b23dff'], sun: '#f4ecff', sunAt: [-5, 8, 6],
    key: 7, corner: 22, lens: { cut: 1, corner: 60, rim: 26, w: 1.16, h: 1, wobble: 0 }, size: 0.88, height: 3,
    water: { kind: 0, deep: '#3a0a8c', glow: '#7dff1f' }, photo: { at: [2.9, 0, -0.9], height: 2.4 },
  },
  alma: {
    build: cinema, style: 'cut', accent: '#ffc247', sky: ['#14060a', '#7a1420', '#e0932a'], sun: '#fff0d6', sunAt: [-4, 8, 6],
    key: 7, corner: 12, lens: { cut: 0, corner: 40, rim: 24, w: 1.12, h: 1.02, wobble: 0.4 }, size: 0.96, height: 3,
    water: { kind: 5, deep: '#4d0a18', glow: '#ffb43d' }, photo: { at: [0.4, 0, -1.2], height: 2.3 },
  },
  costin: {
    build: billboards, style: 'tear', accent: '#ff9a5c', sky: ['#1f46c9', '#f08a5a', '#ffe0b8'], sun: '#fff4e4', sunAt: [-5, 9, 6],
    key: 3, corner: 18, lens: { cut: 0, corner: 70, rim: 26, w: 1.12, h: 1.02, wobble: 0.8 }, size: 0.96, height: 3,
    water: { kind: 2, deep: '#7a2c10', glow: '#ff8a3d' }, photo: { at: [-1.7, 0, -1.1], height: 2.3 },
  },
  mihnea: {
    build: browser, style: 'pixel', accent: '#7fb2ff', sky: ['#061242', '#1c48d6', '#9fd0ff'], sun: '#f2f7ff', sunAt: [5, 9, 6],
    key: 5, corner: 5, lens: { cut: 0, corner: 14, rim: 18, w: 1.08, h: 1.04, wobble: 0.2 }, size: 0.96, height: 3,
    water: { kind: 4, deep: '#06206b', glow: '#4d8dff' }, photo: { at: [1.3, 0, -1], height: 2.3 },
  },
  mara: {
    build: record, style: 'round', accent: '#ff7a1a', sky: ['#0b0706', '#5a1d08', '#ff7a1a'], sun: '#ffe6d0', sunAt: [-5, 9, 7],
    key: 14, corner: 26, lens: { cut: 0, corner: 400, rim: 28, w: 1.12, h: 1.06, wobble: 1.6 }, size: 1, height: 3,
    water: { kind: 3, deep: '#150604', glow: '#ff6a1a' }, photo: { at: [0.6, 0, -1.3], height: 2.5 },
  },
  sandu: {
    build: machine, style: 'round', accent: '#ff9a4d', sky: ['#070a26', '#2440d8', '#ff7a1a'], sun: '#fff2e2', sunAt: [5, 9, 6],
    key: 6, corner: 20, lens: { cut: 0, corner: 60, rim: 24, w: 1.12, h: 1.04, wobble: 1 }, size: 0.96, height: 3,
    water: { kind: 3, deep: '#0a1247', glow: '#4d6bff' }, photo: { at: [-3.4, 0, -0.9], height: 2.2 },
  },
  ada: {
    build: posters, style: 'tear', accent: '#ffd60a', sky: ['#3a0a4d', '#ff2f86', '#ffd98a'], sun: '#fff0e6', sunAt: [-4, 9, 6],
    key: 4, corner: 30, lens: { cut: 0, corner: 120, rim: 28, w: 1.12, h: 1.04, wobble: 1.6 }, size: 0.98, height: 3,
    water: { kind: 2, deep: '#7a0a44', glow: '#ff4d9a' }, photo: { at: [-0.4, 0, -1], height: 2.4 },
  },
  crina: {
    build: archive, style: 'round', accent: '#8ff5d0', sky: ['#1a0f42', '#7d5cf0', '#cdf7ea'], sun: '#f6f2ff', sunAt: [4, 9, 6],
    key: 4, corner: 14, lens: { cut: 0, corner: 50, rim: 24, w: 1.1, h: 1.02, wobble: 0.6 }, size: 0.96, height: 3,
    water: { kind: 7, deep: '#2a1878', glow: '#6df0c2' }, photo: { at: [0.2, 0, -1.2], height: 2.4 },
  },
  luca: {
    build: globe, style: 'round', accent: '#ffcf5c', sky: ['#081636', '#2c62b8', '#ffd98a'], sun: '#fff6e0', sunAt: [-5, 9, 6],
    key: 5, corner: 24, lens: { cut: 0, corner: 400, rim: 28, w: 1.14, h: 1.06, wobble: 1.2 }, size: 0.98, height: 3,
    water: { kind: 5, deep: '#0c2350', glow: '#ffcb4d' }, photo: { at: [-2.2, 0, -1.1], height: 2.4 },
  },
  teo: {
    build: garden, style: 'soft', accent: '#b8d8a8', sky: ['#8fb295', '#c9dcbf', '#fbf3dc'], sun: '#fffaf0', sunAt: [4, 9, 6],
    key: 2, corner: 40, lens: { cut: 0, corner: 400, rim: 36, w: 1.14, h: 1.1, wobble: 4 }, size: 0.98, height: 3,
    water: { kind: 1, deep: '#48755c', glow: '#e4f3cf' }, photo: { at: [-1.6, 0, -1.2], height: 2.5 },
  },
  tudor: {
    build: organ, style: 'soft', accent: '#e8cd86', sky: ['#5f8a72', '#b5cfae', '#fbf0cc'], sun: '#fff8e6', sunAt: [-4, 9, 6],
    key: 2, corner: 34, lens: { cut: 0, corner: 300, rim: 34, w: 1.14, h: 1.08, wobble: 2.6 }, size: 0.98, height: 3,
    water: { kind: 6, deep: '#3f6650', glow: '#ffe6a0' }, photo: { at: [0, 0, -1.2], height: 2.4 },
  },
  cezar: {
    build: glasshouse, style: 'cut', accent: '#ffb391', sky: ['#4a6fd0', '#f2b49a', '#e2f0cf'], sun: '#fffaf0', sunAt: [5, 9, 6],
    key: 2, corner: 30, lens: { cut: 0, corner: 160, rim: 32, w: 1.12, h: 1.08, wobble: 2 }, size: 0.98, height: 3,
    water: { kind: 6, deep: '#3d7a63', glow: '#ffc0a0' }, photo: { at: [-0.4, 0, -1], height: 2.3 },
  },
  radu: {
    build: clockwork, style: 'round', accent: '#ffb27a', sky: ['#0c1c2b', '#3d7198', '#ffcfa3'], sun: '#f6fbff', sunAt: [-4, 9, 6],
    key: 4, corner: 24, lens: { cut: 0, corner: 400, rim: 28, w: 1.12, h: 1.08, wobble: 0.6 }, size: 0.96, height: 3,
    water: { kind: 7, deep: '#123047', glow: '#ff9a5c' }, photo: { at: [-1.6, 0, -1.2], height: 2.4 },
  },
  dinu: {
    build: classroom, style: 'cut', accent: '#ffd23f', sky: ['#2a59d6', '#9cc0f2', '#fff0c8'], sun: '#fffaf0', sunAt: [4, 9, 6],
    key: 2, corner: 16, lens: { cut: 0, corner: 60, rim: 24, w: 1.12, h: 1.04, wobble: 0.6 }, size: 0.96, height: 3,
    water: { kind: 4, deep: '#1d3f9c', glow: '#ffd23f' }, photo: { at: [0, 0, -1.1], height: 2.3 },
  },
}

/**
 * The map has three depths: all regions, one region, one island. A creator belongs to
 * the region named in creators.mjs and takes the next free place there. `at` and `tall`
 * are the centres on wide and narrow screens.
 */
export const REGIONS = [
  { id: 'stage', name: 'Festivals & film', note: 'Stages, screens and sponsors', at: [-46, -18], tall: [0, -44] },
  { id: 'sound', name: 'Music', note: 'Artists, producers and labels', at: [0, 25], tall: [0, 0] },
  { id: 'build', name: 'Apps & tech', note: 'Founders, makers and teachers', at: [46, -18], tall: [0, 44] },
]
const PLACES = {
  at: [[[0, 0]], [[-9.4, 1.6], [9.4, -1.6]], [[-15, 1.6], [0.6, -3], [15.4, 2.4]], [[-10, -8.5], [10.5, -9.5], [-10.5, 10], [10, 9]], [[-18, -5.5], [0, -11], [18, -6], [-9.8, 11], [9.8, 11]]],
  tall: [[[0, 0]], [[-5.6, -6.2], [5.6, 5.4]], [[-6, -10], [6, 0], [-6, 10]], [[-6.6, -11], [6.6, -6], [-6.6, 4], [6.6, 9]], [[-6.8, -13.5], [6.8, -9.5], [-6.8, 0], [6.8, 4], [-6.8, 13.5]]],
}
/** Where the nth of `count` islands stands. Larger regions continue outward in a spiral. */
export function place(region, n, count, narrow) {
  const [x, z] = narrow ? region.tall : region.at
  const spots = PLACES[narrow ? 'tall' : 'at'][count - 1]
  const [dx, dz] = spots ? spots[n] : [Math.cos(n * 2.4) * 9.5 * Math.sqrt(n), Math.sin(n * 2.4) * 8 * Math.sqrt(n)]
  return [x + dx, z + dz]
}
