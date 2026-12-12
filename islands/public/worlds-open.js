import * as THREE from './vendor/three.js'
import { TAU, canvasTexture, dice, lerp } from './kit.js'
import { circle, cut, diorama, duo, model, set, stack } from './craft.js'
import { board, bow, card, fill, flat, ground, hand, herb, line, range, rect, shape, spot, star, turned } from './parts.js'

/** Out of doors: a bench, a trail of scent, a rink, a court and a windy beach. */

/** Corvin: one bench, ten minutes, and everything that lands on it. */
function park() {
  const [G, L, W, K, R] = ['#3f6b3a', '#a9c25d', '#f3ecd2', '#20281f', '#c8553a']
  const bird = (body, belly, beak = '#f0a63a') => {
    const wing = model([['poly', [[[0, 0.1], [0.5, 0.2], [0.95, -0.12], [0.35, -0.22]], 0.06], K, [0, 0, 0]]])
    const m = set(model([
      ['ball', [0.46, 12], body, [0, 0.62, 0], [0, 0, 0.25], [1.25, 0.9, 0.8]], ['ball', [0.36, 10], belly, [-0.14, 0.52, 0.12], [0, 0, 0.25], [1.1, 0.8, 0.7]], ['ball', [0.3, 12], body, [-0.48, 1.02, 0]], ['cone', [0.09, 0.34, 6], beak, [-0.86, 1, 0], [0, 0, Math.PI / 2]],
      ['ball', [0.05, 6], '#ffffff', [-0.58, 1.1, 0.25]], ['poly', [[[0, 0], [0.75, 0.14], [0.75, -0.1]], 0.08], body, [0.42, 0.72, 0]], ...[-0.06, 0.12].map(x => ['tube', [0.025, 0.025, 0.3, 5], beak, [x, 0.14, 0]]),
    ]), [wing, -0.15, 0.7, 0.4])
    m.userData.wing = wing
    return m
  }
  const birds = [bird('#2a2f38', '#4a5260'), bird('#b5623a', '#f0c79a'), bird('#4f84b8', '#f4e08a'), bird('#7a6248', '#dcc9a4', '#5a4a3a')]
  const bench = set(model([
    ...range(3, i => ['box', [4.6, 0.12, 0.34], '#b5743c', [0, 1.2, -0.4 + i * 0.4]]), ...range(3, i => ['box', [4.6, 0.32, 0.1], i % 2 ? '#a3642f' : '#b5743c', [0, 1.65 + i * 0.4, -0.72 - i * 0.07], [-0.15, 0, 0]]),
    ...[-1.9, 1.9].flatMap(x => [['box', [0.16, 1.2, 0.16], K, [x, 0.6, 0.35]], ['box', [0.16, 2.7, 0.16], K, [x, 1.35, -0.78]], ['box', [0.16, 0.14, 1.3], K, [x, 1.1, -0.2]], ['pipe', [[[x, 1.2, 0.4], [x, 1.8, 0.4], [x, 1.85, -0.7]], 0.07, 14, 6], K]]),
  ]), [birds[0], -1.3, 2.72, -0.85], [birds[1], 1.2, 1.26, 0])
  birds[0].scale.setScalar(0.9)
  birds[1].scale.setScalar(0.75)
  const trunk = model([
    ['pipe', [[[0, 0, 0], [0.15, 1.6, 0], [-0.1, 3, 0], [0, 4.2, 0]], 0.36, 16, 9], '#6a4a30'], ['pipe', [[[0, 2.2, 0], [1, 2.9, 0.1], [2.1, 3, 0.2]], 0.17, 12, 7], '#6a4a30'], ['pipe', [[[0, 2.9, 0], [-0.9, 3.6, 0.1], [-1.3, 4.2, 0.1]], 0.14, 12, 7], '#6a4a30'],
    ...range(11, i => ['ball', [0.85 + (i % 3) * 0.16, 9], [G, L, '#5f8a42'][i % 3], [Math.cos(i * 2.4) * (0.5 + (i % 4) * 0.36), 4.4 + Math.sin(i * 1.7) * 0.7, Math.sin(i * 2.4) * 0.6]]), ['tube', [0.2, 0.2, 0.06, 12], K, [0.05, 1.8, 0.35], [Math.PI / 2, 0, 0]],
  ])
  const tree = set(trunk, [birds[2], 1.7, 3.14, 0.2])
  birds[2].scale.setScalar(0.8)
  const lampPost = model([['tube', [0.08, 0.14, 4.2, 8], K, [0, 2.1, 0]], ['tube', [0.3, 0.4, 0.24, 10], K, [0, 0.12, 0]], ['tube', [0.34, 0.2, 0.66, 6], '*#ffe9a0', [0, 4.45, 0]], ['cone', [0.5, 0.36, 6], K, [0, 4.95, 0]]])
  const drops = model(range(16, i => ['ball', [0.07, 6], '*#c9ecff', [Math.cos(i * 0.785) * (0.25 + (i % 2) * 0.3), 0.4 + (i % 2 ? -0.16 : 0.12), Math.sin(i * 0.785) * (0.25 + (i % 2) * 0.3)]]))
  const fountain = set(model([...turned([[1.3, 0], [1.4, 0.5]], '#b8b5a2', [0, 0, 0], 12), ['tube', [1.2, 1.2, 0.03, 20], '#6fb4cf', [0, 0.5, 0]], ...turned([[0.2, 0.5], [0.16, 1.2], [0.62, 1.4]], '#d3d0bd'), ['tube', [0.52, 0.52, 0.03, 16], '#6fb4cf', [0, 1.41, 0]]]), [drops, 0, 1.6, 0], [birds[3], 1.15, 0.5, 0.3])
  birds[3].scale.setScalar(0.6)
  // His map: every line of five is a species he has already counted.
  const tally = board(2.6, 1.9, (c, w, h) => {
    c.fillStyle = '#f7efd4'
    c.fillRect(0, 0, w, h)
    for (let i = 1; i < 4; i++) line(c, [[i * 160, 0], [i * 160, h]], '#ddd0a6', 4)
    ;[[K, 5], ['#b5623a', 4], ['#4f84b8', 2]].forEach(([color, n], y) => {
      const v = 90 + y * 135
      shape(c, [[40, v], [90, v - 40], [150, v - 10], [190, v - 46], [178, v + 20], [100, v + 42]], color)
      for (let i = 0; i < Math.min(4, n); i++) line(c, [[260 + i * 46, v - 46], [254 + i * 46, v + 42]], K, 10)
      if (n > 4) line(c, [[236, v + 30], [430, v - 36]], R, 10)
    })
  }, R)
  return diorama([
    [tree, -4.1, 0, -3.1, 1.02],
    [duo('parrot', ['#20281f', '#5f8a42', '#f3e9b8']), 4.9, 0, -3.8, 3.6, { sway: 0.03, pace: 0.7 }],
    [lampPost, 2.9, 0, -3.5, 1.02],
    [bench, -0.2, 0, -2.6, 1.02],
    [fountain, 4.1, 0, -1.9, 0.85],
    [tally, -3.7, 0, -1.3, 0.8, { turn: 0.25 }],
  ], group => stack(group, circle(6, 120, a => Math.sin(a * 4 + 0.6) * 0.34 + Math.sin(a * 7) * 0.1), card(L, G, R, K), ground((c, w) => {
    fill(c, w, '#8fb04c')
    const r = dice(27)
    c.lineCap = c.lineJoin = 'round'
    const walks = [[[0, 520], [330, 590], [620, 560], [1024, 700]], [[560, 1024], [590, 780], [620, 560]], [[620, 560], [760, 400], [800, 200]]]
    for (const p of walks) line(c, p, '#6f8f3a', 108)
    for (const p of walks) line(c, p, '#ead9ac', 92)
    c.lineCap = c.lineJoin = 'miter'
    for (let i = 0; i < 420; i++) {
      const [x, y] = [r(w), r(w)]
      line(c, [[x, y], [x + r(-5, 5), y - r(8, 18)]], i % 3 ? 'rgba(50,86,40,.5)' : 'rgba(224,232,140,.6)', 3)
    }
    for (let i = 0; i < 46; i++) spot(c, r(w), r(w), r(4, 8), [W, '#f0a63a', '#e07a6a'][i % 3])
  })), t => {
    birds.forEach((b, i) => {
      const hop = Math.max(0, Math.sin(t * 2.2 + i * 1.9) - 0.75) * 4
      b.userData.y ??= b.position.y
      b.position.y = b.userData.y + hop * 0.22
      b.userData.wing.rotation.x = -hop * 1.1
      b.rotation.y = (i % 2 ? Math.PI : 0) + Math.sin(Math.floor(t * 1.3 + i) * 2.7) * 0.35
    })
    drops.position.y = 1.6 + Math.sin(t * 5) * 0.08
    drops.rotation.y = t * 1.2
  })
}

