import { TAU, dice, lerp } from './kit.js'
import { circle, cut, diorama, duo, model, set, stack } from './craft.js'
import { PAPER, board, bow, card, fill, flat, ground, hand, leaf, line, range, rect, shape, spool, spot, turned } from './parts.js'

/** The workbench: five people who make things that fit in a hand, a corner or a pocket. */

/** Zenia: a whole household in a tea tin. One chore is always left. */
function teaTin() {
  const [M, R, G, W, D] = ['#7fd1b9', '#d8364a', '#e8b84a', '#fff4df', '#174a4c']
  const wallpaper = board(5.7, 3.9, (c, w, h) => {
    c.fillStyle = '#f7cdbd'
    c.fillRect(0, 0, w, h)
    for (let y = 0; y < 9; y++) for (let x = 0; x < 13; x++) {
      const [u, v] = [x * 54 + (y % 2) * 27, y * 54 + 20]
      for (let k = 0; k < 5; k++) spot(c, u + Math.cos(k * 1.257) * 9, v + Math.sin(k * 1.257) * 9, 6, (x + y) % 3 ? '#e58a80' : W)
      spot(c, u, v, 5, G)
    }
    c.fillStyle = D
    c.fillRect(418, 62, 150, 170)
    c.fillStyle = '#bfe6f5'
    c.fillRect(430, 74, 126, 146)
    c.fillStyle = W
    c.fillRect(488, 74, 9, 146)
    c.fillRect(430, 142, 126, 9)
  }, D)
  const shell = model([
    ['box', [6.5, 0.24, 2.6], G, [0, 0.12, 0.2]], ['box', [5.9, 0.05, 2.3], '#a56a42', [0, 0.27, 0.2]], ...range(7, i => ['box', [0.04, 0.02, 2.3], '#7d4c2c', [(i - 3) * 0.8, 0.31, 0.2]]),
    ...[-1, 1].flatMap(s => [['box', [0.2, 4.5, 2.6], M, [s * 3.12, 2.25, 0.2]], ['box', [0.3, 4.5, 0.14], G, [s * 3.12, 2.25, 1.5]], ['ball', [0.2, 10], R, [s * 3.12, 4.6, 1.45]]]),
    ['box', [6.5, 0.22, 0.4], G, [0, 4.5, -0.9]],
    // A cooker, a table and a shelf.
    ['box', [1.1, 1.2, 0.9], R, [-2.3, 0.9, -0.2]], ['box', [0.8, 0.6, 0.06], D, [-2.3, 0.8, 0.28]], ['box', [0.56, 0.36, 0.05], '*#ffb043', [-2.3, 0.8, 0.31]], ...[-0.25, 0.25].map(x => ['tube', [0.17, 0.17, 0.06, 12], D, [-2.3 + x, 1.53, -0.2]]),
    ...turned([[0.2, 0], [0.26, 0.25], [0.12, 0.4]], '#3f7fb0', [-2.05, 1.56, -0.2], 12),
    ['box', [1.9, 0.12, 0.8], '#c98a52', [1.8, 1.2, 0.2]], ...[-0.8, 0.8].map(x => ['box', [0.1, 0.9, 0.6], '#a56a42', [1.8 + x, 0.72, 0.2]]),
    ['ball', [0.2, 8], '#d9a85c', [1.5, 1.38, 0.3], [0, 0, 0.3], [1.5, 1, 1]], ['ball', [0.19, 8], '#fff0b8', [1.66, 1.38, 0.33], [0, 0, 0.3], [1.2, 1, 1]], ['pipe', [[[1.7, 1.34, 0.45], [1.95, 1.3, 0.5], [2, 1.1, 0.66], [2.12, 0.95, 0.66]], 0.035, 12, 5], '#b5803c'],
    ['box', [2, 0.1, 0.4], '#c98a52', [-1.6, 2.6, -0.7]], ...range(4, i => ['tube', [0.16, 0.16, 0.42, 12], [R, M, G, '#3f7fb0'][i], [-2.3 + i * 0.42, 2.86, -0.7]]), ['ball', [0.24, 8], W, [-0.72, 2.8, -0.65], [0, 0, 0.9], [1.4, 0.85, 0.8]],
    ['tube', [0.03, 0.03, 0.8, 6], D, [0, 4, 0.1]], ['cone', [0.45, 0.4, 14], R, [0, 3.55, 0.1]], ['ball', [0.14, 10], '*#fff0b0', [0, 3.34, 0.1]],
  ])
  const sock = model([['poly', [[[-0.16, 0], [0.16, 0], [0.16, -0.62], [0.52, -0.74], [0.52, -1], [-0.02, -1], [-0.16, -0.84]], 0.1], '#3f7fb0'], ['box', [0.33, 0.12, 0.12], W, [0, -0.1, 0]], ['box', [0.06, 0.22, 0.12], G, [0, 0.02, 0]]])
  const rope = model([['pipe', [[[-2.9, 2.4, 0.9], [0, 2.1, 0.9], [2.9, 2.4, 0.9]], 0.03, 16, 5], '#8a6a4a']])
  const room = set(shell, [wallpaper, 0, 0.3, -0.86], rope, [sock, 0.65, 2.14, 0.9])
  const lid = board(3.5, 2.6, (c, w, h) => {
    c.fillStyle = M
    c.fillRect(0, 0, w, h)
    c.strokeStyle = G
    c.lineWidth = 16
    c.strokeRect(34, 34, w - 68, h - 68)
    for (let i = 0; i < 18; i++) spot(c, 70 + (i % 9) * 62, i < 9 ? 76 : h - 76, 10, R)
    c.textAlign = 'center'
    hand(c, 'TEA', w / 2, h / 2 + 34, 170, D)
    c.textAlign = 'left'
  }, G)
  const thimble = model([...turned([[0.6, 0], [0.64, 0.14], [0.56, 0.16], [0.42, 1]], '#c3ccd6'), ['ball', [0.42, 14], '#c3ccd6', [0, 1, 0], [0, 0, 0], [1, 0.5, 1]], ...range(20, i => ['ball', [0.05, 5], '#7d8896', [Math.cos(i * 0.63) * 0.5, 0.4 + (i % 2) * 0.28, Math.sin(i * 0.63) * 0.5]])])
  const spoon = model([['tube', [0.07, 0.1, 2.6, 8], '#b9c3cf', [0, 1.4, 0]], ['ball', [0.42, 14], '#d5dde6', [0, 3, 0], [0, 0, 0], [0.85, 1.25, 0.3]]])
  return diorama([
    [room, -0.8, 0, -3.2, 1],
    [lid, 4.4, 0, -2.8, 0.95, { turn: -0.35 }],
    [spoon, -5, 0, -1.9, 0.95, { turn: 0.3 }],
    [thimble, 3, 0, -1.3, 0.9],
    [duo('parrot', [D, '#3f9f8c', W]), 5.2, 0, -1.5, 1.8, { sway: 0.05, turn: -0.2 }],
  ], group => stack(group, rect(6.2, 4.8, 1.1), card(M, R, G, D), ground((c, w) => {
    fill(c, w, '#8fdcc5')
    c.strokeStyle = '#f2d183'
    c.lineWidth = 10
    c.strokeRect(62, 168, w - 124, w - 336)
    for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) {
      const [u, v] = [90 + x * 85 + (y % 2) * 40, 190 + y * 64]
      if ((x + y * 2) % 3) spot(c, u, v, 5, W)
      else {
        for (let k = 0; k < 5; k++) spot(c, u + Math.cos(k * 1.257) * 15, v + Math.sin(k * 1.257) * 15, 10, (x + y) % 2 ? '#e8707c' : W)
        spot(c, u, v, 8, G)
      }
    }
  })), t => {
    sock.rotation.z = Math.sin(t * 1.7) * 0.22
    sock.rotation.x = Math.sin(t * 1.1) * 0.14
  })
}

