import { TAU, dice } from './kit.js'
import { circle, cut, diorama, duo, model, set, stack } from './craft.js'
import { PAPER, board, bow, card, fill, flat, ground, hand, herb, line, mug, range, rect, rollingPin, shape, spot, steam, turned } from './parts.js'

/** The kitchen table: clay, bread, dumplings, herbs and colour from onion skins. */

/** Sorina: a breakfast plate with a pottery on it. The pot on the wheel never stops. */
function pottery() {
  const [T, C, W, K] = ['#2f8f8a', '#d9774a', '#f6ead2', '#4a2a1c']
  const pot = model([
    ...turned([[0.35, 0], [0.5, 0.1], [0.78, 0.5], [0.72, 1], [0.5, 1.3], [0.58, 1.5]], [C, '#c9663b']),
    ['tube', [0.5, 0.5, 0.03, 16], K, [0, 1.5, 0]], ['box', [0.08, 0.5, 0.05], W, [0.72, 0.75, 0]],
  ])
  const disc = model([['tube', [1.05, 1.05, 0.16, 24], K], ['box', [0.5, 0.02, 0.1], W, [0.7, 0.09, 0]]])
  const wheel = set(model([
    ['tube', [0.9, 1.3, 0.9, 8], '#8c5a3a', [0, 0.45, 0]], ['tube', [1.5, 1.5, 0.22, 24], '#6b3f28', [0, 0.2, 0]], ['tube', [0.2, 0.2, 0.5, 10], K, [0, 1.05, 0]],
  ]), [disc, 0, 1.3, 0], [pot, 0, 1.38, 0])
  const shelf = model([
    ...[0.9, 2.5, 4.1].map(y => ['box', [5, 0.16, 0.9], '#a8704a', [0, y, 0]]), ...[-2.4, 2.4].map(x => ['box', [0.18, 4.8, 0.8], '#8c5a3a', [x, 2.4, 0]]),
    ...mug(T, [-1.7, 0.98, 0], 1.1), ...mug(C, [-0.5, 0.98, 0], 1.1), ...mug(W, [0.75, 0.98, 0], 1.1), ...mug('#3565a8', [1.75, 0.98, 0], 0.9),
    ...turned([[0.4, 0], [0.6, 0.4], [0.5, 0.9], [0.22, 1.1], [0.3, 1.3]], T, [-1.6, 2.58, 0]),
    // The stack of nesting egg cups.
    ...range(4, i => turned([[0.2, 0], [0.5 - i * 0.05, 0.3]], i % 2 ? C : W, [0, 2.58 + i * 0.2, 0])).flat(),
    ...turned([[0.3, 0], [0.5, 0.5], [0.2, 1], [0.26, 1.2]], '#e8b04a', [1.5, 2.58, 0]),
    ...range(5, i => ['tube', [0.52, 0.4, 0.1, 18], [T, W, C][i % 3], [-1.3, 4.24 + i * 0.1, 0]]), ...mug(C, [0.4, 4.18, 0], 0.9), ...mug(T, [1.6, 4.18, 0]),
  ])
  const kiln = model([
    ['box', [2.4, 2.4, 1.8], '#b5583a', [0, 1.2, 0]],
    ...range(5, y => range(4, x => ['box', [0.52, 0.36, 0.06], (x + y) % 3 ? '#c96f4c' : '#a34c30', [(x - 1.5) * 0.58 + (y % 2) * 0.1 - 0.05, 0.28 + y * 0.46, 0.91]])).flat(),
    ['poly', [[[-0.7, 0.2], [0.7, 0.2], ...bow(0.7, 0, Math.PI, 10, 0, 1.1)], 0.14], K, [0, 0, 0.94]], ['poly', [[[-0.52, 0.3], [0.52, 0.3], ...bow(0.52, 0, Math.PI, 10, 0, 1.1)], 0.1], '*#ff8a2e', [0, 0, 0.99]],
    ['tube', [0.34, 0.4, 1.7, 10], '#6b3f28', [0.5, 3.2, -0.3]], ['box', [2.6, 0.2, 2], K, [0, 2.5, 0]], ...mug(W, [0, 0.36, 1.12], 0.55),
  ])
  const jug = model([
    ...turned([[0.5, 0], [0.82, 0.5], [0.8, 1.2], [0.46, 1.7], [0.6, 2.05]], [W, '#fff6e2']),
    ['poly', [[[0.4, 1.9], [1.05, 2.15], [0.5, 1.65]], 0.4], W], ['ring', [0.5, 0.1, 16], T, [-0.86, 1.15, 0]], ['tube', [0.83, 0.84, 0.22, 16], T, [0, 0.85, 0]],
  ])
  return diorama([
    [shelf, -0.6, 0, -3.7, 1.02],
    [kiln, 3.7, 0, -2.7, 1, { turn: -0.25 }],
    [wheel, -3.7, 0, -1.6, 0.95],
    [jug, 1.5, 0, -1.4, 0.85, { turn: -0.3 }],
    [steam(W), 4, 4, -3.1, 1.6, { drift: 0.2, sway: 0.08 }],
  ], group => stack(group, circle(6.1), card('#e9dcc0', T, C, K), ground((c, w) => {
    fill(c, w, '#e9dcc0')
    const roll = dice(8)
    for (let i = 0; i < 260; i++) spot(c, roll(w), roll(w), roll(1.5, 5), ['#b98a5c', '#8c5a3a', '#d8c39a'][i % 3])
    for (const [r, width, color] of [[440, 26, T], [400, 7, C], [250, 5, '#c9b48c'], [236, 3, '#c9b48c']]) line(c, range(91, i => [w / 2 + Math.cos(i * TAU / 90) * r, w / 2 + Math.sin(i * TAU / 90) * r]), color, width)
    for (let i = 0; i < 36; i++) spot(c, w / 2 + Math.cos(i * TAU / 36) * 358, w / 2 + Math.sin(i * TAU / 36) * 358, 11, i % 2 ? T : C)
  })), t => {
    disc.rotation.y = pot.rotation.y = t * 3.2
    const wide = 1 + Math.sin(t * 0.8) * 0.06
    pot.scale.set(wide, 2 - wide, wide)
  })
}