/** Petru: the camera stays at nose height. */
function scent() {
  const [Y, B, R, W, K] = ['#ffc23d', '#8a5230', '#e8503a', '#fff3da', '#2c1a14']
  const lobe = (x, y, a, b) => bow(1.9, a, b, 16, x, y)
  const points = [...lobe(4.5, 3.1, 2.52, -1.304), ...lobe(4.5, -3.1, 1.304, -2.52), ...lobe(-4.5, -3.1, -0.62, -4.446), ...lobe(-4.5, 3.1, 4.446, 0.62)]
  const ear = s => model([['slab', [0.5, 1.15, 0.22, 0.12], '#5f3620', [0, -0.5, 0]], ['ball', [0.1, 6], '#5f3620', [0, 0, 0]]].map(p => [...p, [0, 0, s * 0.1]].slice(0, 5)))
  const ears = [ear(-1), ear(1)]
  const nose = model([['ball', [0.3, 14], K, [0, 0, 0], [0, 0, 0], [1.2, 0.85, 0.8]], ['ball', [0.07, 8], W, [-0.1, 0.12, 0.2]]])
  const head = set(model([
    ['ball', [1, 16], B, [0, 0, 0], [0, 0, 0], [1, 0.92, 0.9]], ['ball', [0.62, 14], W, [0, -0.3, 0.75], [0, 0, 0], [1, 0.75, 1]], ['box', [0.34, 1, 0.2], W, [0, 0.35, 0.78], [-0.5, 0, 0]],
    ...[-1, 1].flatMap(s => [['ball', [0.16, 10], W, [s * 0.42, 0.18, 0.78]], ['ball', [0.1, 8], K, [s * 0.4, 0.14, 0.9]]]), ['slab', [0.4, 0.5, 0.16, 0.08], R, [0.1, -0.78, 1.05], [0.3, 0, 0]],
  ]), [nose, 0, -0.12, 1.35], [ears[0], -0.92, 0.42, 0.05], [ears[1], 0.92, 0.42, 0.05])
  const tail = model([['pipe', [[[0, 0, 0], [0.3, 0.6, -0.1], [0.2, 1.3, -0.1]], 0.15, 12, 8], B], ['ball', [0.17, 8], W, [0.2, 1.34, -0.1]]])
  const dog = set(model([
    ['ball', [1.15, 16], B, [0.8, 1.75, -0.7], [0, 0, 0], [1.5, 0.95, 0.9]], ['ball', [0.6, 12], W, [1, 1.2, -0.6], [0, 0, 0], [1.6, 0.6, 1]], ...[[-0.2, 0], [0.3, -1.2], [1.7, 0], [2.1, -1.2]].flatMap(([x, z]) => [['tube', [0.25, 0.22, 1.5, 10], B, [x, 0.8, z]], ['ball', [0.3, 10], W, [x - 0.06, 0.18, z + 0.08], [0, 0, 0], [1.1, 0.65, 1.2]]]),
    ['ring', [0.74, 0.11, 18], R, [-0.35, 2.15, -0.3], [0, 1.2, 0.3]], ['tube', [0.2, 0.2, 0.08, 12], Y, [-0.6, 1.5, 0.3], [Math.PI / 2, 0, 0]],
  ]), [head, -0.9, 2.5, 0.1], [tail, 2.3, 2.2, -0.7])
  const cardboard = ['#d3a064', '#c08a4c', '#e0b47c']
  const maze = model([[-1.8, 0, 0.1, 2.2], [1.8, -0.3, 0.1, 1.6], [0, -1.1, 3.6, 0.1], [-0.7, -0.3, 0.1, 1.5], [0.6, 0.3, 0.1, 1.5], [1.2, 0.5, 1.2, 0.1]].flatMap(([x, z, w, d], i) => [['box', [w, 1, d], cardboard[i % 3], [x, 0.5, z]], ['box', [Math.min(w, 0.5) + 0.02, 0.18, Math.min(d, 0.5) + 0.02], W, [x, 0.76, z]]]))
  const kennel = model([
    ['box', [2.3, 2, 1.8], R, [0, 1, 0]], ...range(4, i => ['box', [2.34, 0.05, 1.84], '#b53424', [0, 0.4 + i * 0.45, 0]]), ['poly', [[[-0.55, 0], [0.55, 0], ...bow(0.55, 0, Math.PI, 10, 0, 1)], 0.1], K, [0, 0, 0.91]],
    ['poly', [[[-1.5, 1.9], [1.5, 1.9], [0, 3.3]], 2], '#3b7f8f'], ['poly', [[[-1.05, 2], [1.05, 2], [0, 3]], 0.06], W, [0, 0, 1.02]], ['slab', [0.9, 0.3, 0.12, 0.06], Y, [0, 2.3, 1.08]],
  ])
  const towel = model([['slab', [1.9, 1.1, 0.16, 0.16], '#58b3c2', [0, 0.1, 0], [flat, 0, 0]], ...range(3, i => ['slab', [0.46, 0.6, 0.1, 0.2], i % 2 ? Y : W, [(i - 1) * 0.58, 0.22, 0.05], [flat, 0, 0]])])
  const puffs = range(5, i => model([['ball', [0.16 - i * 0.015, 8], i % 2 ? W : Y]]))
  const trail = new THREE.Group().add(...puffs)
  return diorama([
    [kennel, -4.1, 0, -3.1, 1.08, { turn: 0.2 }],
    [dog, 0.2, 0, -2.5, 1.12, { turn: 0.08 }],
    [duo('horse', [K, '#b8743f', W]), 4.9, 0, -3.6, 3.2, { sway: 0.03, turn: -0.15 }],
    [maze, 4.2, 0, -1.9, 0.72, { turn: -0.15 }],
    [towel, -3.5, 0, -1.2, 0.9, { turn: 0.2 }],
    [trail, 0, 0.35, -1.1, 1],
  ], group => stack(group, points, card(Y, R, '#58b3c2', K), ground((c, w) => {
    fill(c, w, '#f2b54a')
    for (let y = 0; y < 13; y++) {
      c.fillStyle = y % 2 ? '#eba93a' : '#f7c05c'
      c.fillRect(0, y * 80, w, 77)
      for (let x = 0; x < 4; x++) line(c, [[((x * 290 + y * 130) % w), y * 80], [((x * 290 + y * 130) % w), y * 80 + 77]], '#c98428', 4)
    }
    // A zigzag trail through the hall, followed by one wet dog.
    const way = [[150, 830], [330, 600], [500, 820], [680, 580], [880, 800]]
    line(c, way, '#e8503a', 12, [4, 30])
    way.slice(1).forEach(([x, y], i) => range(4, k => {
      const [u, v] = way[i]
      const a = Math.atan2(y - v, x - u)
      const [px, py] = [lerp(u, x, (k + 0.5) / 4) + Math.sin(a) * (k % 2 ? 26 : -26), lerp(v, y, (k + 0.5) / 4) - Math.cos(a) * (k % 2 ? 26 : -26)]
      spot(c, px, py, 15, '#8a5230', 13)
      for (let j = 0; j < 4; j++) spot(c, px + Math.cos(a - 0.9 + j * 0.6) * 24, py + Math.sin(a - 0.9 + j * 0.6) * 24, 6.5, '#8a5230')
    }))
  })), t => {
    tail.rotation.z = Math.sin(t * 9) * 0.4
    const sniff = Math.max(0, Math.sin(t * 0.8))
    head.position.y = 2.5 - sniff * 0.35
    head.rotation.set(sniff * 0.3, Math.sin(t * 0.8) * 0.16, Math.sin(t * 0.5) * 0.07)
    nose.scale.setScalar(1 + Math.max(0, Math.sin(t * 11)) * 0.1 * sniff)
    ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (0.16 + Math.sin(t * 2) * 0.06) })
    puffs.forEach((p, i) => {
      const k = (t * 0.3 + i / 5) % 1
      p.position.set(lerp(-2.4, -0.9, k), Math.sin(k * 9) * 0.2 + k * 0.9, 0)
      p.scale.setScalar(Math.sin(k * Math.PI) + 0.01)
    })
  })
}

