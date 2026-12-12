import * as THREE from './vendor/three.js'
import { TAU, canvasTexture, lerp } from './kit.js'
import { cut, model, print, set } from './craft.js'

/** Small things that several islands are made of. Each world stays in the file of its region. */

export const flat = -Math.PI / 2
export const PAPER = '#f4ecdc'
export const range = (n, f) => Array.from({ length: n }, (_, i) => f(i))

/* ---------------------------------------------------------------- printed grounds */

/** A printed ground seen from above: the top of the picture is the back of the island. */
export const ground = draw => ({ ground: print(canvasTexture(1024, 1024, draw), 13) })
/** The layers of a plate: top, two colours between paper, and the dark foot. */
export const card = (a, b, c, deep) => [[a, 0.18, 1], [PAPER, 0.1, 1.045], [b, 0.14, 1], [PAPER, 0.1, 1.03], [c, 0.14, 0.98], [deep, 0.24, 0.93]]
export const fill = (c, w, color) => {
  c.fillStyle = color
  c.fillRect(0, 0, w, w)
}
export const line = (c, points, color, width = 4, dash = []) => {
  c.beginPath()
  points.forEach(([x, y]) => c.lineTo(x, y))
  c.strokeStyle = color
  c.lineWidth = width
  c.setLineDash(dash)
  c.stroke()
  c.setLineDash([])
}
export const shape = (c, points, color) => {
  c.beginPath()
  points.forEach(([x, y]) => c.lineTo(x, y))
  c.fillStyle = color
  c.fill()
}
export const spot = (c, x, y, r, color, s = r) => {
  c.beginPath()
  c.ellipse(x, y, r, s, 0, 0, TAU)
  c.fillStyle = color
  c.fill()
}
/** Handwriting. The font has no ș or ț. */
export const hand = (c, text, x, y, size, color, width) => {
  c.fillStyle = color
  c.font = `400 ${size}px "Permanent Marker"`
  c.fillText(text, x, y, width)
}

/* ---------------------------------------------------------------- outlines */

/** A rectangle from its half width and half height, with cut corners if `r` is given. */
export const rect = (x, y, r = 0) => (r
  ? [[x - r, -y], [x, -y + r], [x, y - r], [x - r, y], [-x + r, y], [-x, y - r], [-x, -y + r], [-x + r, -y]]
  : [[x, -y], [x, y], [-x, y], [-x, -y]])
export const star = (r, k = 0.45, n = 5, x = 0, y = 0) => range(n * 2, i => {
  const a = (i / (n * 2)) * TAU + Math.PI / 2
  const q = i % 2 ? r * k : r
  return [x + Math.cos(a) * q, y + Math.sin(a) * q]
})
/** Points on an arc. */
export const bow = (r, from = 0, to = Math.PI, n = 14, x = 0, y = 0) => range(n + 1, i => {
  const a = lerp(from, to, i / n)
  return [x + Math.cos(a) * r, y + Math.sin(a) * r]
})

/* ---------------------------------------------------------------- parts for model() */

/** Anything turned on a wheel or a lathe, from [radius, height] pairs. Returns a list of parts. */
export const turned = (profile, color, [x, y, z] = [0, 0, 0], n = 16) => profile.slice(1).map(([r, h], i) => {
  const [r0, h0] = profile[i]
  return ['tube', [r, r0, Math.max(0.01, h - h0), n], Array.isArray(color) ? color[i % color.length] : color, [x, y + (h + h0) / 2, z]]
})
export const mug = (color, [x, y, z], s = 1, inside = '#3d2418') => [
  ['tube', [0.42 * s, 0.36 * s, 0.8 * s, 14], color, [x, y + 0.4 * s, z]], ['tube', [0.35 * s, 0.35 * s, 0.03, 14], inside, [x, y + 0.81 * s, z]],
  ['ring', [0.23 * s, 0.07 * s, 14], color, [x + 0.46 * s, y + 0.42 * s, z]],
]
/** A leaf that stands on its point. */
export const leaf = (l, w, color, at, turn) => ['poly', [[[0, 0], [w * 0.8, l * 0.35], [w * 0.7, l * 0.7], [0, l], [-w * 0.7, l * 0.7], [-w * 0.8, l * 0.35]], 0.05], color, at, turn]
export const herb = (x, y, z, colors, h = 1.1, n = 7) => range(n, i => leaf(h * (0.75 + (i % 3) * 0.16), 0.2, colors[i % colors.length], [x + (i - (n - 1) / 2) * 0.1, y, z + (i % 2) * 0.08], [0, (i % 3) * 0.5 - 0.5, ((n - 1) / 2 - i) * 0.24]))

/* ---------------------------------------------------------------- finished models */

/** A rolling pin that lies on the ground. */
export const rollingPin = (length, body, grip) => model([
  ['tube', [0.3, 0.3, length, 16], body, [0, 0.3, 0], [0, 0, flat]],
  ...[-1, 1].flatMap(s => [['tube', [0.12, 0.12, 0.5, 10], grip, [s * (length / 2 + 0.22), 0.3, 0], [0, 0, flat]], ['ball', [0.17, 10], grip, [s * (length / 2 + 0.5), 0.3, 0]]]),
])
/** A spool of thread, about 1.7 high. */
export const spool = (thread, shade, wood) => model([
  ['tube', [0.62, 0.62, 0.18, 18], wood, [0, 0.09, 0]], ['tube', [0.62, 0.62, 0.18, 18], wood, [0, 1.6, 0]],
  ...range(7, i => ['tube', [i % 2 ? 0.46 : 0.49, i % 2 ? 0.46 : 0.49, 0.19, 18], i % 2 ? shade : thread, [0, 0.28 + i * 0.19, 0]]),
])
/** A pencil that stands on its point, about 3.7 high. */
export const pencil = (color, tip = '#23262d') => model([
  ['tube', [0.2, 0.2, 2.7, 6], color, [0, 1.9, 0]], ['cone', [0.2, 0.56, 6], '#f0d0a0', [0, 0.28, 0], [Math.PI, 0, 0]], ['cone', [0.08, 0.22, 6], tip, [0, 0.1, 0.005], [Math.PI, 0, 0]],
  ['tube', [0.22, 0.22, 0.2, 10], '#b9bfc9', [0, 3.32, 0]], ['tube', [0.2, 0.2, 0.26, 10], '#e58a8a', [0, 3.54, 0]],
])
/** Two wisps of steam or smoke, as a paper cutout. */
export const steam = color => cut(220, 420, (c, w, h) => {
  c.strokeStyle = color
  c.lineWidth = 34
  c.lineCap = 'round'
  for (const x of [70, 150]) {
    c.beginPath()
    c.moveTo(x, h - 40)
    c.bezierCurveTo(x - 70, h - 150, x + 70, h - 240, x, 60)
    c.stroke()
  }
}, { rim: 6 })
/** A drawing on a stiff sheet that stands on its own. `draw` gets a canvas 640 wide. */
export const board = (w, h, draw, back = '#8f5a26') => {
  const map = canvasTexture(640, Math.round((640 * h) / w), draw)
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 1, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.35, envMapIntensity: 0 }))
  return set(model([['box', [w + 0.18, h + 0.18, 0.14], back, [0, h / 2, -0.09]]]), [face, 0, h / 2, 0])
}
