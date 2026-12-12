import * as THREE from './vendor/three.js'

/** Small modelling kit shared by the island worlds. */

export const TAU = Math.PI * 2
export const lerp = (a, b, t) => a + (b - a) * t
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
/** How many responses one figure stands for, so that a large audience still fits on its island. */
export const share = ({ observed, perPost }) => Math.max(1, Math.ceil(Math.max(observed / 300, ...perPost.map(p => p.observed / 40))))
export const ease = t => t * t * (3 - 2 * t)

/** The same "random" arrangement on every visit. */
export function dice(seed) {
  let s = seed >>> 0
  return (a = 1, b) => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    const x = ((t ^ (t >>> 14)) >>> 0) / 4294967296
    return b === undefined ? x * a : a + x * (b - a)
  }
}

export class Spring {
  constructor(x = 0, stiffness = 60, damping = 2 * Math.sqrt(stiffness)) {
    Object.assign(this, { x, goal: x, v: 0, stiffness, damping })
  }
  step(dt, still) {
    if (still) {
      this.x = this.goal
      this.v = 0
      return this.x
    }
    const n = Math.max(1, Math.ceil(dt / 0.01))
    const h = dt / n
    for (let i = 0; i < n; i++) {
      this.v += ((this.goal - this.x) * this.stiffness - this.v * this.damping) * h
      this.x += this.v * h
    }
    return this.x
  }
  set(x) {
    this.x = this.goal = x
    this.v = 0
  }
}

export const paint = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...more })
export const glow = (color, power = 1, more = {}) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), ...more })
export const light = (color, power = 0.5, more = {}) =>
  glow(color, power, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, ...more })

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d)
export const ball = (r, n = 24) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7))
export const tube = (top, bottom, h, n = 20) => new THREE.CylinderGeometry(top, bottom, h, n)
export const cone = (r, h, n = 20) => new THREE.ConeGeometry(r, h, n)
export const ring = (r, w, n = 48, arc = TAU) => new THREE.TorusGeometry(r, w, 12, n, arc)
export const pipe = (points, r, n = 60, sides = 8) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), n, r, sides)

export function polygon(points) {
  const shape = new THREE.Shape()
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)))
  shape.closePath()
  return shape
}
export function roundRect(w, h, r) {
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y).quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r).quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h).quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y)
  return s
}
export const slab = (shape, depth, bevel = 0.06, segments = 3) =>
  new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: segments, curveSegments: 24 })

export function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  draw(ctx, width, height)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  texture.redraw = (...args) => {
    draw(ctx, width, height, ...args)
    texture.needsUpdate = true
  }
  return texture
}

const placed = new THREE.Object3D()
export function matrixOf(at = [0, 0, 0], turn = [0, 0, 0], size = 1) {
  placed.position.set(...at)
  placed.rotation.set(...turn)
  if (Array.isArray(size)) placed.scale.set(...size)
  else placed.scale.setScalar(size)
  placed.updateMatrix()
  return placed.matrix.clone()
}