/** Lazăr: willow, measured by the inch. The whole island is woven. */
function willow() {
  const [A, B, C, D, S] = ['#c79a54', '#8a5f2c', '#e6cd94', '#3a2a17', '#7d9a58']
  /** A basket from rows of cane around uprights. */
  const woven = (rows, radius, [a, b] = [A, B], row = 0.2) => [
    ...range(rows, i => ['tube', [radius((i + 1) / rows) * (i % 2 ? 1.02 : 0.99), radius(i / rows) * (i % 2 ? 1.02 : 0.99), row, 20], i % 2 ? a : b, [0, row * (i + 0.5), 0]]),
    ...range(16, k => range(rows, i => ((k + i) % 2 ? null : ['box', [0.13, row, 0.07], C, [Math.sin(k * TAU / 16) * radius((i + 0.5) / rows) * 1.02, row * (i + 0.5), Math.cos(k * TAU / 16) * radius((i + 0.5) / rows) * 1.02], [0, k * TAU / 16, 0]])).filter(Boolean)).flat(),
    ['ring', [radius(1) * 1.02, 0.1, 24], C, [0, rows * row, 0], [flat, 0, 0]], ['tube', [radius(1) * 0.92, radius(1) * 0.92, 0.02, 20], D, [0, rows * row - 0.04, 0]],
  ]
  const big = model([
    ...woven(11, k => 1.25 + k * 0.55 + Math.sin(k * Math.PI) * 0.12),
    ...[0, 0.12].map(z => ['pipe', [[[-1.75, 2, z], [-1.6, 3.6, z], [0, 4.5, z], [1.6, 3.6, z], [1.75, 2, z]], 0.1, 30, 7], z ? A : B]), ...range(9, i => ['ring', [0.15, 0.05, 8], C, [Math.cos(0.5 + i * 0.27) * 1.62, 2.9 + Math.sin(0.5 + i * 0.27) * 1.5, 0.06], [0, flat, 0]]),
    ...range(5, i => ['ball', [0.42, 10], i % 2 ? '#b8542f' : '#d98a3a', [Math.cos(i * 1.257) * 0.8, 2.3, Math.sin(i * 1.257) * 0.8]]),
  ])
  const lid = model([...range(5, i => ['tube', [1.2 - i * 0.22, 1.36 - i * 0.22, 0.15, 20], i % 2 ? S : C, [0, i * 0.13, 0]]), ['ring', [0.2, 0.07, 12], D, [0, 0.78, 0]]])
  const lidded = set(model(woven(8, k => 1 + Math.sin(k * Math.PI) * 0.28 + k * 0.15, [S, '#5c7640'])), [lid, 0, 1.68, 0])
  const tray = model([...woven(2, k => 1.1 + k * 0.1, [C, A], 0.22), ...[-1, 1].map(s => ['pipe', [[[s * 1.15, 0.4, -0.35], [s * 1.5, 0.75, 0], [s * 1.15, 0.4, 0.35]], 0.07, 12, 6], B])])
  const bundle = model([...range(17, i => ['pipe', [[[Math.cos(i * 2.4) * 0.3, 0, Math.sin(i * 2.4) * 0.3], [Math.cos(i * 2.4) * 0.14, 1.4, Math.sin(i * 2.4) * 0.14], [Math.cos(i * 2.4) * (0.5 + (i % 4) * 0.16), 3.8 + (i % 3) * 0.5, Math.sin(i * 2.4) * 0.5]], 0.05, 14, 5], [A, S, B][i % 3]]), ['ring', [0.24, 0.08, 14], '#b8542f', [0, 1.4, 0], [flat, 0, 0]],
    ...range(14, i => leaf(0.55, 0.12, i % 2 ? S : '#a3bf74', [Math.cos(i * 2.4) * 0.42, 2.6 + (i % 5) * 0.3, Math.sin(i * 2.4) * 0.4], [0, 0, -Math.cos(i * 2.4) * 1.1]))])
  // The paper outline of the gap that the next basket has to fill.
  const plan = cut(460, 420, (c, w, h) => {
    shape(c, [[30, 30], [w - 30, 60], [w - 50, h - 30], [50, h - 40]], '#fbf3de')
    line(c, [[90, 100], [350, 320], [90, 320], [90, 100]], '#b8542f', 10, [24, 14])
    for (let i = 0; i < 8; i++) line(c, [[90 + i * 34, 336], [90 + i * 34, i % 2 ? 350 : 362]], D, 6)
    hand(c, '12 IN', 220, 150, 64, D)
  }, { edge: '#b8542f', rim: 7 })
  return diorama([
    [bundle, -4.5, 0, -2.9, 1.05],
    [big, -0.9, 0, -3, 1.12],
    [lidded, 3, 0, -2.7, 1.02],
    [duo('grove', [D, '#7d9a58', '#f0e2b4']), 5, 0, -3.6, 3.6, { sway: 0.02, turn: -0.12 }],
    [tray, -3.4, 0, -1.4, 0.8, { turn: 0.3 }],
    [plan, 4.6, 0, -1.3, 1.6, { turn: -0.2, sway: 0.03 }],
  ], group => stack(group, circle(6, 160, a => Math.sin(a * 24) * 0.16), [[A, 0.18, 1], [B, 0.12, 1.04], [C, 0.14, 1.01], [B, 0.12, 1.03], [S, 0.14, 0.98], [D, 0.22, 0.93]], ground((c, w) => {
    fill(c, w, '#7a5426')
    const u = w / 16
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) for (let k = 0; k < 3; k++) {
      c.fillStyle = ['#d6ad68', '#c4964e', '#e2c184'][(k + x + y) % 3]
      if ((x + y) % 2) c.fillRect(x * u - 3, y * u + 4 + k * 19, u + 6, 16)
      else c.fillRect(x * u + 4 + k * 19, y * u - 3, 16, u + 6)
    }
  })), t => {
    const open = Math.max(0, Math.sin(t * 0.9))
    lid.position.y = 1.68 + open * 0.55
    lid.rotation.z = open * 0.3
  })
}

