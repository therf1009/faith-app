import * as THREE from './vendor/three.js'
import { TAU, dice, lerp } from './kit.js'
import { art, circle, cut, diorama, duo, model, outline, set, stack } from './craft.js'
import { PAPER, board, bow, card, fill, flat, ground, hand, line, pencil, range, rect, shape, spool, spot, star, turned } from './parts.js'

/** Paper and ink: bindings, pop-up cards, pens, watercolour and graphite. */

/** A page that turns over a fold at x = 0. */
const turnPage = (t, pace = 0.22) => {
  const s = (t * pace) % 1
  return -Math.PI * Math.min(1, Math.max(0, (s - 0.6) * 3.2))
}

/** Ilinca: a binding, opened flat under a glass plate. */
function bindery() {
  const [M, G, B, K] = ['#7a1f3d', '#d8b25c', '#2f5a6a', '#2a1420']
  const page = side => model([
    ['slab', [1.9, 2.8, 0.08, 0.05], '#fbf4e2', [side * 0.98, 0, 0]],
    ...range(7, i => ['box', [i === 6 ? 0.7 : 1.35, 0.06, 0.03], '#b9a58c', [side * (i === 6 ? 0.66 : 0.98), 1 - i * 0.32, 0.045]]),
  ])
  const turning = page(1)
  const book = set(
    model([
      ['slab', [4.3, 3.2, 0.14, 0.14], M, [0, 0, -0.16]], ...[-1, 1].map(s => ['box', [0.18, 3.1, 0.2], G, [s * 2, 0, -0.15]]),
      // The stitch path of the open spine.
      ...range(5, i => ['ring', [0.16, 0.04, 12], '#d8412f', [0, 1.1 - i * 0.55, 0.06]]),
    ]),
    page(-1), page(1), [turning, 0, 0, 0.03])
  const roll = dice(27)
  let x = -3.5
  const row = model(range(13, i => {
    const [w, h] = [roll(0.34, 0.62), roll(1.9, 2.9)]
    const at = x + w / 2
    x += w + 0.04
    return [
      ['box', [w, h, 1.2], [M, B, G, '#3f7a5c', '#c8553d', '#4a3a6a'][i % 6], [at, h / 2, 0]],
      ...[0.2, 0.75].map(k => ['box', [w + 0.02, 0.08, 1.22], i % 6 === 2 ? M : G, [at, h * k, 0]]),
    ]
  }).flat())
  const plate = model([['box', [3, 0.18, 1.7], K, [0, 0, 0]], ['box', [2.6, 0.1, 1.5], '#8a8f99', [0, -0.14, 0]]])
  const screw = model([['tube', [0.13, 0.13, 1.8, 10], '#a9afb9', [0, 0.9, 0]], ['box', [1.5, 0.14, 0.14], G, [0, 1.8, 0]], ...[-1, 1].map(s => ['ball', [0.18, 10], G, [s * 0.75, 1.8, 0]])])
  const press = set(model([
    ['box', [3.4, 0.36, 2], K, [0, 0.18, 0]], ...[-1.5, 1.5].map(u => ['box', [0.26, 2.9, 0.4], '#4a2a38', [u, 1.6, 0]]), ['box', [3.4, 0.36, 0.5], '#4a2a38', [0, 3, 0]],
    ...range(4, i => ['box', [2.2 - (i % 2) * 0.14, 0.2, 1.4], [B, M, '#3f7a5c', '#c8553d'][i], [0, 0.48 + i * 0.22, 0]]),
  ]), [plate, 0, 1.6, 0], [screw, 0, 1.6, 0])
  const needle = model([['tube', [0.05, 0.02, 2.8, 8], '#d5dae2', [0, 1.4, 0]], ['ring', [0.12, 0.035, 12], '#d5dae2', [0, 2.9, 0], [0, 0, 0], [0.6, 1.5, 1]], ['pipe', [[[0, 2.95, 0], [0.8, 3.1, 0.1], [1.1, 2.1, 0.1], [0.5, 1.2, 0.1], [1.2, 0.3, 0.2]], 0.04, 24, 6], '#d8412f']])
  return diorama([
    [row, 0, 0, -3.9, 1.1],
    [book, -0.7, 2.1, -2.4, 1.12, { turn: 0.08 }],
    [press, 3.9, 0, -2.4, 0.92, { turn: -0.3 }],
    [spool('#d8412f', '#b5301f', G), -4.6, 0, -1.9, 1.05],
    [spool('#f4ecdc', '#dccfae', G), -3.3, 0, -1.3, 0.7],
    [needle, 2, 0, -1.2, 0.85, { turn: -0.2 }],
  ], group => stack(group, [[-6.2, -4.6], [-0.5, -4.9], [0, -4.4], [0.5, -4.9], [6.2, -4.6], [6.2, 4.6], [0.5, 4.9], [0, 4.4], [-0.5, 4.9], [-6.2, 4.6]], card('#c9b8c8', M, G, K), ground((c, w) => {
    // Marbled paper, combed once in each direction.
    fill(c, w, '#f0e2d6')
    const tones = ['#7a1f3d', '#2f5a6a', '#d8b25c', '#f0e2d6', '#b5687a']
    for (let i = 0; i < 64; i++) {
      c.strokeStyle = tones[i % 5]
      c.lineWidth = 11
      c.beginPath()
      for (let u = -20; u <= w + 20; u += 8) c.lineTo(u, i * 17 - 20 + Math.sin(u * 0.052 + i * 0.16) * 24 + Math.abs(Math.sin(u * 0.026)) * 36)
      c.stroke()
    }
    c.fillStyle = 'rgba(240,226,214,.45)'
    c.fillRect(0, 0, w, w)
    line(c, [[w / 2, 0], [w / 2, w]], '#7a1f3d', 10)
    for (let y = 60; y < w; y += 90) line(c, [[w / 2 - 34, y], [w / 2 + 34, y + 30]], '#d8412f', 9)
  })), t => {
    turning.rotation.y = turnPage(t)
    const down = Math.sin(t * 0.6) * 0.5 + 0.5
    plate.position.y = screw.position.y = 1.5 + down * 0.6
    screw.rotation.y = down * 9
  })
}

