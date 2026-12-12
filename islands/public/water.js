import * as THREE from './vendor/three.js'
import { dice, lerp } from './kit.js'

/**
 * The sea between the islands. The feed lies drowned under it, so old posts still
 * glitch through. Every island bends the same water towards its own character, and
 * the borders between two islands carry the current.
 */

export const LEVEL = -0.5
const MAX = 21

const fragment = /* glsl */ `
#define MAX ${MAX}
uniform sampler2D feed, mirror;
uniform float time, flood, env;
uniform int count;
uniform vec4 isle[MAX];   // x, z, radius, presence
uniform int kind[MAX];
uniform sampler2D grain;  // layered noise in red, plain noise in green
uniform vec3 deep[MAX], glow[MAX];
uniform vec4 zone[5];     // x, z, radius, brightness
uniform vec2 res;
uniform vec4 wake;
uniform vec3 eye, sun, horizon;
varying vec3 vPos;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { return texture2D(grain, p / 64.).g; }
float fbm(vec2 p) { return texture2D(grain, p / 16.).r; }
// Slope (xy) and height (z) of the open sea: a few long swells and some chop.
vec3 swell(vec2 p) {
  vec3 o = vec3(0.);
  vec2 d = vec2(.8, .6);
  float f = .22, a = .5;
  for (int i = 0; i < 6; i++) {
    float w = dot(p, d) * f + time * (.55 + f * .7) + float(i) * 1.7;
    float s = exp(sin(w) - 1.);
    o.z += a * s;
    o.xy += d * f * a * s * cos(w) * 2.4;
    p += d * s * a * .55;
    d = mat2(-.46, .89, -.89, -.46) * d;
    f *= 1.62; a *= .62;
  }
  return o;
}
// Thin, branching discharge.
float bolt(vec2 p, float w) {
  float a = abs(fbm(p + vec2(time * .31, -time * .23)) - .47);
  float b = abs(fbm(p * 1.9 - vec2(time * .4, time * .17) + 9.) - .47);
  return w / (a + w) * w / (a + w) + .5 * pow(w / (b + w), 2.6);
}

void main() {
  vec2 p = vPos.xz;

  // The flood runs outward and eats the print with a ragged, charged edge.
  float reach = length(p * vec2(.8, 1.)) + (fbm(p * .16 + time * .1) - .5) * 26.;
  float front = flood * 190. - 16. - reach;
  if (front < 0.) discard;
  float rim = exp(-front * .42) * (1. - smoothstep(.75, .98, flood));

  // Whose water is this? Neighbours melt into each other along a moving border.
  vec2 q = p + 5. * (vec2(fbm(p * .13 + time * .05), fbm(p * .13 + 31. - time * .04)) - .5);
  float w[MAX];
  float sum = 0., first = 0., second = 0., presence = 0., shore = 1e3;
  vec2 away = vec2(0.);
  for (int i = 0; i < MAX; i++) {
    w[i] = 0.;
    if (i >= count) break;
    vec4 s = isle[i];
    if (s.w < .01) continue;
    float d = distance(q, s.xy);
    w[i] = exp(-d * .42) * s.w;
    sum += w[i];
    presence = max(presence, s.w * smoothstep(s.z * 3.4, s.z * 1.1, d));
    float edge = distance(p, s.xy) - s.z * s.w;
    if (edge < shore) { shore = edge; away = normalize(p - s.xy + 1e-4); }
  }
  vec3 body = vec3(0.), lamp = vec3(0.);
  float K[8];
  for (int i = 0; i < 8; i++) K[i] = 0.;
  for (int i = 0; i < MAX; i++) {
    if (i >= count) break;
    if (w[i] == 0.) continue;
    w[i] /= max(sum, 1e-9);
    body += deep[i] * w[i];
    lamp += glow[i] * w[i];
    K[kind[i]] += w[i];
    if (w[i] > first) { second = first; first = w[i]; } else second = max(second, w[i]);
  }
  float k = sum > 1e-9 ? presence : 0.;
  float seam = smoothstep(.5, .0, first - second) * smoothstep(0., .25, presence) * step(.01, second);
  float sharp = smoothstep(.35, .9, K[0]) * k, calm = smoothstep(.2, .9, K[1]) * k, dots = smoothstep(.3, .9, K[2]) * k, groove = smoothstep(.3, .9, K[3]) * k;
  float pixel = smoothstep(.35, .85, K[4]) * k, vein = smoothstep(.25, .9, K[5]) * k, bloom = smoothstep(.25, .9, K[6]) * k, flow = smoothstep(.3, .9, K[7]) * k;

  // Sharp water breaks into facets, pixel water snaps to a grid. Both slide in from open sea.
  vec2 at = p;
  if (sharp > .001) {
    vec2 g = p / 1.5, c = vec2(0.);
    float m = 9.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 n = floor(g) + vec2(x, y);
      vec2 o = n + .5 + .42 * sin(time * .35 + 6.28 * vec2(hash(n), hash(n + 7.)));
      float d = dot(o - g, o - g);
      if (d < m) { m = d; c = o; }
    }
    at = mix(at, c * 1.5, sharp);
  }
  if (pixel > .001) at = mix(at, (floor(p / .62) + .5) * .62, pixel);
  vec3 s = swell(at) * vec3(vec2(1. - .7 * calm - .45 * vein + sharp * .7), 1.);

  // Rings: ripples where it is calm, record grooves around the music.
  float ring = max(shore, 0.);
  s.xy += away * cos(ring * 2.1 - time * 1.5) * .34 * exp(-ring * .16) * (calm + .35 * (1. - sharp) * k);
  s.xy += away * cos(ring * 10.) * .3 * groove * exp(-ring * .09);
  float beat = fract(time * .55);
  s.xy += away * sin((ring - beat * 16.) * 2.4) * exp(-abs(ring - beat * 16.) * 1.3) * (1. - beat) * 1.1 * groove;
  float d0 = distance(p, wake.xy);
  s.xy += normalize(p - wake.xy + 1e-3) * sin((d0 - wake.z) * 1.6) * exp(-abs(d0 - wake.z) * .5) * wake.w * .9;

  vec3 n = normalize(vec3(-s.x, 1.35, -s.y));
  vec3 v = normalize(eye - vPos);
  float far = length(eye - vPos);
  float fres = .05 + .95 * pow(1. - max(dot(n, v), 0.), 4.);

  // Depth, with the drowned feed under it.
  vec3 sea = mix(vec3(.004, .010, .012), vec3(.010, .030, .034), s.z);
  vec3 ink = mix(sea, body * (.44 + 1.05 * s.z), k * .94);
  vec2 fuv = vec2(p.x / 112. + .5, .5 - p.y / 70.) + n.xz * .012;
  float row = floor(fuv.y * 70.), tick = floor(time * 7.);
  fuv.x += step(.95, hash(vec2(row, tick))) * (hash(vec2(tick, row)) - .5) * .05;
  float word = fuv.x > 0. && fuv.x < 1. && fuv.y > 0. && fuv.y < 1. ? texture2D(feed, fuv).g : 0.;
  ink += word * mix(vec3(.011, .019, .017), lamp * .022, k) * (1. - env);

  // Character: fat on broth, gold in marble, light in living water.
  vec3 c = ink;
  if (dots > .01) {
    // Printed water: the swell decides how large each dot is.
    vec2 g = mat2(.707, -.707, .707, .707) * p * 1.5;
    float d = length(fract(g) - .5);
    c += lamp * smoothstep(.07, -.03, d - .06 - .40 * s.z) * .30 * dots;
  }
  if (sharp > .01) {
    // A projected grid runs over the shards.
    vec2 g = abs(fract(p * .42 + vec2(0., time * .22)) - .5);
    c += lamp * smoothstep(.028, .0, .5 - max(g.x, g.y)) * .42 * sharp;
  }
  if (flow > .01) {
    // Packets of light on parallel lanes.
    float lane = floor(p.y * 1.25);
    float run = fract(p.x * .06 * (1. + hash(vec2(lane, 2.))) - time * (.12 + .25 * hash(vec2(lane, 5.))) + hash(vec2(lane, 8.)));
    c += lamp * smoothstep(.13, .0, abs(fract(p.y * 1.25) - .5)) * (smoothstep(.72, 1., run) * .9 + .07) * flow;
  }
  if (vein > .01) {
    float m = abs(fbm(p * .26 + 2. * fbm(p * .2 + time * .02)) - .5);
    c = mix(c, body * (.75 + .6 * s.z), vein * .62);
    c += lamp * vec3(1., .72, .34) * pow(.016 / (m + .016), 1.5) * vein * .8;
  }
  if (bloom > .01) {
    float m = fbm(p * .3 + 3. * vec2(fbm(p * .16 + time * .06), fbm(p * .16 - time * .05 + 4.)));
    c += lamp * pow(smoothstep(.42, .8, m), 2.) * .55 * bloom;
    vec2 g = p * 1.5, id = floor(g);
    float b = hash(id + 2.);
    c += lamp * step(.8, b) * smoothstep(.16, .0, length(fract(g) - .5 - .28 * sin(time * .5 + b * 40.))) * (.5 + .5 * sin(time * 1.6 + b * 60.)) * 1.5 * bloom;
  }
  if (pixel > .01) c += lamp * step(.95, hash(floor(p / .62) + floor(time * 1.5) * 3.)) * .2 * pixel;
  c += lamp * pow(s.z, 3.) * .09 * k;

  // Reflections of the islands, then of the sky.
  vec2 uv = gl_FragCoord.xy / res;
  vec4 m = texture2D(mirror, clamp(uv + vec2(n.x, n.z * .6) * .075, .002, .998));
  vec3 sky = mix(mix(vec3(.020, .032, .038), lamp * .20, k * .6), horizon, env);
  c = mix(c, sky, clamp(fres * 1.15 + .04, 0., 1.));
  c = mix(c, m.rgb, m.a * (.44 + .4 * fres) * (1. - .55 * vein));
  vec3 h = normalize(v + normalize(sun));
  c += (mix(vec3(.8, .95, .9), lamp, .55 * k)) * pow(max(dot(n, h), 0.), 190.) * 1.5 * (1. - .85 * smoothstep(70., 130., far));

  // Contact: a dark line under the card and foam that comes and goes.
  c *= 1. - .6 * exp(-max(shore, 0.) * 1.7) * k;
  float foam = smoothstep(.16, .0, abs(shore - .75 - .35 * sin(time * .8 + fbm(p) * 7.) - fbm(p * 1.4 + time * .2) * .8));
  c += mix(vec3(.5, .55, .5), lamp, .65) * foam * .28 * k;

  // Current: it lives on the borders and flickers.
  float live = smoothstep(.38, .72, noise(vec2(time * 2.3, floor(time * 9.) * .37) + floor(q * .09) * 5.));
  float charge = bolt(q * .15, .0065) * (seam * 1.35 + .035 * (1. - k)) * (.25 + live);
  c += mix(vec3(.50, 1., .10), lamp * 1.15 + .12, .55 * k) * charge * 3.2 * (1. - env * .72);
  c += vec3(.62, 1., .14) * (rim * 1.6 + rim * bolt(p * .22, .02) * 5.);

  // Regions, seen from far away: a charged coastline drawn on the water.
  for (int i = 0; i < 5; i++) {
    if (zone[i].w < .01) continue;
    vec2 to = (p - zone[i].xy) * vec2(1., 1.22);
    float a = atan(to.y, to.x);
    float e = length(to) - zone[i].z - (fbm(vec2(cos(a), sin(a)) * 1.7 + float(i) * 9. + time * .05) - .5) * 7.;
    float lit = zone[i].w;
    c += vec3(.62, 1., .14) * (smoothstep(.34, .0, abs(e)) * .75 + exp(-abs(e) * .55) * .12 * lit + smoothstep(0., -9., e) * .028 * lit) * min(lit, 1.4);
  }

  // Infection: dead pixels travel along the same borders.
  vec2 cell = floor(p * 2.1);
  float sick = step(.997 - seam * .02, hash(cell + floor(time * 4. + hash(cell.yx) * 4.) * 1.3)) * smoothstep(.45, .65, fbm(p * .11 + time * .07));
  c += mix(vec3(.55, .9, .1), lamp, k * .6) * sick * .42 * (1. - env * .8);

  // Distance.
  float haze = smoothstep(45., 190., far);
  c = mix(c, horizon, haze * env);
  c *= 1. - .85 * smoothstep(62., 128., length(p * vec2(.86, 1.2))) * (1. - env);
  gl_FragColor = vec4(c, smoothstep(0., .5, front));
}`