/** Călin: one look at the moving parts. The answer comes on Monday. */
function puzzles() {
  const [O, N, V, Y, I] = ['#e0803a', '#8a4b22', '#5a3fc0', '#ffd35a', '#1c1440']
  const points = [[5.2, -4.4], ...bow(1.1, -2.26, 2.26, 16, 5.9, 0), [5.2, 4.4], ...bow(1.1, -0.577, Math.PI + 0.577, 16, 0, 5), [-5.2, 4.4], ...bow(1.1, 2.26, -2.26, 16, -4.5, 0), [-5.2, -4.4], ...bow(1.1, Math.PI - 0.577, TAU + 0.577, 16, 0, -5)]
  // Six bars, two along each axis. They come apart and find their place again.
  const bars = range(6, i => {
    const [axis, side] = [i % 3, i < 3 ? -1 : 1]
    const size = [0.62, 0.62, 0.62]
    size[axis] = 3.2
    const at = [0, 0, 0]
    at[(axis + 1) % 3] = side * 0.32
    const end = s => { const p = [...at]; p[axis] = s * 1.61; const q = [0.5, 0.5, 0.5]; q[axis] = 0.04; return ['box', q, Y, p] }
    return { m: model([['box', size, [O, N, '#f0b070'][axis], at], end(-1), end(1)]), axis, side }
  })
  const burr = set(...bars.map(b => b.m))
  burr.rotation.set(0.5, 0.7, 0)
  const stand = set(model([['tube', [0.9, 1.2, 0.3, 8], I, [0, 0.15, 0]], ['tube', [0.12, 0.2, 0.9, 8], Y, [0, 0.7, 0]]]), [burr, 0, 2.9, 0])
  const lid = model([['box', [2.3, 0.18, 1.5], N, [0, 0, 0]], ['poly', [bow(0.28, 0, TAU, 12), 0.06], Y, [-0.8, 0.1, 0], [flat, 0, 0]], ...range(3, i => ['box', [2.2, 0.02, 0.05], '#6b3614', [0, 0.1, (i - 1) * 0.45]])])
  const chest = set(model([['box', [2.5, 1.2, 0.14], O, [0, 0.6, 0.8]], ['box', [2.5, 1.2, 0.14], O, [0, 0.6, -0.8]], ['box', [0.14, 1.2, 1.5], '#c96a28', [-1.2, 0.6, 0]], ['box', [0.14, 1.1, 1.5], '#c96a28', [1.2, 0.5, 0]], ['box', [2.3, 0.1, 1.5], I, [0, 0.1, 0]], ['ball', [0.34, 12], '*' + Y, [0.6, 0.5, 0]], ...range(5, i => ['box', [0.3, 0.3, 0.05], i % 2 ? V : Y, [(i - 2) * 0.44, 0.6, 0.89], [0, 0, 0.785]])]), [lid, 0, 1.2, 0])
  const loop = model([['ring', [0.72, 0.13, 26], Y]])
  const peg = set(model([['box', [2.2, 0.34, 1.2], N, [0, 0.17, 0]], ['pipe', [[[-0.5, 0.3, 0], [-0.5, 1.3, 0], [0.5, 1.8, 0], [0.4, 2.7, 0], [-0.3, 3.2, 0]], 0.17, 30, 9], V], ['ball', [0.42, 12], O, [-0.35, 3.35, 0]]]), [loop, 0, 1.6, 0])
  const marbles = [O, Y].map(color => model([['ball', [0.2, 12], color]]))
  const maze = set(model([['box', [3.1, 0.3, 2.4], '#d99a58', [0, 0.15, 0]], ...[[0, -1.1, 3, 0.16], [0, 1.1, 3, 0.16], [-1.45, 0, 0.16, 2.3], [1.45, 0, 0.16, 2.3], [-0.5, -0.4, 1.8, 0.14], [0.5, 0.4, 1.8, 0.14]].map(([x, z, w, d]) => ['box', [w, 0.4, d], N, [x, 0.46, z]])]), ...marbles)
  const query = cut(260, 380, (c, w, h) => {
    c.textAlign = 'center'
    hand(c, '?', w / 2, h - 60, 340, Y)
  }, { edge: I, rim: 12 })
  return diorama([
    [stand, 0.2, 0, -3.2, 1.15],
    [chest, -3.6, 0, -2.2, 1.05, { turn: 0.28 }],
    [peg, 3.8, 0, -2.7, 1.08, { turn: -0.15 }],
    [maze, 2.4, 0, -1.2, 0.62, { turn: 0.18 }],
    [query, -4.5, 2.9, -3.6, 2, { drift: 0.2, sway: 0.07 }],
    [query, 4.6, 4, -3.9, 1.4, { drift: 0.25, sway: 0.09 }],
  ], group => stack(group, points, card('#f0b070', V, O, I), ground((c, w) => {
    fill(c, w, V)
    const u = w / 10
    for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
      c.fillStyle = (x + y) % 2 ? '#6a4fd2' : '#4f36ad'
      c.fillRect(x * u, y * u, u + 1, u + 1)
    }
    // The cut lines of a jigsaw.
    for (let i = 1; i < 5; i++) for (const way of [0, 1]) {
      c.beginPath()
      for (let k = 0; k < 5; k++) {
        const a = k * u * 2
        const s = (k + i) % 2 ? 1 : -1
        const p = (along, off) => (way ? [i * u * 2 + off, along] : [along, i * u * 2 + off])
        c.lineTo(...p(a, 0))
        c.lineTo(...p(a + u * 0.8, 0))
        c.bezierCurveTo(...p(a + u * 0.3, s * u * 0.7), ...p(a + u * 1.7, s * u * 0.7), ...p(a + u * 1.2, 0))
        c.lineTo(...p(a + u * 2, 0))
      }
      c.strokeStyle = '#ffd98a'
      c.lineWidth = 5
      c.stroke()
    }
  })), t => {
    const k = Math.max(0, Math.sin(t * 0.8)) ** 2
    bars.forEach(({ m, axis, side }) => { m.position.setComponent(axis, side * k * 1.05) })
    burr.rotation.y = 0.7 + t * 0.35
    lid.position.x = -Math.max(0, Math.sin(t * 0.6)) * 1.5
    const s = Math.sin(t * 1.2)
    loop.position.set(s * 0.45, 1.55 + s * 0.35, 0)
    loop.rotation.set(1.2 + s * 0.4, t * 0.8, 0)
    marbles[0].position.set(Math.sin(t * 1.3) * 1.15, 0.5, -0.75)
    marbles[1].position.set(Math.cos(t * 1.1) * 1.15, 0.5, 0.76)
  })
}