/** Brina: everything here was flat until the envelope opened. */
function popup() {
  const [P, Y, M, B, K] = ['#ff7fa3', '#ffd95a', '#8fe0c8', '#4a7bea', '#3a2a5e']
  const W = '#ffffff'
  // Nine steps that rise one after the other.
  const steps = range(9, i => {
    const m = model([['box', [0.5, 1, 1.5], i % 2 ? W : '#ece6f6', [0, 0.5, 0]], ['box', [0.52, 0.06, 1.54], P, [0, 1, 0]]])
    return [m, (i - 4) * 0.5, 0, 0]
  })
  const stairs = set(model([['box', [5.2, 0.14, 2.1], Y, [0, 0.07, 0]]]), ...steps)
  const pane = (pts, color, at, turn) => ['poly', [pts, 0.06], color, at, turn]
  const greenhouse = model([
    ...[-1, 1].flatMap(z => [
      pane([[-1.5, 0], [-1.3, 0], [-1.3, 1.6], [1.3, 1.6], [1.3, 0], [1.5, 0], [1.5, 1.8], [0, 3], [-1.5, 1.8]], W, [0, 0, z]), ['box', [0.12, 2.5, 0.08], W, [0, 1.3, z]], ['box', [2.8, 0.1, 0.08], W, [0, 0.9, z]],
    ]),
    ...range(4, i => ['box', [0.08, 0.08, 2], W, [[-1.45, 1.45, 0, -0.75][i], [1.75, 1.75, 2.9, 2.35][i], 0]]),
    ...range(7, i => ['poly', [[[0, 0], [0.3, 0.5], [0, 1.2], [-0.3, 0.5]], 0.05], i % 2 ? '#3fae8a' : M, [-1 + i * 0.34, 0, (i % 3) * 0.4 - 0.4], [0, i * 0.7, (3 - i) * 0.12]]),
    ...range(4, i => ['ball', [0.17, 8], i % 2 ? P : Y, [-0.9 + i * 0.6, 1.2 + (i % 2) * 0.3, 0.3]]),
  ])
  const ribs = range(8, i => {
    const a = (i / 8) * TAU
    const b = ((i + 1) / 8) * TAU
    return ['poly', [[[0, 0], [Math.cos(a) * 1.6, Math.sin(a) * 1.6], [Math.cos(b) * 1.6, Math.sin(b) * 1.6]], 0.05], i % 2 ? W : B]
  })
  const roof = model([...ribs.map(r => [...r, [0, 0, 0], [flat, 0, 0]]), ['cone', [1.5, 0.5, 8], B, [0, 0.25, 0]], ['cone', [0.08, 0.4, 8], K, [0, 0.6, 0]]])
  const umbrella = set(model([['tube', [0.06, 0.06, 2.7, 8], K, [0, 1.5, 0]], ['ring', [0.24, 0.06, 12, Math.PI], K, [-0.24, 0.16, 0], [0, 0, Math.PI]]]), [roof, 0, 2.5, 0])
  const tab = model([['slab', [1.5, 0.66, 0.2, 0.1], K, [0, 0.4, 0]], ['poly', [[[-0.3, 0.3], [0.1, 0.3], [0.1, 0.12], [0.5, 0.42], [0.1, 0.72], [0.1, 0.54], [-0.3, 0.54]], 0.12], Y, [0, 0, 0.04]]])
  const letter = cut(560, 400, (c, w, h) => {
    c.fillStyle = W
    c.fillRect(30, 30, w - 60, h - 60)
    line(c, [[30, 36], [w / 2, 215], [w - 30, 36]], P, 10)
    line(c, [[30, h - 34], [w / 2 - 70, 180]], '#e6dcf2', 7)
    line(c, [[w - 30, h - 34], [w / 2 + 70, 180]], '#e6dcf2', 7)
    spot(c, w / 2, 212, 44, B)
    shape(c, star(24, 0.5, 5, w / 2, 212), Y)
  }, { edge: K, rim: 7 })
  return diorama([
    [stairs, -0.4, 0, -3.5, 1.15, { turn: 0.1 }],
    [greenhouse, 3.9, 0, -2.6, 1, { turn: -0.3 }],
    [umbrella, -4.3, 0, -2.3, 1.15, { turn: 0.2 }],
    [letter, -2, 0, -1.4, 1.9, { sway: 0.03, turn: 0.1 }],
    [tab, 2, 0, -1.2, 1],
  ], group => {
    stack(group, rect(6.1, 4.5), card('#ffc6d6', B, Y, K), ground((c, w) => {
      fill(c, w, '#ffc6d6')
      for (let i = 0; i < 18; i++) shape(c, [[i * 62 - 20, 0], [i * 62 + 8, 0], [i * 62 + 8, w], [i * 62 - 20, w]], 'rgba(255,255,255,.28)')
      // Solid lines are cut, dashed lines are folded.
      line(c, [[0, w * 0.5], [w, w * 0.5]], K, 6, [30, 20])
      for (const x of [250, 512, 774]) line(c, [[x, w * 0.5], [x, w * 0.8]], B, 6, [24, 16])
      c.strokeStyle = K
      c.lineWidth = 6
      for (const x of [250, 512]) c.strokeRect(x, w * 0.5, 262, w * 0.3)
      for (const [x, y, color] of [[120, 620, Y], [900, 720, '#8fe0c8'], [130, 830, B], [890, 560, W]]) shape(c, star(34, 0.5, 5, x, y), color)
    }))
    // The flap of the envelope, opened towards the back.
    const flap = new THREE.Mesh(new THREE.ExtrudeGeometry(outline([[-5.9, 4.4], [5.9, 4.4], [0, 6.9]]), { depth: 0.1, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: '#f49ab5', roughness: 1, envMapIntensity: 0 }))
    flap.rotation.x = flat
    flap.position.y = -0.2
    flap.receiveShadow = true
    group.add(flap)
  }, t => {
    const s = Math.sin(t * 0.6) * 0.5 + 0.5
    steps.forEach(([m], i) => { m.scale.y = Math.max(0.12, (0.35 + i * 0.42) * Math.min(1, Math.max(0, s * 1.9 - i * 0.07))) })
    const open = 0.28 + 0.72 * (Math.sin(t * 0.9 + 1) * 0.5 + 0.5)
    roof.scale.set(open, 1.9 - open * 0.9, open)
    tab.position.x = s * 0.7
  })
}

