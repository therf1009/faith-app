import * as THREE from './vendor/three.js'
import { TAU, canvasTexture, dice } from './kit.js'
import { circle, diorama, display, model, set, stack } from './craft.js'
import { bow, card, fill, flat, ground, line, range, rect, shape, spot, star } from './parts.js'

/** The middle of the map: one real channel, shown with its owner's permission. */

/** notOcto: definitely not an octopus. Short clips, a controller and a very loud keyboard. */
function lair() {
  const [V, L, D, N, G, O, W] = ['#7d4dff', '#b79bff', '#2a1a5e', '#171030', '#b6f03c', '#ff8a4a', '#f6f2ff']

  // The octopus wears a headset and the worst disguise in the shop.
  const arm = (points, r = 0.25) => [['pipe', [points, r, 40, 8], V], ['ball', [r, 10], V, points.at(-1)]]
  const pad = model([
    ['ball', [0.46, 14], N, [-0.62, 0, 0], [0, 0, 0], [1, 1.1, 0.62]], ['ball', [0.46, 14], N, [0.62, 0, 0], [0, 0, 0], [1, 1.1, 0.62]], ['box', [1.3, 0.66, 0.5], N, [0, 0.12, 0]],
    ['box', [0.36, 0.11, 0.08], W, [-0.64, 0.14, 0.3]], ['box', [0.11, 0.36, 0.08], W, [-0.64, 0.14, 0.3]],
    ...[[0, 0.15, G], [0.15, 0, O], [0, -0.15, '#5ad1ff'], [-0.15, 0, '#ff6fb1']].map(([x, y, c]) => ['ball', [0.085, 8], '*' + c, [0.64 + x, 0.14 + y, 0.3]]),
    ...[-0.25, 0.25].map(x => ['tube', [0.13, 0.15, 0.2, 12], L, [x, -0.1, 0.3], [Math.PI / 2, 0, 0]]),
  ])
  const eyes = model([-0.44, 0.44].flatMap(x => [['ball', [0.3, 14], '*#ffffff', [x, 2.9, 1.2], [0, 0, 0], [1, 1.1, 0.5]]]))
  const pupils = model([-0.44, 0.44].map(x => ['ball', [0.14, 10], N, [x, 2.88, 1.36], [0, 0, 0], [1, 1.2, 0.5]]))
  const octo = set(model([
    ['ball', [1.5, 20], V, [0, 2.9, 0], [0, 0, 0], [1, 1.12, 0.94]], ['ball', [1.1, 16], V, [0, 1.55, 0], [0, 0, 0], [1.1, 0.8, 1]],
    ...[[-0.9, 3.9, 0.6, 0.16], [-0.55, 4.2, 0.5, 0.1], [0.95, 3.8, 0.65, 0.13]].map(([x, y, z, r]) => ['ball', [r, 8], L, [x, y, z]]),
    // Round frames, a nose and a moustache.
    ...[-0.44, 0.44].map(x => ['ring', [0.42, 0.075, 24], N, [x, 2.9, 1.34]]), ['box', [0.2, 0.09, 0.1], N, [0, 2.95, 1.4]], ['ball', [0.22, 10], O, [0, 2.6, 1.52], [0, 0, 0], [0.9, 1.2, 1]],
    ['poly', [[[0, 0.1], [0.35, 0.16], [0.75, -0.02], [0.95, 0.18], [0.8, -0.26], [0.35, -0.24], [0, -0.06], [-0.35, -0.24], [-0.8, -0.26], [-0.95, 0.18], [-0.75, -0.02], [-0.35, 0.16]], 0.16], N, [0, 2.3, 1.42]],
    // The headset.
    ['pipe', [bow(1.62, 0.1, Math.PI - 0.1, 12, 0, 2.95).map(([x, y]) => [x, y, 0]), 0.14, 40, 8], N],
    ...[-1.56, 1.56].flatMap(x => [['tube', [0.52, 0.52, 0.36, 18], N, [x, 2.85, 0.05], [0, 0, flat]], ['tube', [0.36, 0.36, 0.42, 18], '*' + G, [x, 2.85, 0.05], [0, 0, flat]]]),
    ['pipe', [[[-1.5, 2.6, 0.3], [-1.35, 2.05, 1], [-0.8, 1.85, 1.45]], 0.05, 20, 6], N], ['ball', [0.12, 8], '*' + G, [-0.78, 1.85, 1.47]],
    ...arm([[-0.7, 1.4, 0.5], [-1.5, 1.2, 1.05], [-1.25, 1.35, 1.65], [-0.82, 1.4, 1.72]]), ...arm([[0.7, 1.4, 0.5], [1.5, 1.2, 1.05], [1.25, 1.35, 1.65], [0.82, 1.4, 1.72]]),
    ...arm([[-0.8, 1.1, 0.2], [-1.8, 0.35, 0.5], [-2.5, 0.26, 0.3], [-2.75, 0.7, 0.2]]), ...arm([[0.8, 1.1, 0.2], [1.8, 0.35, 0.5], [2.4, 0.26, 0.6], [2.7, 0.6, 0.9]]),
    ...arm([[-0.4, 0.9, 0.6], [-0.75, 0.3, 1.1], [-1.2, 0.25, 1.4]], 0.23), ...arm([[0.4, 0.9, 0.6], [0.75, 0.3, 1.1], [1.2, 0.25, 1.4]], 0.23),
  ]), eyes, pupils, [pad, 0, 1.42, 1.95])

  // The keyboard of the ASMR videos. Its keys are pressed in four waves.
  const rows = [8, 8, 8]
  const waves = range(4, () => [])
  rows.forEach((n, r) => range(n, k => {
    const wave = (k * 3 + r * 5) % 4
    waves[wave].push(['slab', [0.4, 0.4, 0.07, 0.2], wave === 1 ? G : wave === 3 ? L : W, [(k - (n - 1) / 2) * 0.47, 0.5, (r - 1.5) * 0.47], [flat, 0, 0]])
  }))
  waves[0].push(['slab', [2.3, 0.4, 0.07, 0.2], O, [0, 0.5, 0.72], [flat, 0, 0]])
  const keys = waves.map(parts => model(parts))
  const keyboard = set(model([['box', [4.1, 0.36, 2.2], D, [0, 0.2, 0]], ['box', [4.2, 0.08, 2.3], '*' + V, [0, 0.07, 0]]]), ...keys)
  keyboard.rotation.x = 0.3

  // A phone that keeps swiping, as tall as the clips it shows.
  const phone = set(model([['slab', [2.1, 3.7, 0.26, 0.24], N, [0, 1.95, 0]], ['box', [0.5, 0.07, 0.04], L, [0, 3.62, 0.14]]]), [display(1.82, 3.3, { mode: 3, inks: ['#3a1f9e', '#8f5cff', '#b6f03c', '#f6f2ff'] }), 0, 1.92, 0.15])

  // A ramp and a wall, put up in a hurry.
  const plank = (w, x, y, z, turn, c = '#c99a5e') => ['box', [w, 0.4, 0.14], c, [x, y, z], turn]
  const fort = model([
    ...range(6, i => plank(2.7, 0, 0.26 + i * 0.46, 0, [0, 0, (i % 3 - 1) * 0.012], i % 2 ? '#b98548' : '#d6ab70')), ...[-1.15, 1.15].map(x => ['box', [0.2, 2.9, 0.12], '#8a5c2c', [x, 1.45, 0.12]]),
    ['box', [0.18, 3.4, 0.1], '#8a5c2c', [0, 1.45, 0.1], [0, 0, 0.75]],
    ...range(6, i => ['box', [2.4, 0.12, 0.46], i % 2 ? '#b98548' : '#d6ab70', [2.35, 0.3 + i * 0.42, 1 - i * 0.36], [0.85, 0, 0]]), ...[1.3, 3.4].map(x => ['box', [0.14, 0.16, 3.2], '#8a5c2c', [x, 1.2, 0.05], [0.85, 0, 0]]),
  ])

  // A crate that never lands.
  const drop = model([
    ['ball', [1, 18], O, [0, 2.7, 0], [0, 0, 0], [1, 1.08, 1]], ...range(5, i => ['ring', [1.02, 0.035, 28], W, [0, 2.7, 0], [0, (i / 5) * Math.PI, 0], [1, 1.08, 1]]), ['tube', [0.28, 0.2, 0.22, 12], N, [0, 1.58, 0]],
    ...[[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([x, z]) => ['pipe', [[[x * 0.4, 1.55, z * 0.4], [x * 0.8, 1.2, z * 0.8], [x, 0.9, z]], 0.025, 8, 4], W]),
    ['box', [1.15, 0.9, 1.15], V, [0, 0.45, 0]], ['box', [1.22, 0.16, 1.22], W, [0, 0.45, 0]], ['poly', [star(0.3), 0.06], '*' + G, [0, 0.45, 0.64]],
  ])

  const cup = model([
    ['box', [0.95, 0.34, 0.75], N, [0, 0.17, 0]], ['tube', [0.12, 0.2, 0.5, 10], '#ffc93d', [0, 0.58, 0]], ['tube', [0.52, 0.24, 0.8, 16], '#ffc93d', [0, 1.2, 0]], ['tube', [0.45, 0.45, 0.03, 16], '#b98210', [0, 1.6, 0]],
    ...[-0.56, 0.56].map(x => ['ring', [0.25, 0.06, 16], '#ffc93d', [x, 1.28, 0]]), ['poly', [star(0.2), 0.06], W, [0, 1.2, 0.46]],
  ])

  // The storm closes in, waits and opens again.
  const storm = new THREE.Mesh(new THREE.TorusGeometry(5.9, 0.05, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(V).multiplyScalar(1.7) }))
  storm.rotation.x = flat
  storm.position.y = 0.06

  return diorama([
    [octo, 0, 0, -2.75, 1.02],
    [fort, -3.9, 0, -3.5, 0.9, { turn: 0.22 }],
    [phone, 3.35, 0, -2.6, 1, { turn: -0.2, sway: 0.015 }],
    [keyboard, -3.7, 0.1, -0.95, 0.82, { turn: 0.2 }],
    [drop, 1.9, 4.9, -4, 0.72, { drift: 0.25, sway: 0.05 }],
    [cup, 4.85, 0, -0.9, 0.78, { turn: -0.2 }],
  ], group => {
    stack(group, circle(6, 80, a => Math.sin(a * 8) * 0.22), card(V, N, G, '#120b2c'), ground((c, w) => {
      // The island seen from the glider: grid, roads, a lake and a few roofs.
      fill(c, w, '#33227a')
      const r = dice(77)
      for (let i = 0; i < 26; i++) spot(c, r(w), r(w), r(30, 110), i % 2 ? 'rgba(125,77,255,.30)' : 'rgba(90,209,160,.22)', r(24, 80))
      for (let i = 1; i < 10; i++) {
        line(c, [[(i * w) / 10, 0], [(i * w) / 10, w]], 'rgba(246,242,255,.13)', 3)
        line(c, [[0, (i * w) / 10], [w, (i * w) / 10]], 'rgba(246,242,255,.13)', 3)
      }
      spot(c, 700, 640, 120, '#5ad1ff', 74)
      spot(c, 700, 640, 92, '#8be2ff', 52)
      line(c, [[90, 560], [260, 600], [400, 760], [560, 800], [720, 900]], '#d9c8ff', 20)
      line(c, [[400, 760], [430, 600], [540, 500]], '#d9c8ff', 14)
      for (const [x, y, s] of [[230, 700, 34], [320, 840, 28], [520, 690, 30], [850, 780, 36], [600, 880, 24]]) {
        shape(c, rect(s, s * 0.8).map(([a, b]) => [x + a, y + b]), '#ff8a4a')
        line(c, [[x - s, y], [x + s, y]], '#b9552a', 5)
      }
      c.beginPath()
      c.arc(w / 2, 640, 330, 0, TAU)
      c.strokeStyle = '#f6f2ff'
      c.lineWidth = 8
      c.setLineDash([26, 16])
      c.stroke()
      c.setLineDash([])
    }))
    group.add(storm)
  }, t => {
    octo.position.y = Math.sin(t * 1.5) * 0.07
    pad.rotation.z = Math.sin(t * 2.3) * 0.12
    // It looks at the phone, then back at you.
    pupils.position.x = Math.sin(t * 0.6) > 0.35 ? 0.11 : 0
    eyes.scale.y = pupils.scale.y = 1
    keys.forEach((k, i) => { k.position.y = -0.13 * Math.max(0, Math.sin(t * 5 + i * 1.57)) ** 6 })
    const close = 0.5 - 0.5 * Math.cos(t * 0.35)
    storm.scale.set(1 - close * 0.14, 1 - close * 0.14, 1)
  })
}

export const CENTER = {
  notocto: {
    build: lair, style: 'cut', accent: '#c3a6ff', sky: ['#0d0826', '#4a2bb0', '#c9a0ff'], sun: '#fff4ff', sunAt: [-4, 9, 7],
    key: 6, corner: 24, lens: { cut: 0, corner: 300, rim: 30, w: 1.12, h: 1.1, wobble: 2.4 }, size: 0.98, large: 1.45, height: 3.4,
    water: { kind: 3, deep: '#24106a', glow: '#b6f03c' }, photo: { at: [2, 0, -0.9], height: 2 },
  },
}