/** Sabina: eight wheels and a piece of chalk, seen from above. */
function rink() {
  const [P, C, I, W, V] = ['#ff3f9a', '#3fe0e6', '#241a3e', '#fff2fa', '#7d4be0']
  const oval = [...bow(4.7, -Math.PI / 2, Math.PI / 2, 24, 1.8, 0), ...bow(4.7, Math.PI / 2, Math.PI * 1.5, 24, -1.8, 0)]
  const wheels = range(4, i => [model([['tube', [0.46, 0.46, 0.42, 16], C, [0, 0, 0], [Math.PI / 2, 0, 0]], ['tube', [0.2, 0.2, 0.46, 12], W, [0, 0, 0], [Math.PI / 2, 0, 0]], ['box', [0.12, 0.7, 0.45], '#2aa8b8', [0, 0, 0]]]), i % 2 ? 1.15 : -0.95, 0.46, i < 2 ? 0.45 : -0.45])
  const skate = set(model([
    ['poly', [[[-1.4, 1.3], [1.75, 1.3], [1.85, 1.75], [1.4, 2.15], [0.4, 2.45], [0.1, 3], [0.1, 4.3], [-1.45, 4.5]], 1], P], ['box', [3.5, 0.26, 1.15], W, [0.15, 1.22, 0]], ['box', [3, 0.2, 0.6], I, [0.1, 0.98, 0]],
    ['poly', [[[-1.5, 4], [0.14, 3.85], [0.16, 4.4], [-1.52, 4.6]], 1.1], V], ...range(5, i => ['box', [0.75, 0.12, 1.08], W, [-0.1 + (i < 2 ? i * -0.08 + 0.45 : -0.1), 2.35 + i * 0.36, 0], [0, 0, i < 2 ? -0.35 : 0]]),
    ['poly', [star(0.48), 0.06], '#ffe04a', [-0.75, 2.4, 0.52]], ['tube', [0.28, 0.34, 0.4, 12], '#ffe04a', [1.75, 0.85, 0], [0, 0, 0.5]], ...[-0.95, 1.15].map(x => ['box', [0.18, 0.4, 1.2], '#8f9ab0', [x, 0.62, 0]]),
  ]), ...wheels)
  const cones = model(range(5, i => [['cone', [0.34, 0.95, 14], i % 2 ? C : '#ff8a2e', [i * 0.95 - 1.9, 0.55, (i % 2) * 0.25]], ['box', [0.76, 0.1, 0.76], I, [i * 0.95 - 1.9, 0.05, (i % 2) * 0.25]], ['tube', [0.16, 0.22, 0.2, 14], W, [i * 0.95 - 1.9, 0.62, (i % 2) * 0.25]]]).flat())
  const globe = model([['ball', [0.85, 14], '#b9a6ff'], ...range(34, i => { const y = 1 - (i / 33) * 2; const r = Math.sqrt(1 - y * y); return ['box', [0.2, 0.2, 0.05], i % 3 ? '*#ffd1ec' : '*#a8f6ff', [Math.cos(i * 2.4) * r * 0.86, y * 0.86, Math.sin(i * 2.4) * r * 0.86], [0, Math.PI / 2 - i * 2.4, 0]] }), ['tube', [0.04, 0.04, 0.9, 6], I, [0, 1.2, 0]]])
  const wall = model([
    ['box', [9.4, 2.3, 0.2], V, [0, 1.15, 0]], ['box', [9.6, 0.2, 0.36], C, [0, 2.35, 0]], ...range(5, i => ['poly', [star(i % 2 ? 0.45 : 0.7), 0.06], i % 2 ? '#ffe04a' : W, [(i - 2) * 1.9, 1.2, 0.13], [0, 0, i * 0.3]]),
    ...[-4.3, 4.3].flatMap(x => [['tube', [0.1, 0.14, 5, 8], I, [x, 2.5, -0.15]], ['box', [1.3, 0.6, 0.3], I, [x, 5, 0]], ...[-0.35, 0.35].map(d => ['ball', [0.2, 10], '*#fff3c4', [x + d, 5, 0.15]])]),
  ])
  const chalk = model([['#ffffff', 0], ['#ff8ac0', 0.5], ['#8af0f4', 1]].map(([color, x], i) => ['tube', [0.16, 0.2, 1.5 - i * 0.3, 10], color, [x, (1.5 - i * 0.3) / 2, 0], [0, 0, (i - 1) * -0.12]]))
  return diorama([
    [wall, 0, 0, -4, 1],
    [globe, 3.3, 4.5, -3.2, 0.95, { drift: 0.12 }],
    [skate, -0.6, 0, -2.5, 1.12],
    [cones, 3.4, 0, -1.4, 0.82],
    [chalk, -4.9, 0, -1.5, 0.95],
  ], group => stack(group, oval, card('#4a3a72', P, C, I), ground((c, w) => {
    fill(c, w, '#43346a')
    const r = dice(51)
    for (let i = 0; i < 1500; i++) spot(c, r(w), r(w), r(1, 2.6), 'rgba(255,255,255,.14)')
    // Wheel tracks: a pair of loops around three stars.
    for (const [off, color] of [[0, '#ff8ac0'], [17, '#ff8ac0'], [60, '#8af0f4'], [77, '#8af0f4']]) {
      c.beginPath()
      for (let i = 0; i <= 160; i++) {
        const a = (i / 160) * TAU
        c.lineTo(w / 2 + Math.sin(a) * (390 - off), 620 + Math.sin(a * 2) * (200 - off * 0.6))
      }
      c.strokeStyle = color
      c.lineWidth = 7
      c.stroke()
    }
    for (const [x, y, s] of [[290, 620, 56], [512, 790, 46], [734, 620, 56]]) {
      c.beginPath()
      star(s, 0.45, 5, x, -y).forEach(([u, v]) => c.lineTo(u, -v))
      c.closePath()
      c.strokeStyle = '#fff6fb'
      c.lineWidth = 10
      c.stroke()
    }
  })), t => {
    const roll = Math.sin(t * 0.9)
    skate.position.x = roll * 1
    skate.rotation.z = Math.cos(t * 0.9) * -0.05
    wheels.forEach(([m]) => { m.rotation.z = -roll / 0.46 })
    globe.rotation.y = t * 0.6
  })
}