/** Vlad: the same shopping list, in every ink. */
function penDesk() {
  const [N, I, G, R] = ['#14254d', '#2f55c8', '#d9b45a', '#e0493a']
  const nib = [[-0.34, 1.3], [0.34, 1.3], [0.26, 0.75], [0, 0], [-0.26, 0.75]]
  const pen = model([
    ['poly', [nib, 0.12], G], ['box', [0.03, 0.8, 0.14], N, [0, 0.46, 0]], ['tube', [0.07, 0.07, 0.15, 10], N, [0, 0.9, 0], [Math.PI / 2, 0, 0]],
    ['tube', [0.42, 0.32, 0.6, 14], '#0b1430', [0, 1.55, 0]], ['tube', [0.45, 0.45, 0.12, 14], G, [0, 1.9, 0]], ['tube', [0.4, 0.46, 2.4, 14], I, [0, 3.15, 0]], ['ball', [0.4, 12], I, [0, 4.35, 0], [0, 0, 0], [1, 0.6, 1]],
  ])
  const list = board(3.5, 4.6, (c, w, h) => {
    c.fillStyle = '#fffdf2'
    c.fillRect(0, 0, w, h)
    for (let y = 130; y < h; y += 74) line(c, [[0, y], [w, y]], '#b9cdf0', 4)
    line(c, [[90, 0], [90, h]], R, 4)
    ;['MILK', 'PEARS', 'SOAP', 'ONIONS', 'BREAD', 'TEA', 'INK!'].forEach((word, i) => {
      hand(c, word, 130, 120 + i * 98, 88, [I, '#5a6478', '#2f7a5c', '#7a3a9a', N, '#8a5a2a', R][i])
      if (i < 4) line(c, [[120, 92 + i * 98], [400 - i * 18, 84 + i * 98]], 'rgba(20,37,77,.5)', 6)
    })
  }, N)
  const bottle = model([
    ['box', [1.5, 1.2, 1.2], '#24408f', [0, 0.6, 0]], ['box', [1.1, 0.6, 0.06], '#fffdf2', [0, 0.6, 0.62]], ['box', [0.7, 0.1, 0.08], I, [0, 0.68, 0.64]], ['box', [0.5, 0.08, 0.08], '#9fb2dd', [0, 0.5, 0.64]],
    ['tube', [0.36, 0.42, 0.24, 14], '#24408f', [0, 1.3, 0]], ['tube', [0.46, 0.46, 0.42, 14], '#0b1430', [0, 1.6, 0]],
  ])
  const bag = model([
    ['poly', [[[-0.95, 0], [0.95, 0], [1, 2], [0.75, 1.82], [0.5, 2], [0.25, 1.82], [0, 2], [-0.25, 1.82], [-0.5, 2], [-0.75, 1.82], [-1, 2]], 1.1], '#c99a5c'],
    ['tube', [0.2, 0.2, 2.4, 10], '#e0a85a', [-0.4, 2.1, 0], [0, 0, 0.2]], ['ball', [0.2, 10], '#e0a85a', [-0.64, 3.3, 0]],
    ...range(5, i => ['poly', [[[-0.1, 0], [0.1, 0], [0.16, 1.3], [0, 1.6], [-0.16, 1.3]], 0.05], i % 2 ? '#4f9a4a' : '#7fc05c', [0.35, 1.7, 0.1], [0, 0, (2 - i) * 0.22]]), ['ball', [0.36, 10], '#c8d05a', [0.1, 2, 0.3]],
  ])
  // The sheet is turned over and held to a lamp to show the bleed.
  const lamp = model([
    ['tube', [0.7, 0.8, 0.16, 20], N, [0, 0.08, 0]], ['pipe', [[[0, 0.1, 0], [0.25, 1.6, 0], [-0.2, 2.9, 0], [-0.9, 3.4, 0]], 0.07, 20, 8], G], ['cone', [0.8, 0.9, 18], R, [-1.1, 3.35, 0], [0, 0, -0.35]], ['ball', [0.28, 10], '*#fff0b4', [-1.22, 2.95, 0]],
  ])
  return diorama([
    [list, -1.1, 0, -3.7, 1.08, { turn: 0.06 }],
    [pen, 2.3, 0.15, -2.2, 1.05],
    [lamp, 5, 0, -3.1, 1.15],
    [bag, -4.6, 0, -2.2, 1, { turn: 0.25 }],
    [bottle, 4.2, 0, -1.4, 0.85, { turn: -0.25 }],
  ], group => stack(group, [[-4.8, -5.4], [4.8, -5.4], [4.8, 4.6], [4, 4.9], [3.2, 4.55], [2.4, 4.9], [1.6, 4.55], [0.8, 4.9], [0, 4.55], [-0.8, 4.9], [-1.6, 4.55], [-2.4, 4.9], [-3.2, 4.55], [-4, 4.9], [-4.8, 4.6]].map(([x, y]) => [x * 1.24, y * 0.95]), card('#eef2fb', I, R, N), ground((c, w) => {
    fill(c, w, '#f3f5fb')
    for (let y = 40; y < w; y += 46) line(c, [[0, y], [w, y]], '#a9c0ea', 4)
    line(c, [[150, 0], [150, w]], R, 5)
    c.lineCap = 'round'
    // One pass of the broad nib, and a blot where it stopped.
    c.strokeStyle = I
    for (let i = 0; i < 300; i++) {
      const a = i * 0.13
      c.lineWidth = 5 + 8 * Math.abs(Math.sin(a + 0.6))
      c.beginPath()
      for (const k of [a, a + 0.14]) c.lineTo(190 + k * 17 + Math.cos(k) * 30, 620 + Math.sin(k) * 62)
      c.stroke()
    }
    spot(c, 880, 600, 46, I)
    const r = dice(5)
    for (let i = 0; i < 14; i++) spot(c, 880 + r(-110, 80), 600 + r(-100, 110), r(4, 13), I)
    hand(c, 'THIN / DOTTED / THICK', 190, 820, 66, 'rgba(20,37,77,.5)', 700)
    c.lineCap = 'butt'
  })), t => {
    pen.position.x = Math.sin(t * 1.1) * 0.45
    pen.position.y = Math.abs(Math.sin(t * 3.3)) * 0.12
    pen.rotation.z = -0.42 + Math.sin(t * 3.3) * 0.05
  })
}