/** Octav: the furniture is finished when the cat says so. */
function naps() {
  const [K, P, T, C, I] = ['#c98f5a', '#f2dcb4', '#1f5c6b', '#f0765a', '#232a3a']
  const cat = (fur, dark) => {
    const tail = model([['pipe', [[[0, 0, 0], [0.35, -0.2, 0.1], [0.5, -0.75, 0.1], [0.25, -1.1, 0.1]], 0.1, 16, 7], fur], ['ball', [0.12, 8], dark, [0.25, -1.12, 0.1]]])
    const body = model([['ball', [0.62, 14], fur, [0, 0.42, 0], [0, 0, 0], [1.35, 0.78, 0.9]], ...range(3, i => ['ring', [0.46, 0.05, 14, Math.PI], dark, [(i - 1) * 0.32 + 0.15, 0.46, 0], [0, Math.PI / 2, 0]])])
    const head = model([['ball', [0.42, 14], fur, [0, 0, 0], [0, 0, 0], [1.1, 0.9, 0.9]], ...[-1, 1].flatMap(s => [['cone', [0.16, 0.32, 4], fur, [s * 0.27, 0.4, 0], [0, 0.78, -s * 0.2]], ['ring', [0.1, 0.022, 8, Math.PI], I, [s * 0.18, 0.04, 0.38], [0, 0, Math.PI]]]), ['ball', [0.05, 6], C, [0, -0.07, 0.41]]])
    const whole = set(body, [head, -0.75, 0.5, 0.25], [tail, 0.7, 0.45, 0.15])
    whole.userData = { body, tail }
    return whole
  }
  const [ginger, grey] = [cat('#e9964a', '#b9622a'), cat('#6f7a88', '#414b59')]
  const rope = (x, y, h) => range(Math.round(h / 0.2), i => ['tube', [0.26, 0.26, 0.2, 12], i % 2 ? '#e6cf9c' : '#cdb074', [x, y + 0.1 + i * 0.2, 0]])
  const tower = set(model([
    ['box', [3.6, 0.2, 2], K, [0, 0.1, 0]], ...rope(-1.2, 0.2, 2), ...rope(1.1, 0.2, 3.4), ...rope(-0.7, 2.4, 1.8),
    ['tube', [1.1, 1.1, 0.2, 20], K, [-1, 2.3, 0]], ['tube', [1.04, 1.04, 0.08, 20], C, [-1, 2.43, 0]], ['tube', [1.15, 1.15, 0.2, 20], K, [1, 3.7, 0]], ['tube', [1.08, 1.08, 0.08, 20], T, [1, 3.84, 0]], ['tube', [0.8, 0.8, 0.18, 20], K, [-0.7, 4.28, 0]],
    ['box', [1.9, 1.5, 1.5], P, [0.75, 0.95, -0.05]], ['poly', [bow(0.5, 0, TAU, 18), 0.05], I, [0.75, 0.95, 0.72]], ['ring', [0.5, 0.06, 22], K, [0.75, 0.95, 0.74]],
    ...range(2, i => ['ball', [0.07, 8], '*#ffe06a', [0.62 + i * 0.26, 1.02, 0.78]]),
  ]), [grey, 1, 3.9, 0])
  const window = set(model([
    ['box', [3.5, 4, 0.25], P, [0, 2.9, 0]], ['box', [3, 3.5, 0.1], '#8fd0e8', [0, 2.9, 0.1]], ['ball', [0.5, 14], '*#ffe9a0', [0.75, 3.8, 0.1], [0, 0, 0], [1, 1, 0.2]], ['box', [3, 0.12, 0.16], P, [0, 3.2, 0.14]], ['box', [0.12, 3.5, 0.16], P, [0, 2.9, 0.14]],
    ...range(3, i => ['ball', [0.3, 8], '#ffffff', [-1 + i * 0.35, 4, 0.12], [0, 0, 0], [1.2, 0.7, 0.2]]),
    ['box', [3.4, 0.18, 1.4], K, [0, 1.4, 0.7]], ['slab', [3.1, 1.2, 0.3, 0.2], C, [0, 1.62, 0.7], [flat, 0, 0]], ...[-1.3, 1.3].map(x => ['poly', [[[0, 0], [1.1, 0], [0, -1.1]], 0.12], '#a8703e', [x, 1.32, 0.12], [0, -Math.PI / 2, 0]]),
  ]), [ginger, 0.1, 1.7, 0.75])
  const yarn = model([['ball', [0.55, 14], T, [0, 0, 0]], ...range(6, i => ['ring', [0.55, 0.035, 22], i % 2 ? '#3f93a6' : '#8fd0d8', [0, 0, 0], [i * 0.9, i * 1.3, 0]])])
  const saw = model([['poly', [[[0, 0], [2.4, 0.3], [2.4, 0.95], [0, 1.05]], 0.06], '#c3ccd6'], ...range(14, i => ['poly', [[[0, 0], [0.16, 0.02], [0.08, -0.14]], 0.06], '#c3ccd6', [0.05 + i * 0.165, 0.02 + i * 0.02, 0]]), ['slab', [0.8, 1.2, 0.2, 0.16], C, [-0.4, 0.55, 0]]])
  return diorama([
    [window, -2.6, 0, -3.5, 1.05, { turn: 0.1 }],
    [tower, 2.6, 0, -2.9, 1],
    [yarn, -0.2, 0.55, -1.3, 1],
    [saw, -5, 0.15, -1.4, 0.72, { turn: 0.2 }],
    [duo('horse', ['#6b3a1e', K, P]), 5.3, 0, -1.2, 1.5, { sway: 0.05, turn: -0.2 }],
  ], group => stack(group, circle(5.9, 120, a => Math.max(0, Math.sin(a)) ** 2 * Math.cos(a * 8) * 0.32), card(T, C, K, I), ground((c, w) => {
    fill(c, w, '#27697a')
    // A round woven rug.
    for (let r = 430; r > 20; r -= 34) {
      c.beginPath()
      c.ellipse(w / 2, w * 0.58, r, r * 0.8, 0, 0, TAU)
      c.lineWidth = 30
      c.strokeStyle = ['#f0765a', '#f2dcb4', '#e2a860', '#2f8296'][Math.round(r / 34) % 4]
      c.stroke()
      c.lineWidth = 3
      c.strokeStyle = 'rgba(35,42,58,.35)'
      c.setLineDash([14, 10])
      c.stroke()
      c.setLineDash([])
    }
    const paw = (x, y, a) => {
      c.save()
      c.translate(x, y)
      c.rotate(a)
      spot(c, 0, 8, 15, I, 12)
      for (const [u, v] of [[-17, -8], [-6, -18], [7, -18], [18, -8]]) spot(c, u, v, 6, I)
      c.restore()
    }
    range(8, i => paw(180 + i * 86, 800 - i * 42 + (i % 2) * 44, 1.1))
  })), t => {
    ;[ginger, grey].forEach(({ userData: { body, tail } }, i) => {
      body.scale.y = 1 + Math.sin(t * 1.5 + i * 2) * 0.05
      tail.rotation.z = Math.sin(t * 1.1 + i * 2.4) * 0.3
    })
    yarn.position.x = Math.sin(t * 0.6) * 0.8
    yarn.rotation.z = -Math.sin(t * 0.6) * 0.8 / 0.55
  })
}