/** Miron: the same dough in two tins, cut down the middle. */
function bakery() {
  const [K, B, C, R, D] = ['#8a4a1e', '#d08a3e', '#f7e2b4', '#c23b2a', '#3a1f10']
  const slice = k => [[-1.1, 0], [1.1, 0], [1.15, 1.5], [1.5, 1.9], [1.4, 2.6], [0.8, 2.95], [0, 3.02], [-0.8, 2.95], [-1.4, 2.6], [-1.5, 1.9], [-1.15, 1.5]].map(([x, y]) => [x * k, y * k])
  const roll = dice(14)
  const half = (crumb, holes) => model([
    ['poly', [slice(1), 1.1], K, [0, 0, -0.5]], ['poly', [slice(0.89), 0.14], crumb, [0, 0.14, 0.06]],
    ...range(holes, () => ['ball', [roll(0.05, 0.17), 7], '#c99f5c', [roll(-0.85, 0.85), roll(0.4, 2.5), 0.13], [0, 0, roll(3)], [1.3, 1, 0.3]]),
  ])
  const dough = (color, cuts) => model([['ball', [1, 14], color, [0, 0, 0], [0, 0, 0], [1.35, 0.85, 0.72]], ...cuts])
  const loaves = [
    dough(B, range(4, i => ['box', [0.12, 0.12, 0.8], C, [(i - 1.5) * 0.55, 0.78 - Math.abs(i - 1.5) * 0.1, 0.1], [0.1, 0.5, 0]])),
    dough('#a35f28', [['box', [1.5, 0.12, 0.14], C, [0, 0.82, 0.1]]]),
  ]
  const tin = loaf => set(model([['box', [2.9, 1, 1.6], '#6f7a86', [0, 0.5, 0]], ['box', [3.1, 0.12, 1.8], '#9aa6b2', [0, 1, 0]], ['box', [2.7, 0.04, 1.4], D, [0, 1.07, 0]]]), [loaf, 0, 1.1, 0])
  const wheat = cut(220, 620, (c, w, h) => {
    line(c, [[w / 2, h], [w / 2, 120]], '#b8862e', 10)
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
      c.beginPath()
      c.ellipse(w / 2 + s * 30, 100 + i * 42, 15, 34, s * 0.55, 0, TAU)
      c.fillStyle = i % 2 ? '#e8b64a' : '#f2cc6a'
      c.fill()
    }
    spot(c, w / 2, 60, 14, '#f2cc6a', 34)
  })
  const notes = board(2.5, 1.7, (c, w, h) => {
    c.fillStyle = '#fbf3de'
    c.fillRect(0, 0, w, h)
    line(c, [[w / 2, 0], [w / 2, h]], '#d9c49a', 6)
    hand(c, 'TIN A', 50, 90, 62, R)
    hand(c, 'TIN B', 370, 90, 62, '#2f6a5a')
    for (let i = 0; i < 4; i++) for (const x of [50, 370]) line(c, [[x, 160 + i * 60], [x + 190 - i * 22, 160 + i * 60]], '#8a6a4a', 9)
  }, R)
  return diorama([
    [half('#f7e2b4', 26), -2.15, 0, -3.5, 1.35, { turn: 0.12 }],
    [half('#e3bd84', 12), 2.15, 0, -3.5, 1.35, { turn: -0.12 }],
    [tin(loaves[0]), -3.6, 0, -1.4, 0.82, { turn: 0.22 }],
    [tin(loaves[1]), 3.6, 0, -1.4, 0.82, { turn: -0.22 }],
    [notes, 0, 4.1, -3, 0.72, { drift: 0.06 }],
    [rollingPin(1.5, '#e0b27a', R), 0, 0, -1.9, 0.8, { turn: 0.15 }],
    [wheat, -5, 0, -2.6, 3.6, { sway: 0.05 }],
    [wheat, 5, 0, -2.7, 3.2, { sway: 0.06 }],
  ], group => stack(group, slice(1).map(([x, y]) => [x * 4.1, (y - 1.5) * 3.4]), card('#e2b877', R, B, D), ground((c, w) => {
    fill(c, w, '#dcae6c')
    for (let i = 0; i < 9; i++) {
      c.fillStyle = i % 2 ? 'rgba(138,74,30,.14)' : 'rgba(255,240,205,.16)'
      c.fillRect(i * 116, 0, 112, w)
    }
    const r = dice(2)
    for (let i = 0; i < 900; i++) {
      const a = r(TAU)
      const d = r() ** 0.6 * 380
      spot(c, w / 2 + Math.cos(a) * d, w * 0.6 + Math.sin(a) * d * 0.7, r(1, 6), 'rgba(255,250,236,.72)')
    }
    line(c, [[w / 2, 100], [w / 2, w]], R, 8, [34, 20])
  })), t => {
    const rise = Math.sin(t * 0.7) * 0.5 + 0.5
    loaves[0].scale.y = 0.85 + rise * 0.32
    loaves[1].scale.y = 0.85 + (1 - rise) * 0.22
  })
}