/** Naia: animals in colour, and the water left as bare paper. */
function tidePool() {
  const [C, A, S, D] = ['#f0684a', '#f2b04a', '#3fa7a6', '#123a4a']
  const roll = dice(52)
  const rocks = (n, spread, tall) => model(range(n, i => ['ball', [roll(0.6, 1.1), 5], ['#5d6f7c', '#7d8f99', '#49596a'][i % 3], [(i - (n - 1) / 2) * spread, roll(0.1, 0.4), roll(-0.4, 0.3)], [roll(3), roll(3), 0], [1.2, tall * roll(0.7, 1.2), 1]]))
  const legs = range(3, i => [-1, 1].map(s => ['pipe', [[[s * 0.7, 0.5, 0.1 - i * 0.16], [s * 1.15, 0.75 - i * 0.06, 0.1 - i * 0.2], [s * (1.35 + i * 0.06), 0, 0.15 - i * 0.24]], 0.07, 10, 6], '#d9523a'])).flat()
  const claws = [-1, 1].map(s => {
    const claw = model([['ball', [0.32, 10], C, [0, 0.35, 0], [0, 0, 0], [0.9, 1.1, 0.6]], ['poly', [[[-0.26, 0.5], [-0.05, 0.6], [-0.1, 1.15], [-0.36, 0.95]], 0.18], C], ['poly', [[[0.26, 0.5], [0.05, 0.6], [0.12, 1.1], [0.36, 0.9]], 0.18], '#d9523a']])
    return [claw, s * 1.1, 0.6, 0.35]
  })
  const crab = set(model([['ball', [0.9, 14], C, [0, 0.65, 0], [0, 0, 0], [1.15, 0.6, 0.8]], ...legs, ...[-0.25, 0.25].flatMap(x => [['tube', [0.04, 0.04, 0.4, 6], '#d9523a', [x, 1.25, 0.3]], ['ball', [0.11, 8], D, [x, 1.5, 0.3]]]), ...range(5, i => ['ball', [0.09, 6], '#ffd0b0', [(i - 2) * 0.3, 1.06 - Math.abs(i - 2) * 0.06, 0.35]])]), ...claws)
  const shell = (color, rib) => model([['poly', [[[-0.3, 0], [0.3, 0], ...bow(1.15, -0.1, Math.PI + 0.1, 16, 0, 0.6)], 0.2], color], ...range(7, i => { const a = (i - 3) * 0.36; return ['box', [0.08, 1.5, 0.06], rib, [Math.sin(a) * 0.8, 0.2 + Math.cos(a) * 0.8, 0.13], [0, 0, -a]] })])
  const starfish = model([['poly', [star(1, 0.42), 0.22], A, [0, 0.14, 0], [flat, 0, 0]], ...range(5, i => range(3, k => ['ball', [0.07, 6], '#fff0d0', [Math.cos(i * TAU / 5 + Math.PI / 2) * (0.22 + k * 0.23), 0.27, -Math.sin(i * TAU / 5 + Math.PI / 2) * (0.22 + k * 0.23)]])).flat()])
  const weed = color => cut(300, 620, (c, w, h) => {
    c.strokeStyle = color
    c.lineCap = 'round'
    for (let i = 0; i < 5; i++) {
      c.lineWidth = 30 - i * 2
      c.beginPath()
      c.moveTo(w / 2 + (i - 2) * 10, h - 20)
      c.bezierCurveTo(w / 2 + (i - 2) * 70, h * 0.66, w / 2 + (i - 2) * 10, h * 0.4, w / 2 + (i - 2) * 50, 60 + Math.abs(i - 2) * 70)
      c.stroke()
    }
  }, { rim: 7 })
  const brushes = model([
    ...turned([[0.6, 0], [0.62, 1.2]], '#dff1f0'), ['tube', [0.63, 0.63, 0.5, 16], '#9fd3d8', [0, 0.4, 0]],
    ...[[-0.25, 0.22, C], [0.05, -0.04, S], [0.3, -0.26, A]].flatMap(([x, a, color]) => [['tube', [0.06, 0.08, 2.2, 8], '#c98f4a', [x - a * 1.1, 1.7, 0], [0, 0, a]], ['cone', [0.12, 0.5, 8], color, [x - a * 2.4, 3, 0], [0, 0, a]]]),
  ])
  const sketch = board(2.9, 2.1, (c, w, h) => {
    c.fillStyle = '#fffdf4'
    c.fillRect(0, 0, w, h)
    // A shrimp in a wash of amber. The water around it stays white.
    c.lineCap = 'round'
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * 1.05 + i * 0.3
      spot(c, 330 + Math.cos(a) * 130, 260 + Math.sin(a) * 100, 46 - i * 3.4, i % 2 ? '#f6c27a' : '#f2a65a')
    }
    for (const k of [0, 1, 2]) {
      c.strokeStyle = C
      c.lineWidth = 5
      c.beginPath()
      c.moveTo(200, 230)
      c.quadraticCurveTo(110 - k * 20, 130 + k * 70, 60, 90 + k * 110)
      c.stroke()
    }
    spot(c, 212, 218, 8, D)
    c.lineCap = 'butt'
  }, '#c98f4a')
  return diorama([
    [duo('wave', [D, S, '#f3fbf6']), -3.6, 0, -4, 3.6, { slide: 0.25, curl: 0.02 }],
    [rocks(6, 1.5, 1.5), 2.2, 0, -3.7, 1.1],
    [sketch, 1.6, 1.3, -2.9, 1.1, { turn: -0.08 }],
    [weed('#3f8a5c'), 4.9, 0, -2.6, 3.4, { sway: 0.07 }],
    [weed('#a8444f'), -0.9, 0, -3, 2.5, { sway: 0.08, pace: 0.7 }],
    [rocks(3, 1.1, 0.9), -5, 0, -1.9, 0.8],
    [crab, -2.9, 0, -1.5, 1],
    [shell('#f6d9c8', '#d98a7a'), 3.4, 0, -1.4, 0.9, { turn: -0.2 }],
    [brushes, 4.9, 0, -1.2, 0.72],
    [starfish, 1.1, 0, -1.3, 0.8],
  ], group => stack(group, circle(5.8, 110, a => Math.sin(a * 4 + 1) * 0.35 + Math.sin(a * 7) * 0.22 + Math.cos(a * 11) * 0.12), card('#7d8f99', S, '#49596a', D), ground((c, w) => {
    fill(c, w, '#8596a0')
    const r = dice(6)
    for (let i = 0; i < 700; i++) spot(c, r(w), r(w), r(2, 9), ['#73848f', '#97a7af', '#6a7a86'][i % 3])
    const pool = k => range(80, i => { const a = (i / 80) * TAU; const q = 330 * k + Math.sin(a * 3) * 34 + Math.sin(a * 5 + 1) * 20; return [w * 0.5 + Math.cos(a) * q * 1.1, w * 0.62 + Math.sin(a) * q * 0.72] })
    shape(c, pool(1.1), '#3a5a68')
    shape(c, pool(1.02), '#bfe6e4')
    shape(c, pool(0.88), '#dff4ef')
    shape(c, pool(0.62), '#f7fdf8')
    for (let i = 0; i < 15; i++) spot(c, w * 0.5 + r(-260, 260), w * 0.62 + r(-150, 150), r(8, 20), ['#f0684a', '#f2b04a', '#3fa7a6'][i % 3])
  })), t => {
    crab.position.x = Math.sin(t * 0.8) * 0.5
    crab.position.y = Math.abs(Math.sin(t * 5)) * 0.06
    claws.forEach(([m], i) => { m.rotation.z = (i ? -1 : 1) * (0.25 + Math.sin(t * 2.4 + i * 2) * 0.28) })
    starfish.rotation.y = t * 0.1
  })
}