/** Alin: the rope keeps turning and the count never stops. */
function court() {
  const [O, B, Y, W, K] = ['#ff6b2c', '#1f57d6', '#ffe04a', '#f4f7ff', '#0f1c42']
  const rope = model([['pipe', [[[-3.3, 0, 0], [-2.5, 1.2, 0], [-1.2, 1.95, 0], [0, 2.15, 0], [1.2, 1.95, 0], [2.5, 1.2, 0], [3.3, 0, 0]], 0.085, 60, 8], Y], ...range(11, i => { const a = (i / 10) * 2 - 1; return ['ball', [0.15, 8], i % 2 ? W : O, [a * 2.5, 2.15 * (1 - a * a * 0.47), 0]] })])
  const post = s => model([['tube', [0.16, 0.2, 2.5, 10], B, [0, 1.25, 0]], ['tube', [0.6, 0.7, 0.24, 8], K, [0, 0.12, 0]], ['tube', [0.2, 0.2, 0.9, 10], O, [-s * 0.3, 2.4, 0], [0, 0, flat]], ['ball', [0.26, 12], W, [0, 2.4, 0]]])
  const shoe = color => model([
    ['poly', [[[-0.8, 0.22], [0.95, 0.22], [1, 0.5], [0.7, 0.72], [0.15, 0.86], [-0.1, 1.3], [-0.78, 1.3]], 0.62], color], ['box', [1.85, 0.24, 0.72], W, [0.06, 0.12, 0]], ['poly', [[[-0.1, 0.3], [0.2, 0.3], [-0.2, 1], [-0.45, 1]], 0.66], Y],
    ...range(3, i => ['box', [0.26, 0.07, 0.66], W, [0.4 - i * 0.2, 0.82 + i * 0.12, 0], [0, 0, -0.4]]), ['ring', [0.3, 0.08, 14], K, [-0.45, 1.3, 0], [flat, 0, 0]],
  ])
  const shoes = [shoe(O), shoe(O)]
  const jump = set(rope, [shoes[0], -0.35, 0, 0.35], [shoes[1], 0.4, 0, -0.35])
  rope.position.set(0, 2.4, 0)
  const digits = canvasTexture(1024, 256, (c, w, h) => {
    c.fillStyle = K
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ffe04a'
    c.font = '900 250px Archivo'
    c.textAlign = 'center'
    for (let i = 0; i < 4; i++) c.fillText(i + 1, 128 + i * 256, 218)
  })
  digits.repeat.set(0.25, 1)
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: digits }))
  const score = set(model([['box', [2.7, 2.7, 0.3], O, [0, 3.9, 0]], ...[-0.9, 0.9].map(x => ['box', [0.18, 2.6, 0.18], K, [x, 1.3, -0.1]]), ...range(4, i => ['ball', [0.09, 8], '*#fff3c4', [i * 0.7 - 1.05, 5.36, 0.1]])]), [face, 0, 3.9, 0.17])
  const tape = model([['ring', [0.62, 0.26, 24], Y, [0, 0.86, 0]], ['box', [2.4, 0.03, 0.5], Y, [1.2, 0.02, 0]]])
  const steps = cut(420, 520, (c, w, h) => {
    c.fillStyle = W
    c.fillRect(30, 30, w - 60, h - 60)
    const foot = (x, y, color) => { spot(c, x, y, 22, color, 40); spot(c, x, y + 62, 17, color, 20) }
    foot(120, 130, O)
    foot(180, 130, B)
    foot(260, 210, O)
    foot(330, 160, B)
    line(c, [[60, 300], [w - 60, 300]], '#e0b800', 18)
    hand(c, '1 2 3 4', 78, 430, 92, K, 270)
  }, { edge: B, rim: 8 })
  return diorama([
    [score, 3.5, 0, -3.9, 0.96, { turn: -0.12 }],
    [duo('player', [K, B, '#ffd9a0']), -4.4, 0, -3.8, 4.2, { sway: 0.02, turn: 0.12 }],
    [post(1), -3.7, 0, -2.4, 1],
    [post(-1), 3.7, 0, -2.4, 1],
    [jump, 0, 0, -2.4, 1],
    [tape, -5.1, 0, -1.3, 0.72],
    [steps, 5.1, 0, -1.4, 2, { turn: -0.25, sway: 0.03 }],
  ], group => stack(group, rect(6.1, 4.8, 1.9), card(O, B, Y, K), ground((c, w) => {
    fill(c, w, '#f0662c')
    c.fillStyle = '#2a63e0'
    c.fillRect(150, 250, w - 300, w - 440)
    c.strokeStyle = W
    c.lineWidth = 12
    c.strokeRect(150, 250, w - 300, w - 440)
    c.beginPath()
    c.arc(w / 2, 590, 130, 0, TAU)
    c.stroke()
    c.fillStyle = Y
    c.fillRect(60, 574, w - 120, 32)
    for (let i = 0; i < 24; i++) line(c, [[80 + i * 38, 574], [70 + i * 38, 606]], 'rgba(120,90,0,.28)', 3)
    range(8, i => {
      const x = 215 + i * 85
      const y = i % 2 ? 520 : 680
      spot(c, x, y, 15, W, 27)
      spot(c, x, y + 41, 11, W, 13)
    })
  })), t => {
    const a = t * 4.4
    rope.rotation.x = a
    // The rope is lowest when it points down. The shoes leave the ground just then.
    const up = Math.max(0, Math.cos(a + Math.PI)) ** 1.5
    shoes.forEach((s, i) => {
      s.position.y = up * 0.85
      s.rotation.z = up * (i ? -0.16 : 0.12)
    })
    digits.offset.x = (Math.floor(a / TAU) % 4) / 4
  })
}