/** Iulia: Friday is fold day. */
function dumplings() {
  const [R, D, W, B] = ['#d8412f', '#1c2430', '#fbf0dc', '#d9a85c']
  const steamer = y => [
    ['tube', [1.5, 1.5, 0.8, 24], B, [0, y + 0.4, 0]], ['tube', [1.56, 1.56, 0.14, 24], '#a8743a', [0, y + 0.08, 0]], ['tube', [1.56, 1.56, 0.14, 24], '#a8743a', [0, y + 0.74, 0]],
    ...range(10, i => ['box', [0.1, 0.6, 0.05], '#b98848', [Math.sin(i * 0.628) * 1.51, y + 0.4, Math.cos(i * 0.628) * 1.51], [0, i * 0.628, 0]]),
  ]
  const dumpling = (s, color = W) => model([
    ['ball', [0.9 * s, 14], color, [0, 0.42 * s, 0], [0, 0, 0], [1.25, 0.6, 0.8]],
    ...range(9, i => { const a = (i / 8) * Math.PI; return ['ball', [0.2 * s, 8], i % 2 ? color : '#eed9b4', [Math.cos(a) * 0.95 * s, 0.55 * s + Math.sin(a) * 0.5 * s, 0.05], [0, 0, a], [0.8, 1.3, 0.8]] }),
  ])
  const lid = model([['cone', [1.62, 0.6, 24], '#c8934c', [0, 0.36, 0]], ['tube', [1.6, 1.6, 0.14, 24], '#a8743a'], ['ball', [0.2, 10], R, [0, 0.72, 0]]])
  const tower = set(model([0, 0.84, 1.68].flatMap(steamer)), [dumpling(0.5), -0.7, 2.3, 0.6], [dumpling(0.5), 0.6, 2.3, 0.7], [lid, 0, 2.6, 0])
  // Cut open after cooking, to show the sour cherries.
  const open = model([
    ['poly', [bow(2, 0, Math.PI, 18), 0.8], W], ['poly', [bow(1.6, 0, Math.PI, 16, 0, 0.18), 0.1], '#8a2440', [0, 0, 0.4]],
    ...range(9, i => ['ball', [0.28, 9], i % 3 ? '#b8304e' : '#d95670', [Math.cos(i * 1.3) * (0.4 + (i % 3) * 0.4), 0.7 + Math.abs(Math.sin(i * 2.1)) * 0.6, 0.46]]),
    ...range(11, i => { const a = (i / 10) * Math.PI; return ['ball', [0.3, 8], i % 2 ? '#f3deb8' : W, [Math.cos(a) * 2.02, Math.sin(a) * 2.02, 0], [0, 0, a], [0.8, 1, 1.5]] }),
  ])
  const fold = cut(520, 460, (c, w, h) => {
    c.fillStyle = W
    c.fillRect(30, 30, w - 60, h - 60)
    c.lineWidth = 9
    c.strokeStyle = D
    c.beginPath()
    c.arc(160, 180, 90, 0, TAU)
    c.stroke()
    line(c, [[70, 180], [250, 180]], R, 8, [18, 16])
    c.lineWidth = 9
    c.strokeStyle = D
    c.beginPath()
    c.arc(370, 220, 90, Math.PI, 0)
    c.closePath()
    c.stroke()
    for (let i = 0; i < 5; i++) line(c, [[310 + i * 30, 172], [314 + i * 28, 204]], R, 8)
    hand(c, 'FOLD FRIDAY', 74, 380, 62, D, 380)
  }, { edge: R, rim: 8 })
  return diorama([
    [open, 2.3, 0, -3.2, 1.15, { turn: -0.12 }],
    [tower, -2.7, 0, -2.9, 1.1],
    [steam('#ffffff'), -2.7, 4.3, -3.1, 1.7, { drift: 0.25, sway: 0.1 }],
    [fold, 3.6, 2.9, -3.9, 2.4, { drift: 0.1, turn: -0.1 }],
    [rollingPin(1.6, '#e6bf86', R), 4.2, 0, -1.4, 0.8, { turn: -0.4 }],
    ...range(3, i => [dumpling(0.62, [W, '#cfe3b8', '#f3c9b8'][i]), -4.4 + i * 1.5, 0, -1.15, 1]),
  ], group => stack(group, circle(5.9, 108, a => Math.abs(Math.sin(a * 9)) * 0.42), card('#27313f', R, B, '#0e1218'), ground((c, w) => {
    fill(c, w, D)
    for (let i = 0; i < 60; i++) line(c, [[0, i * 18], [w, i * 18 + 10]], 'rgba(255,255,255,.05)', 4)
    const r = dice(3)
    for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) {
      const [u, v] = [110 + x * 152 + (y % 2) * 40, 330 + y * 138]
      spot(c, u, v, 54, 'rgba(251,240,220,.17)')
      shape(c, bow(46, Math.PI, TAU, 14, u, v), 'rgba(251,240,220,.3)')
    }
    for (let i = 0; i < 500; i++) spot(c, r(w), r(w), r(1, 4), 'rgba(251,240,220,.4)')
  })), t => {
    const puff = Math.max(0, Math.sin(t * 1.4))
    lid.position.y = 2.62 + puff * 0.35
    lid.rotation.z = Math.sin(t * 9) * 0.05 * puff
  })
}