/** Nora: a hole in a pair of jeans becomes a town. */
function mending() {
  const [J, L, R, Y, D] = ['#2f5fa8', '#8fb6e6', '#e23d4e', '#ffc845', '#13254a']
  const pinked = (x, y, n, m, d = 0.34) => [
    ...range(m * 2, i => [x + (i % 2 ? d : 0), lerp(-y, y, i / (m * 2))]), ...range(n * 2, i => [lerp(x, -x, i / (n * 2)), y + (i % 2 ? d : 0)]),
    ...range(m * 2, i => [-x - (i % 2 ? d : 0), lerp(y, -y, i / (m * 2))]), ...range(n * 2, i => [lerp(-x, x, i / (n * 2)), -y - (i % 2 ? d : 0)]),
  ]
  const streets = [[[60, 300], [230, 260], [380, 330], [600, 250]], [[200, 60], [230, 260], [190, 470]], [[440, 60], [380, 330], [450, 480]], [[60, 130], [320, 120], [580, 150]]]
  const patch = cut(680, 620, (c, w, h) => {
    const x = w - 50
    const y = h - 50
    shape(c, [[50, 60], [x, 40], [x + 8, y], [40, y - 10]], '#f4e3c8')
    c.save()
    c.translate(10, 40)
    c.lineCap = c.lineJoin = 'round'
    c.beginPath()
    c.moveTo(50, 420)
    c.bezierCurveTo(180, 330, 330, 520, 620, 400)
    c.strokeStyle = '#3f86c8'
    c.lineWidth = 46
    c.stroke()
    for (const s of streets) {
      line(c, s, '#ffffff', 30)
      line(c, s, R, 8, [20, 14])
    }
    c.lineCap = 'butt'
    for (const [u, v, k, m] of [[90, 170, 90, 60], [270, 160, 90, 110], [480, 190, 90, 60], [270, 350, 80, 60]]) {
      c.fillStyle = [Y, '#6fae7a', '#f08a6a', L][(u / 90 | 0) % 4]
      c.fillRect(u, v, k, m)
      c.strokeStyle = D
      c.lineWidth = 4
      c.setLineDash([11, 8])
      c.strokeRect(u + 7, v + 7, k - 14, m - 14)
      c.setLineDash([])
    }
    spot(c, 230, 262, 40, '#6fae7a')
    c.restore()
    c.lineCap = 'round'
    for (let i = 0; i < 17; i++) for (const v of [58, h - 70]) line(c, [[74 + i * 34, v - 14], [80 + i * 34, v + 14]], R, 8)
  }, { edge: J, rim: 12 })
  const pocket = model([
    ['poly', [[[-1.2, 0.5], [0, 0], [1.2, 0.5], [1.2, 2.5], [-1.2, 2.5]], 0.3], J], ['box', [2.4, 0.4, 0.36], '#244c8c', [0, 2.35, 0]],
    ...range(9, i => ['box', [0.16, 0.05, 0.03], Y, [-1 + i * 0.25, 2.2, 0.19]]), ...[-1, 1].flatMap(s => [...range(6, i => ['box', [0.05, 0.16, 0.03], Y, [s * 1.05, 0.75 + i * 0.25, 0.16]]), ['tube', [0.1, 0.1, 0.08, 10], '#d98a3a', [s * 1.05, 2.4, 0.2], [flat, 0, 0]]]),
    ['poly', [[[-0.5, 1.9], [0.5, 1.9], [0.4, 3.3], [-0.3, 3.1]], 0.1], R, [0.2, 0, -0.06]], ['pipe', [[[-0.7, 1.5, 0.18], [-0.2, 1.1, 0.18], [0.3, 1.5, 0.18], [0.75, 1.2, 0.18]], 0.04, 16, 5], R],
  ])
  const needle = model([['tube', [0.12, 0.1, 3.7, 10], '#d5dde6', [0, 2.2, 0]], ['cone', [0.1, 0.6, 10], '#d5dde6', [0, 0.08, 0], [Math.PI, 0, 0]], ['ring', [0.22, 0.07, 16], '#d5dde6', [0, 4.25, 0], [0, 0, 0], [0.8, 1.5, 1]], ['pipe', [[[-0.7, 0.2, -0.1], [-1.1, 2.3, -0.1], [-0.4, 4.4, 0], [0, 4.25, 0], [0.6, 3.4, 0.2], [0.9, 1.8, 0.2]], 0.06, 40, 6], R]])
  const button = (color, r) => model([['tube', [r, r, 0.2, 24], color, [0, r, 0], [Math.PI / 2, 0, 0]], ['ring', [r * 0.84, 0.06, 24], PAPER, [0, r, 0.11]], ...[-1, 1].flatMap(x => [-1, 1].map(y => ['tube', [r * 0.13, r * 0.13, 0.24, 10], D, [x * r * 0.27, r + y * r * 0.27, 0.01], [Math.PI / 2, 0, 0]]))])
  const cushion = model([['ball', [0.85, 16], R, [0, 0.55, 0], [0, 0, 0], [1, 0.7, 1]], ...range(8, i => ['ring', [0.82, 0.03, 16, Math.PI], '#a31f34', [0, 0.55, 0], [0, i * 0.39, 0], [1, 0.72, 1]]), ...range(6, i => ['tube', [0.025, 0.025, 0.8, 5], '#d5dde6', [Math.cos(i * 1.1) * 0.4, 1.3, Math.sin(i * 1.1) * 0.4], [Math.sin(i * 1.1) * 0.4, 0, -Math.cos(i * 1.1) * 0.4]]), ...range(6, i => ['ball', [0.12, 8], [Y, L, PAPER][i % 3], [Math.cos(i * 1.1) * 0.56, 1.68, Math.sin(i * 1.1) * 0.56]])])
  return diorama([
    [patch, -0.8, 0, -3.8, 4.7, { sway: 0.015, turn: 0.06 }],
    [needle, 2.7, 0, -2.6, 1.12, { turn: -0.2 }],
    [pocket, 4.7, 0, -2.8, 1, { turn: -0.22 }],
    [spool(R, '#b52a3c', '#d9a866'), -4.7, 0, -2.2, 1.35],
    [spool(Y, '#e0a528', '#d9a866'), -3.1, 0, -1.5, 0.85],
    [button(Y, 0.6), 3.5, 0, -1.2, 1, { turn: -0.3 }],
    [button('#3f9a8a', 0.42), -2, 0, -1.2, 1, { turn: 0.25 }],
    [cushion, 1.5, 0, -1.4, 0.85],
  ], group => stack(group, pinked(5.8, 4.6, 15, 12), card(J, R, L, D), ground((c, w) => {
    fill(c, w, '#2d5ca3')
    for (let i = -64; i < 128; i++) line(c, [[i * 12, 0], [i * 12 + w * 0.5, w]], i % 2 ? 'rgba(160,196,240,.2)' : 'rgba(16,34,74,.18)', 4)
    // A street map sewn with white and yellow thread.
    const roads = [[[40, 560], [300, 520], [560, 600], [1000, 500]], [[280, 160], [300, 520], [240, 900]], [[720, 160], [690, 560], [780, 900]], [[60, 760], [480, 740], [960, 780]], [[300, 320], [710, 340], [980, 280]]]
    c.lineJoin = 'round'
    for (const r of roads) {
      line(c, r, 'rgba(19,37,74,.45)', 40)
      line(c, r, '#f4ecdc', 7, [26, 16])
    }
    spot(c, 497, 742, 58, '#3f9a6a')
    c.beginPath()
    c.arc(497, 742, 70, 0, TAU)
    c.lineWidth = 8
    c.strokeStyle = Y
    c.setLineDash([20, 13])
    c.stroke()
    c.setLineDash([])
  })), t => {
    const s = Math.sin(t * 2)
    needle.position.y = 0.35 + s * 0.4
    needle.rotation.z = -0.16 + Math.cos(t * 2) * 0.06
  })
}