/** Silvan: the path out on one page, the way back on the other. */
function trail() {
  const [F, M, O, K] = ['#2f4f43', '#7d9a6a', '#e8873a', '#1f2b28']
  const pine = (h, color) => model([['tube', [0.14, 0.2, 0.9, 8], '#6b4a30', [0, 0.45, 0]], ...range(4, i => ['cone', [1.05 - i * 0.22, h * 0.36, 8], i % 2 ? color : '#3d6654', [0, 0.8 + i * h * 0.2, 0], [0, i * 0.4, 0]])])
  // One long sheet, folded like a map. Both directions meet in the middle.
  const view = (c, w, h, side) => {
    c.fillStyle = '#f6f1e2'
    c.fillRect(0, 0, w, h)
    const ridge = (base, tall, tone, seed) => {
      const roll = dice(seed)
      shape(c, [[0, h], ...range(9, i => [(i / 8) * w, base - roll(0.2, 1) * tall]), [w, h]], tone)
    }
    ridge(h * 0.55, h * 0.4, '#c9c8bd', 3 + side)
    ridge(h * 0.7, h * 0.26, '#9ea39b', 8 + side)
    ridge(h * 0.86, h * 0.16, '#6a726c', 13 + side)
    for (let i = 0; i < 46; i++) line(c, [[i * 15 - 30, h], [i * 15 + 22, h * 0.72]], 'rgba(40,48,46,.2)', 3)
    line(c, [[w * 0.5, h], [w * (side % 2 ? 0.35 : 0.62), h * 0.86], [w * 0.5, h * 0.74], [w * (side % 2 ? 0.62 : 0.4), h * 0.62]], O, 8, [20, 14])
  }
  const folded = new THREE.Group()
  const leaves = range(4, i => {
    const leaf = board(1.7, 2.7, (c, w, h) => view(c, w, h, i), '#e9e2cf')
    leaf.position.set((i - 1.5) * 1.62, 0, i % 2 ? 0.16 : -0.16)
    folded.add(leaf)
    return leaf
  })
  const sign = model([
    ['tube', [0.12, 0.15, 4.2, 8], '#8c6238', [0, 2.1, 0]],
    ['poly', [[[-0.2, 3.1], [1.5, 3.1], [1.9, 3.4], [1.5, 3.7], [-0.2, 3.7]], 0.14], O, [0, 0, 0.14]], ['poly', [[[0.2, 2.2], [-1.5, 2.2], [-1.9, 2.5], [-1.5, 2.8], [0.2, 2.8]], 0.14], '#f6f1e2', [0, 0, 0.14]],
    ...range(3, i => ['box', [0.3, 0.1, 0.06], K, [0.2 + i * 0.42, 3.4, 0.24]]), ...range(3, i => ['box', [0.3, 0.1, 0.06], K, [-0.2 - i * 0.42, 2.5, 0.24]]),
  ])
  const bridge = model([
    ...range(9, i => { const a = (i / 8) * Math.PI; return ['box', [0.46, 0.12, 1.3], i % 2 ? '#b98a56' : '#a3763f', [-1.8 + i * 0.45, 0.35 + Math.sin(a) * 0.55, 0], [0, 0, Math.cos(a) * 0.34]] }),
    ...[-0.62, 0.62].flatMap(z => [['pipe', [[[-1.9, 1.1, z], [0, 1.75, z], [1.9, 1.1, z]], 0.06, 18, 6], '#8c6238'], ...range(5, i => ['box', [0.08, 0.9, 0.08], '#8c6238', [-1.7 + i * 0.85, 0.75 + Math.sin((i / 4) * Math.PI) * 0.55, z]])]),
  ])
  const lead = pencil(O)
  return diorama([
    [duo('grove', [K, M, '#f1ecd2']), -3.7, 0, -4.1, 4, { sway: 0.012, pace: 0.5 }],
    [art.cloud, 2.4, 4.2, -4.2, 1.5, { drift: 0.12, slide: 0.6, sway: 0.01, pace: 0.4 }],
    [pine(3.6, F), 3.6, 0, -3.9, 1.05, { sway: 0.015 }],
    [pine(4.4, '#274339'), 5, 0, -3.2, 1, { sway: 0.02 }],
    [folded, 0.2, 0, -2.6, 1.08],
    [sign, -4.8, 0, -1.9, 0.95, { turn: 0.2 }],
    [bridge, 4, 0, -1.6, 0.85, { turn: -0.35 }],
    [lead, -1.8, 0.05, -1.2, 0.8],
  ], group => stack(group, circle(5.9, 100, a => Math.sin(a * 2 + 0.6) * 0.42 + Math.sin(a * 5) * 0.16), [['#b9c79a', 0.22, 1], [M, 0.22, 1.05], ['#5f7d58', 0.22, 1.02], [F, 0.3, 0.95]], ground((c, w) => {
    fill(c, w, '#c3cfa4')
    // Height lines around two hills.
    for (const [x, y, n, s] of [[300, 640, 9, 1], [760, 480, 10, -1]]) for (let i = 1; i < n; i++) line(c, range(61, k => {
      const a = (k / 60) * TAU
      const q = i * 36 + Math.sin(a * 3 + i * 0.3) * 13 * s
      return [x + Math.cos(a) * q * 1.15, y + Math.sin(a) * q * 0.85]
    }), i % 4 ? 'rgba(84,104,66,.34)' : 'rgba(84,104,66,.7)', i % 4 ? 3 : 5)
    const route = range(40, i => { const k = i / 39; return [130 + k * 770, 800 - k * 260 + Math.sin(k * 9) * 80] })
    line(c, route, '#fffaf0', 18)
    line(c, route, '#d96a1e', 10, [30, 20])
    for (const [x, y] of [route[0], route[20], route[39]]) {
      spot(c, x, y, 24, '#fffaf0')
      spot(c, x, y, 14, '#d96a1e')
    }
    line(c, range(30, i => [520 + Math.sin(i * 0.4) * 40, 1024 - i * 36]), '#86b4c4', 20)
  })), t => {
    const bend = 0.5 + Math.sin(t * 0.6) * 0.12
    leaves.forEach((m, i) => { m.rotation.y = (i % 2 ? 1 : -1) * bend * 0.62 })
    lead.rotation.z = -0.3 + Math.sin(t * 2.6) * 0.08
    lead.position.x = lerp(-0.25, 0.25, Math.sin(t * 1.3) * 0.5 + 0.5)
  })
}