/** Flori: a balcony, measured in handspans. */
function balcony() {
  const [G, L, T, W, S] = ['#2f7a3f', '#8cc152', '#d2693c', '#f5f0dc', '#ffd84a']
  const planter = (color, plants) => model([
    ['box', [3, 0.8, 1], color, [0, 0.4, 0]], ['box', [3.16, 0.16, 1.14], '#b35429', [0, 0.82, 0]], ['box', [2.8, 0.04, 0.8], '#4a2f20', [0, 0.92, 0]],
    ...range(6, i => ['box', [0.05, 0.2, 0.04], W, [-1.25 + i * 0.5, 0.34, 0.52]]), ...plants,
  ])
  const rail = model([
    ['box', [11, 0.18, 0.24], '#2a4a5a', [0, 2.1, 0]], ['box', [11, 0.12, 0.18], '#2a4a5a', [0, 0.3, 0]], ...range(19, i => ['box', [0.09, 1.9, 0.09], '#3a6274', [-5.4 + i * 0.6, 1.15, 0]]),
  ])
  const window = model([
    ['box', [3, 3.8, 0.3], W, [0, 2.5, 0]], ['box', [2.5, 3.3, 0.1], '*#ffe9a0', [0, 2.5, 0.14]], ['box', [0.12, 3.3, 0.14], W, [0, 2.5, 0.2]], ['box', [2.5, 0.12, 0.14], W, [0, 2.8, 0.2]],
    ...[-1, 1].flatMap(s => [['box', [1.1, 3.8, 0.14], '#3f8a7a', [s * 2.1, 2.5, 0.2]], ...range(7, i => ['box', [0.86, 0.1, 0.18], '#2f6a5e', [s * 2.1, 1 + i * 0.5, 0.26]])]),
    ...range(6, i => ['poly', [[[-0.32, 4.5], [0.32, 4.5], [0.3, 5.4], [-0.3, 5.4]], 1], i % 2 ? T : W, [(i - 2.5) * 0.63, 0, 0.4]]),
  ])
  const drops = model(range(7, i => ['ball', [0.09, 6], '*#9fdcff', [1.6 + (i % 3) * 0.16, -i * 0.26, (i % 2) * 0.14 - 0.07]]))
  const can = set(model([
    ['tube', [0.7, 0.8, 1.2, 16], '#3f86c8', [0, 0.6, 0]], ['pipe', [[[0.6, 0.3, 0], [1.1, 0.7, 0], [1.5, 1.2, 0]], 0.12, 10, 8], '#3f86c8'],
    ['cone', [0.3, 0.3, 12], '#2f6aa4', [1.6, 1.3, 0], [0, 0, 2.2]], ['ring', [0.55, 0.08, 16], '#2f6aa4', [-0.5, 0.9, 0]],
  ]), [drops, 0, 1.1, 0])
  const sun = model([
    ['tube', [0.9, 0.9, 0.12, 24], '*' + S, [0, 0, 0], [Math.PI / 2, 0, 0]],
    ...range(12, i => ['box', [0.13, 0.5, 0.06], S, [Math.cos(i * 0.5236) * 1.35, Math.sin(i * 0.5236) * 1.35, 0], [0, 0, i * 0.5236 + Math.PI / 2]]),
  ])
  const ruler = model([['box', [4.6, 0.5, 0.06], S, [0, 0.25, 0]], ...range(12, i => ['box', [0.05, i % 2 ? 0.16 : 0.28, 0.08], '#3a2a10', [-2.1 + i * 0.38, 0.36, 0]])])
  return diorama([
    [window, -2.2, 0, -4, 0.98],
    [sun, 3.4, 4.6, -4, 1, { drift: 0.2 }],
    [rail, 0, 0, -3.2, 0.98],
    [duo('bouquet', ['#1f4a2a', '#8cc152', '#fdf8dc']), 4.8, 0, -2.5, 3.2, { sway: 0.03, turn: -0.15 }],
    [planter(T, [...herb(-0.9, 0.9, 0, [G, L], 1.4), ...herb(0.2, 0.9, 0, ['#5f9a3a', '#a8cf6a'], 1.1), ...herb(1, 0.9, 0, [G, '#4f9a4a'], 1.6)]), -3.8, 0, -1.7, 0.9, { turn: 0.14 }],
    [planter('#c85a7a', [...herb(-0.8, 0.9, 0, [L, '#c8e08a'], 1.2), ...range(5, i => ['ball', [0.2, 8], i % 2 ? S : '#ff8a5a', [-0.1 + i * 0.32, 1.75 + (i % 2) * 0.35, 0.05]]), ...herb(0.6, 0.9, 0, [G, L], 1, 9)]), 3, 0, -1.6, 0.9, { turn: -0.12 }],
    [can, 1.2, 2.5, -1.8, 0.78, { drift: 0.08 }],
    [ruler, -3.8, 0, -1.1, 0.6, { turn: 0.14 }],
  ], group => stack(group, rect(6.2, 4.7, 0.5), card('#e7c9a2', G, T, '#1f3a26'), ground((c, w) => {
    fill(c, w, '#ecd4b0')
    const u = w / 12
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
      if ((x + y) % 2) {
        c.fillStyle = '#d98a5c'
        c.fillRect(x * u, y * u, u, u)
      } else shape(c, range(8, i => { const r = i % 2 ? 9 : 26; return [(x + 0.5) * u + Math.cos(i * TAU / 8) * r, (y + 0.5) * u + Math.sin(i * TAU / 8) * r] }), '#4f8a7a')
    }
    // Daylight, which she logs for every pot.
    for (const x of [130, 330]) shape(c, [[x, 0], [x + 150, 0], [x + 420, w], [x + 270, w]], 'rgba(255,236,150,.36)')
  })), t => {
    const pour = Math.sin(t * 0.8)
    can.rotation.z = -0.22 - Math.max(0, pour) * 0.4
    drops.visible = pour > 0.25
    drops.position.y = 1.1 - ((t * 2.2) % 0.26)
    sun.rotation.z = t * 0.12
  })
}