export const BENCH = {
  zenia: {
    build: teaTin, style: 'cut', accent: '#8ff0d2', sky: ['#174a4c', '#5fc0a8', '#ffd9c8'], sun: '#fff6e8', sunAt: [-4, 9, 6],
    key: 4, corner: 24, lens: { cut: 0, corner: 90, rim: 26, w: 1.12, h: 1.02, wobble: 0.6 }, size: 0.96, height: 3,
    water: { kind: 7, deep: '#0f4a4a', glow: '#8ff0d2' }, photo: { at: [0.6, 0, -1.2], height: 2.2 },
  },
  lazar: {
    build: willow, style: 'tear', accent: '#e6c880', sky: ['#4a3a20', '#b98f4e', '#f3e6bd'], sun: '#fff4dc', sunAt: [5, 9, 6],
    key: 3, corner: 20, lens: { cut: 0, corner: 400, rim: 28, w: 1.12, h: 1.06, wobble: 1.4 }, size: 0.98, height: 3,
    water: { kind: 1, deep: '#4a5a2c', glow: '#e8d79a' }, photo: { at: [0.7, 0, -1.2], height: 2.2 },
  },
  calin: {
    build: puzzles, style: 'cut', accent: '#ffd35a', sky: ['#1c1440', '#5a3fc0', '#f2a860'], sun: '#fff2dc', sunAt: [-5, 9, 6],
    key: 5, corner: 14, lens: { cut: 1, corner: 50, rim: 24, w: 1.14, h: 1.04, wobble: 0.2 }, size: 0.94, height: 3,
    water: { kind: 0, deep: '#2a1a78', glow: '#ffb04d' }, photo: { at: [-0.9, 0, -1.2], height: 2.2 },
  },
  octav: {
    build: naps, style: 'soft', accent: '#ffa78f', sky: ['#1f5c6b', '#7fb8bd', '#ffe3c2'], sun: '#fff6e8', sunAt: [-5, 9, 6],
    key: 3, corner: 36, lens: { cut: 0, corner: 300, rim: 34, w: 1.14, h: 1.06, wobble: 2.4 }, size: 0.98, height: 3,
    water: { kind: 6, deep: '#1a5262', glow: '#ffb59c' }, photo: { at: [-2.6, 0, -1.2], height: 2.1 },
  },
  nora: {
    build: mending, style: 'cut', accent: '#ff8a94', sky: ['#13254a', '#3f74c0', '#ffd7c4'], sun: '#fff6ea', sunAt: [4, 9, 6],
    key: 4, corner: 12, lens: { cut: 0, corner: 34, rim: 22, w: 1.12, h: 1.02, wobble: 0.5 }, size: 0.95, height: 3,
    water: { kind: 4, deep: '#16367a', glow: '#ff6a7a' }, photo: { at: [-0.3, 0, -1.2], height: 2.2 },
  },
}