/** Felix: the same frame three times, with three different tails. */
function windyBeach() {
  const [T, R, Y, S, N] = ['#1fa7b8', '#f0504a', '#ffd04a', '#f4dca8', '#123a5a']
  const flyer = (outline, colors, n, side) => {
    const body = model([
      ['poly', [outline, 0.06], colors[0]], ['poly', [outline.filter(([x]) => x >= 0), 0.08], colors[1]],
      ['box', [0.07, 2.4, 0.12], N, [0, -0.2, 0]], ['box', [1.9, 0.07, 0.12], N, [0, 0.35, 0]],
    ])
    const links = []
    let grip = body
    range(n, i => {
      const link = model(side
        ? [['box', [0.06, 0.46, 0.04], N, [0, -0.22, 0]], ['poly', [[[0, 0], [0.34, 0.18], [0.34, -0.18]], 0.05], colors[i % 2], [0, -0.3, 0]], ['poly', [[[0, 0], [-0.34, 0.18], [-0.34, -0.18]], 0.05], colors[i % 2], [0, -0.3, 0]]]
        : [['box', [0.26, 0.48, 0.05], i % 2 ? colors[0] : colors[2], [0, -0.23, 0]]])
      link.position.y = i ? -0.45 : -1.4
      grip.add(link)
      links.push((grip = link))
    })
    body.userData.links = links
    return body
  }
  const diamond = [[0, 1.2], [0.95, 0.35], [0, -1.4], [-0.95, 0.35]]
  const swallow = [[0, 1.1], [0.5, 0.6], [1.7, 0.8], [0.6, -0.1], [0.5, -1.3], [0, -0.7], [-0.5, -1.3], [-0.6, -0.1], [-1.7, 0.8], [-0.5, 0.6]]
  const kites = [flyer(diamond, [R, Y, '#ffffff'], 6, true), flyer(swallow, [N, '#2f6a9a', Y], 5, false), flyer(diamond, ['#ff8a3a', '#ffffff', R], 7, false)]
  const reel = model([['tube', [0.5, 0.5, 1.1, 14], Y, [0, 0.95, 0], [0, 0, flat]], ...[-1, 1].flatMap(s => [['tube', [0.85, 0.85, 0.14, 18], R, [s * 0.62, 0.95, 0], [0, 0, flat]], ['tube', [0.12, 0.12, 0.6, 8], N, [s * 0.95, 0.95, 0], [0, 0, flat]]]), ...range(5, i => ['ring', [0.51, 0.03, 18], '#ffffff', [(i - 2) * 0.2, 0.95, 0], [0, Math.PI / 2, 0.1]])])
  const strings = model([[-3.4, 4.5], [0, 3.6], [3.4, 4.6]].map(([x, y]) => ['pipe', [[[-0.2, 0.95, 1.2], [x * 0.4, 1.7, 0.6], [x, y, 0]], 0.022, 20, 4], '#ffffff']))
  const sails = model(range(4, i => { const a = i * TAU / 4; const c = Math.cos(a); const s = Math.sin(a); return ['poly', [[[0, 0], [1.2, 0], [0.75, 0.6]].map(([x, y]) => [x * c - y * s, x * s + y * c]), 0.07], [R, Y, T, '#ffffff'][i]] }))
  const pinwheel = set(model([['tube', [0.07, 0.09, 3, 8], N, [0, 1.5, 0]]]), [set(sails, model([['ball', [0.16, 10], N, [0, 0, 0.1]]])), 0, 3, 0.16])
  const castle = model([
    ['box', [2, 0.9, 1.2], '#e0bd7c', [0, 0.45, 0]], ...[-1, 1].flatMap(s => [['tube', [0.42, 0.5, 1.5, 12], S, [s * 1, 0.75, 0.2]], ...range(4, i => ['box', [0.2, 0.2, 0.2], S, [s * 1 + Math.cos(i * 1.57) * 0.32, 1.58, 0.2 + Math.sin(i * 1.57) * 0.32]])]),
    ['tube', [0.48, 0.56, 2.1, 12], S, [0, 1.05, -0.2]], ['cone', [0.6, 0.8, 12], '#d3a862', [0, 2.5, -0.2]], ['poly', [[[0, 0], [0.6, 0.18], [0, 0.36]], 0.04], R, [0, 2.95, -0.2]], ['poly', [[[-0.24, 0], [0.24, 0], ...bow(0.24, 0, Math.PI, 8, 0, 0.35)], 0.06], '#a8823f', [0, 0, 0.6]],
  ])
  const dune = model([['ball', [1.3, 12], S, [0, 0, 0], [0, 0, 0], [1.5, 0.45, 0.8]], ...herb(-0.5, 0.4, 0.1, ['#7f9f52', '#b9c96a'], 1.7, 9), ...herb(0.7, 0.3, 0.1, ['#9ab85c', '#6a8a48'], 1.2, 7)])
  const sea = () => duo('wave', [N, T, '#f2fbff'])
  return diorama([
    [sea(), -3.2, 0, -4, 2.3, { slide: 0.35, sway: 0 }],
    [sea(), 2.6, 0, -4.15, 2, { slide: -0.35, sway: 0 }],
    [kites[0], -3.4, 4.9, -3, 0.95, { drift: 0.22 }],
    [kites[1], 0, 4.2, -3, 0.9, { drift: 0.28 }],
    [kites[2], 3.4, 5, -3, 0.95, { drift: 0.24 }],
    [strings, 0, 0, -3, 1],
    [reel, -0.2, 0, -1.6, 0.9],
    [pinwheel, 5, 0, -2, 0.95],
    [castle, 3, 0, -1.6, 0.9],
    [dune, -4.7, 0, -1.7, 1],
  ], group => stack(group, circle(6, 140, a => Math.sin(a * 2 + 0.4) * 0.5 + Math.sin(a * 5) * 0.16), [['#f0d296', 0.18, 1], ['#ffffff', 0.08, 1.07], [T, 0.14, 1.04], ['#ffffff', 0.08, 1.06], [R, 0.12, 0.98], [N, 0.24, 0.93]], ground((c, w) => {
    fill(c, w, S)
    const r = dice(33)
    for (let i = 0; i < 1200; i++) spot(c, r(w), r(w), r(1, 2.6), i % 2 ? 'rgba(170,124,62,.4)' : 'rgba(255,255,255,.6)')
    for (let i = 0; i < 11; i++) {
      c.beginPath()
      for (let x = 0; x <= w; x += 16) c.lineTo(x, 190 + i * 84 + Math.sin(x * 0.022 + i) * 11)
      c.strokeStyle = 'rgba(196,150,84,.35)'
      c.lineWidth = 7
      c.stroke()
    }
    // Three flight paths, drawn with a stick: a spiral, a climb and a wobble.
    const path = (n, f, color) => {
      c.beginPath()
      for (let i = 0; i <= n; i++) c.lineTo(...f(i / n))
      c.lineCap = 'round'
      c.strokeStyle = color
      c.lineWidth = 11
      c.stroke()
      c.lineCap = 'butt'
    }
    path(120, k => [270 + Math.cos(k * 17) * k * 130, 650 + Math.sin(k * 17) * k * 120], '#b27a3c')
    path(40, k => [430 + k * 210, 820 - k ** 2 * 300], '#e2574e')
    path(80, k => [670 + k * 260, 730 + Math.sin(k * 20) * 46], '#1c8fa0')
  })), t => {
    kites.forEach((k, i) => {
      k.rotation.z = [0.25, 0, -0.25][i] + Math.sin(t * 1.3 + i * 2) * 0.16
      k.rotation.x = -0.15 + Math.sin(t * 0.9 + i) * 0.1
      k.userData.links.forEach((l, n) => { l.rotation.z = Math.sin(t * 3.2 - n * 0.75 + i) * 0.26 })
    })
    sails.rotation.z = t * 2.6
  })
}