/** One small tile of noise, read many times, is far cheaper than computing noise per pixel. */
function grain() {
  const size = 512
  const data = new Float32Array(size * size * 4)
  const roll = dice(77)
  const layer = (cells, weight, channel) => {
    const grid = Float32Array.from({ length: cells * cells }, () => roll())
    const step = cells / size
    for (let y = 0; y < size; y++) {
      const v = y * step
      const j = Math.floor(v)
      const fy = (v - j) ** 3 * ((v - j) * ((v - j) * 6 - 15) + 10)
      const below = j * cells
      const above = ((j + 1) % cells) * cells
      for (let x = 0; x < size; x++) {
        const u = x * step
        const i = Math.floor(u)
        const fx = (u - i) ** 3 * ((u - i) * ((u - i) * 6 - 15) + 10)
        const next = (i + 1) % cells
        data[(y * size + x) * 4 + channel] += weight * lerp(lerp(grid[below + i], grid[below + next], fx), lerp(grid[above + i], grid[above + next], fx), fy)
      }
    }
  }
  layer(16, 0.5, 0)
  layer(32, 0.25, 0)
  layer(64, 0.125, 0)
  layer(128, 0.0625, 0)
  layer(64, 1, 1)
  const t = new THREE.DataTexture(Uint16Array.from(data, THREE.DataUtils.toHalfFloat), size, size, THREE.RGBAFormat, THREE.HalfFloatType)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}