/* ---------------------------------------------------------------- themes */

export const PAPER_WORLDS = {
  ilinca: {
    build: bindery, style: 'round', accent: '#f0cf84', sky: ['#2a1420', '#7a1f3d', '#e9c9a0'], sun: '#fff2dc', sunAt: [-5, 9, 6],
    key: 5, corner: 14, lens: { cut: 0, corner: 50, rim: 24, w: 1.1, h: 1.02, wobble: 0.5 }, size: 0.94, height: 3,
    water: { kind: 7, deep: '#3d1022', glow: '#e6b95c' }, photo: { at: [0.5, 0, -1.1], height: 2.2 },
  },
  brina: {
    build: popup, style: 'cut', accent: '#ffb0c6', sky: ['#4a7bea', '#ff9ab8', '#fff0b4'], sun: '#fffaf4', sunAt: [4, 9, 6],
    key: 2, corner: 10, lens: { cut: 1, corner: 40, rim: 24, w: 1.12, h: 1.06, wobble: 0 }, size: 0.94, height: 3,
    water: { kind: 4, deep: '#5a3fa8', glow: '#ffb0c6' }, photo: { at: [0.3, 0, -1.1], height: 2.2 },
  },
  vlad: {
    build: penDesk, style: 'tear', accent: '#9dbbff', sky: ['#0d1a3d', '#2f55c8', '#e4ecff'], sun: '#f8faff', sunAt: [5, 9, 6],
    key: 5, corner: 8, lens: { cut: 0, corner: 30, rim: 22, w: 1.1, h: 1.04, wobble: 0.6 }, size: 0.94, height: 3,
    water: { kind: 0, deep: '#0f2058', glow: '#5c86ff' }, photo: { at: [-2, 0, -1.1], height: 2.2 },
  },
  naia: {
    build: tidePool, style: 'tear', accent: '#8ee6dc', sky: ['#1a5468', '#6cc4c4', '#fde6c8'], sun: '#fff8ea', sunAt: [-4, 9, 6],
    key: 3, corner: 36, lens: { cut: 0, corner: 260, rim: 32, w: 1.14, h: 1.08, wobble: 3.4 }, size: 0.98, height: 3,
    water: { kind: 1, deep: '#0f4a5c', glow: '#8ee6dc' }, photo: { at: [-0.5, 0, -1.2], height: 2.2 },
  },
  silvan: {
    build: trail, style: 'soft', accent: '#ffb878', sky: ['#7f9c92', '#c4cfb0', '#fbe3bd'], sun: '#fff6e2', sunAt: [4, 9, 6],
    key: 2, corner: 30, lens: { cut: 0, corner: 320, rim: 34, w: 1.14, h: 1.08, wobble: 2.4 }, size: 0.98, height: 3,
    water: { kind: 6, deep: '#2f5a50', glow: '#f2b27a' }, photo: { at: [0.9, 0, -1.1], height: 2.2 },
  },
}