/** Alva: onion skins, walnut shells, and a month of sun. */
function dyeworks() {
  const [O, N, A, I] = ['#e2a12e', '#6b4630', '#e79a8c', '#5a7a52']
  const cloth = (a, b, seed) => cut(360, 520, (c, w, h) => {
    const roll = dice(seed)
    shape(c, [[24, 30], [w - 24, 30], [w - 30, h - 46], ...range(8, i => [w - 60 - i * 34, h - (i % 2 ? 22 : 46)]), [30, h - 46]], a)
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 5; i++) {
      const y = 100 + i * 80
      c.strokeStyle = b
      c.lineWidth = roll(10, 26)
      c.beginPath()
      c.moveTo(0, y)
      c.bezierCurveTo(w * 0.3, y - 34, w * 0.6, y + 34, w, y)
      c.stroke()
    }
    for (let i = 0; i < 26; i++) spot(c, roll(w), roll(h), roll(4, 17), b)
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = N
    for (const x of [70, w - 90]) c.fillRect(x, 12, 20, 54)
  }, { rim: 7 })
  const sticks = [O, N, A].map(() => model([['tube', [0.07, 0.07, 2.2, 8], '#c08a52', [0.25, 0.7, 0], [0, 0, -0.24]]]))
  const vats = [O, '#8a5c40', A].map((color, i) => set(model([
    ...turned([[0.85, 0], [1, 0.9], [1.05, 1.25]], '#59636b'), ['tube', [0.95, 0.95, 0.06, 20], color, [0, 1.25, 0]],
    ...[-1, 1].map(s => ['ring', [0.2, 0.06, 12], '#3a4248', [s * 1.12, 1, 0]]),
  ]), [sticks[i], 0, 1.2, 0]))
  const rope = model([
    ['pipe', [[[-5.3, 4.6, 0], [0, 4.3, 0], [5.3, 4.6, 0]], 0.05, 24, 6], N],
    ...[-5.3, 5.3].flatMap(x => [['tube', [0.12, 0.16, 5, 8], '#a8704a', [x, 2.5, 0]], ['box', [1, 0.14, 0.14], '#a8704a', [x, 4.6, 0]]]),
  ])
  const onion = model([
    ['ball', [0.6, 12], '#c9752c', [0, 0.55, 0]], ['cone', [0.16, 0.6, 8], O, [0, 1.25, 0]], ...range(5, i => ['ring', [0.59, 0.025, 20, Math.PI], '#8a4a18', [0, 0.55, 0], [0, i * 0.62, 0]]),
  ])
  const swatches = board(2.6, 1.9, (c, w, h) => {
    c.fillStyle = '#fbf5e4'
    c.fillRect(0, 0, w, h)
    ;[[O, '#efc980'], [N, '#8f6d55'], [A, '#f3cfc6'], [I, '#93a98c']].forEach(([a, b], i) => {
      c.fillStyle = a
      c.fillRect(40 + i * 145, 50, 120, 140)
      c.fillStyle = b
      c.fillRect(40 + i * 145, 205, 120, 140)
      spot(c, 100 + i * 145, 56, 11, '#c23b2a')
    })
    hand(c, 'DAY 1 / DAY 30', 40, 425, 54, N, 560)
  }, N)
  return diorama([
    [rope, 0, 0, -3.8, 1],
    [cloth(O, '#f3cf74', 4), -3.6, 1.55, -3.7, 3, { sway: 0.05, pace: 0.8 }],
    [cloth('#8a5c40', '#c99a74', 9), -1.2, 1.4, -3.6, 3, { sway: 0.05, pace: 0.9 }],
    [cloth(A, '#f8d5cb', 12), 1.2, 1.4, -3.7, 3, { sway: 0.05, pace: 0.7 }],
    [cloth('#6f8f66', '#c4d4b2', 21), 3.6, 1.55, -3.6, 3, { sway: 0.05, pace: 0.85 }],
    ...vats.map((v, i) => [v, -4.2 + i * 2, 0, -1.7 + (i % 2) * 0.25, 0.76]),
    [swatches, 3.2, 0, -1.7, 1, { turn: -0.2 }],
    [onion, 5, 0, -1.2, 0.72],
  ], group => stack(group, circle(5.9, 120, a => Math.sin(a * 5) * 0.18 + Math.sin(a * 2 + 1) * 0.3), card('#efe4c8', O, A, N), ground((c, w) => {
    fill(c, w, PAPER)
    for (let i = 0; i < 128; i++) {
      line(c, [[i * 8, 0], [i * 8, w]], 'rgba(140,110,70,.12)', 2)
      line(c, [[0, i * 8], [w, i * 8]], 'rgba(140,110,70,.12)', 2)
    }
    // Every spill kept its ring.
    ;[[O, 250, 560, 150], [A, 620, 700, 170], ['#8a5c40', 800, 430, 110], [I, 420, 850, 100]].forEach(([color, x, y, r]) => {
      c.globalAlpha = 0.5
      spot(c, x, y, r, color)
      c.globalAlpha = 0.35
      spot(c, x + 12, y - 8, r * 0.8, color)
      c.globalAlpha = 1
    })
  })), t => sticks.forEach((s, i) => { s.rotation.y = t * (1.1 + i * 0.2) }))
}