export class Water {
  constructor(renderer, feed) {
    this.renderer = renderer
    this.mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0 })
    const colours = () => Array.from({ length: MAX }, () => new THREE.Color(0, 0, 0))
    this.uniforms = {
      feed: { value: feed }, mirror: { value: this.mirror.texture }, time: { value: 0 }, flood: { value: 0 }, env: { value: 0 }, count: { value: 0 },
      isle: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }, deep: { value: colours() }, glow: { value: colours() },
      grain: { value: grain() }, kind: { value: new Int32Array(MAX) },
      zone: { value: Array.from({ length: 5 }, () => new THREE.Vector4()) },
      res: { value: new THREE.Vector2(1, 1) }, wake: { value: new THREE.Vector4() }, eye: { value: new THREE.Vector3() }, sun: { value: new THREE.Vector3(0, 1, 0) }, horizon: { value: new THREE.Color() },
    }
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.ShaderMaterial({
      uniforms: this.uniforms, fragmentShader: fragment, transparent: true, depthWrite: true,
      vertexShader: 'varying vec3 vPos; void main() { vec4 p = modelMatrix * vec4(position, 1.); vPos = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    }))
    this.mesh.rotation.x = -Math.PI / 2
    this.mesh.position.y = LEVEL
    this.mesh.renderOrder = -1
    this.camera = new THREE.PerspectiveCamera()
    this.camera.matrixWorldAutoUpdate = false
    this.flip = new THREE.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * LEVEL, 0, 0, 1, 0, 0, 0, 0, 1)
    // A mirrored view turns every triangle around, so the facing test is turned as well.
    const { state } = renderer
    const set = state.setMaterial.bind(state)
    this.turned = false
    state.setMaterial = (material, clockwise) => set(material, this.turned ? !clockwise : clockwise)
  }

  /** Tells the sea where the nth island is and how it wants the water around it. */
  island(n, { water }, x, z, radius, presence) {
    const u = this.uniforms
    u.isle.value[n].set(x, z, radius, presence)
    u.kind.value[n] = water.kind
    u.deep.value[n].set(water.deep)
    u.glow.value[n].set(water.glow)
    u.count.value = Math.max(u.count.value, n + 1)
  }

  resize(width, height) {
    this.uniforms.res.value.set(width, height)
    this.mirror.setSize(Math.max(2, width >> 1), Math.max(2, height >> 1))
  }

  /** Draws what stands above the surface once more, upside down. */
  reflect(scene, camera, hidden) {
    const { renderer } = this
    const eye = this.camera
    const shown = hidden.filter(o => o.visible)
    shown.forEach(o => { o.visible = false })
    eye.matrixWorldInverse.multiplyMatrices(camera.matrixWorldInverse, this.flip)
    eye.matrixWorld.copy(eye.matrixWorldInverse).invert()
    eye.projectionMatrix.copy(camera.projectionMatrix)
    // The near plane becomes the surface, so nothing below it can show.
    const e = eye.projectionMatrix.elements
    plane.set(up, -LEVEL).applyMatrix4(eye.matrixWorldInverse)
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
    corner.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14])
    clip.multiplyScalar(2 / clip.dot(corner))
    e[2] = clip.x
    e[6] = clip.y
    e[10] = clip.z + 1
    e[14] = clip.w
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
    const { autoUpdate } = renderer.shadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.getClearColor(old)
    const alpha = renderer.getClearAlpha()
    renderer.setClearColor(0x000000, 0)
    renderer.setRenderTarget(this.mirror)
    this.turned = true
    renderer.clear()
    renderer.render(scene, eye)
    this.turned = false
    renderer.setClearColor(old, alpha)
    renderer.shadowMap.autoUpdate = autoUpdate
    shown.forEach(o => { o.visible = true })
  }
}
const plane = new THREE.Plane()
const up = new THREE.Vector3(0, 1, 0)
const clip = new THREE.Vector4()
const corner = new THREE.Vector4()
const old = new THREE.Color()