export const OPEN = {
  corvin: {
    build: park, style: 'tear', accent: '#d3e27a', sky: ['#2f4a34', '#86a860', '#f6ebc0'], sun: '#fff8e0', sunAt: [5, 9, 6],
    key: 2, corner: 28, lens: { cut: 0, corner: 300, rim: 30, w: 1.12, h: 1.06, wobble: 2 }, size: 0.98, height: 3,
    water: { kind: 1, deep: '#2c5138', glow: '#d9ec9a' }, photo: { at: [1.9, 0, -1.2], height: 2.2 },
  },
  petru: {
    build: scent, style: 'round', accent: '#ffc95a', sky: ['#5a2a1a', '#e88a3a', '#ffeabf'], sun: '#fff5e0', sunAt: [-4, 9, 6],
    key: 3, corner: 30, lens: { cut: 0, corner: 200, rim: 30, w: 1.14, h: 1.02, wobble: 1.6 }, size: 0.95, height: 3,
    water: { kind: 2, deep: '#7a3416', glow: '#ffbe4d' }, photo: { at: [1.9, 0, -1.2], height: 2.1 },
  },
  sabina: {
    build: rink, style: 'cut', accent: '#ff7abd', sky: ['#160f2e', '#7a2f9e', '#ff7ab8'], sun: '#fff0fa', sunAt: [4, 8, 6],
    key: 8, corner: 22, lens: { cut: 0, corner: 400, rim: 26, w: 1.16, h: 0.98, wobble: 0.8 }, size: 0.95, height: 3,
    water: { kind: 3, deep: '#3a1264', glow: '#ff4da6' }, photo: { at: [-3.1, 0, -1.1], height: 2.1 },
  },
  alin: {
    build: court, style: 'cut', accent: '#ff9a66', sky: ['#0f1c42', '#2f6ae8', '#ffd08a'], sun: '#fff8ea', sunAt: [-5, 9, 6],
    key: 4, corner: 10, lens: { cut: 1, corner: 70, rim: 22, w: 1.12, h: 1.02, wobble: 0.2 }, size: 0.95, height: 3,
    water: { kind: 4, deep: '#12348c', glow: '#ff8a3d' }, photo: { at: [2.8, 0, -1.1], height: 2 },
  },
  felix: {
    build: windyBeach, style: 'round', accent: '#7fe3ea', sky: ['#2f8fc4', '#9fdcea', '#fff0cc'], sun: '#fffaf0', sunAt: [5, 9, 6],
    key: 2, corner: 32, lens: { cut: 0, corner: 260, rim: 32, w: 1.14, h: 1.08, wobble: 3 }, size: 0.96, height: 3,
    water: { kind: 5, deep: '#0f6a80', glow: '#fff0b0' }, photo: { at: [1.3, 0, -1.2], height: 2.1 },
  },
}