/* ---------------------------------------------------------------- themes */

export const TABLE = {
  sorina: {
    build: pottery, style: 'round', accent: '#7fd8cf', sky: ['#1f5f5c', '#d9774a', '#f9e3bd'], sun: '#fff4e0', sunAt: [-5, 9, 6],
    key: 3, corner: 26, lens: { cut: 0, corner: 400, rim: 28, w: 1.12, h: 1.06, wobble: 1.4 }, size: 0.98, height: 3,
    water: { kind: 1, deep: '#174a48', glow: '#7fd8cf' }, photo: { at: [-1.3, 0, -1.2], height: 2.3 },
  },
  miron: {
    build: bakery, style: 'tear', accent: '#ffc46b', sky: ['#5a2410', '#d08a3e', '#ffe7b8'], sun: '#fff0d2', sunAt: [5, 9, 6],
    key: 4, corner: 24, lens: { cut: 0, corner: 130, rim: 28, w: 1.1, h: 1.04, wobble: 1.4 }, size: 0.96, height: 3,
    water: { kind: 5, deep: '#5a2a12', glow: '#ffbe5c' }, photo: { at: [0, 0, -1.1], height: 2.2 },
  },
  iulia: {
    build: dumplings, style: 'cut', accent: '#ff8d75', sky: ['#10161f', '#b02a22', '#f7c98a'], sun: '#fff2e0', sunAt: [-4, 9, 6],
    key: 7, corner: 20, lens: { cut: 0, corner: 300, rim: 26, w: 1.12, h: 1.04, wobble: 1 }, size: 0.96, height: 3,
    water: { kind: 3, deep: '#4d0f10', glow: '#ff6a4d' }, photo: { at: [0.9, 0, -1.2], height: 2.2 },
  },
  flori: {
    build: balcony, style: 'soft', accent: '#b5e06a', sky: ['#6fb7dc', '#bfe3c8', '#fff3bf'], sun: '#fffbe6', sunAt: [4, 9, 6],
    key: 2, corner: 34, lens: { cut: 0, corner: 90, rim: 30, w: 1.12, h: 1.04, wobble: 2 }, size: 0.94, height: 3,
    water: { kind: 6, deep: '#2a6a4a', glow: '#d2ee8a' }, photo: { at: [-0.5, 0, -1.2], height: 2.3 },
  },
  alva: {
    build: dyeworks, style: 'tear', accent: '#f6b6a6', sky: ['#8a4a5c', '#e79a8c', '#fbe6b4'], sun: '#fff6e6', sunAt: [5, 9, 6],
    key: 3, corner: 30, lens: { cut: 0, corner: 220, rim: 30, w: 1.12, h: 1.06, wobble: 2.4 }, size: 0.98, height: 3,
    water: { kind: 2, deep: '#7a3a44', glow: '#f3bd62' }, photo: { at: [1.4, 0, -1.2], height: 2.2 },
  },
}
