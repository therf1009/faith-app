import * as THREE from './vendor/three.js'

/**
 * Liquid glass. The 3D scene is rendered to a texture, then every glass shape on
 * screen (islands, panels, droplets) is drawn as one distance field. Shapes that
 * come close flow into each other, bend the light at their rim and carry a highlight.
 */

const MAX = 30

const fragment = /* glsl */ `
precision highp float;
#define MAX ${MAX}
uniform sampler2D tScene;
uniform vec2 uRes;
uniform int uCount;
uniform bool uBack;        // one more shape, after the others, drawn behind them
uniform vec4 uRect[MAX];   // centre x, centre y, half width, half height, in CSS pixels
uniform vec4 uForm[MAX];   // corner, chamfer 0..1, frost 0..1, goo in pixels
uniform vec4 uTint[MAX];   // rgb, amount
uniform vec4 uMove[MAX];   // wobble in pixels, rim width, glow, seed
uniform float uTime, uGlitch, uDim, uRest; // uRest: how far the scene steps back behind a page
uniform vec2 uLight;
uniform vec3 uAccent;
varying vec2 vUv;

struct Glass { float d; vec4 tint; float frost; float rim; float glow; float goo; };

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

float roundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r;
}
float cutBox(vec2 p, vec2 b, float c) {
  p = abs(p) - b;
  p = p.y > p.x ? p.yx : p;
  p.y += c;
  float k = 1. - sqrt(2.);
  if (p.y < 0. && p.y + p.x * k < 0.) return p.x;
  if (p.x < p.y) return (p.x + p.y) * .7071;
  return length(p);
}
float shape(int i, vec2 p) {
  vec4 r = uRect[i], f = uForm[i], m = uMove[i];
  vec2 q = p - r.xy;
  float s = m.w;
  if (m.x > .05) q += m.x * vec2(
    sin(q.y * .017 + uTime * 1.9 + s) + .5 * sin(q.y * .041 - uTime * 2.6 + s * 2.),
    cos(q.x * .015 + uTime * 1.6 + s * 3.) + .5 * cos(q.x * .037 + uTime * 2.9 + s));
  float c = min(f.x, min(r.z, r.w));
  return f.y > .5 ? cutBox(q, r.zw, c) : roundBox(q, r.zw, c);
}
Glass field(vec2 p) {
  Glass g = Glass(1e4, vec4(0.), 0., 20., 0., 1.);
  for (int i = 0; i < MAX; i++) {
    if (i >= uCount) break;
    float d = shape(i, p);
    float k = max(min(g.d > 9e3 ? 1. : g.goo, 400.), 1.);
    k = max(.5 * (k + uForm[i].w), .5);
    float h = clamp(.5 + .5 * (d - g.d) / k, 0., 1.);
    g.d = mix(d, g.d, h) - k * h * (1. - h);
    g.tint = mix(uTint[i], g.tint, h);
    g.frost = mix(uForm[i].z, g.frost, h);
    g.rim = mix(uMove[i].y, g.rim, h);
    g.glow = mix(uMove[i].z, g.glow, h);
    g.goo = mix(uForm[i].w, g.goo, h);
  }
  return g;
}

vec3 tone(vec3 c) {
  // Flat poster colours stay exact. Only highlights are rolled off.
  const float a = .82;
  vec3 hi = a + (1. - a) * tanh((c - a) / (1. - a) * .55);
  c = mix(c, hi, step(a, c));
  return pow(max(c, 0.), vec3(1. / 2.2));
}
vec3 take(vec2 uv, float lod) {
  uv = clamp(uv, .001, .999);
  // Four taps hide the blocks of a single mip level.
  vec2 e = lod < .4 ? vec2(0.) : exp2(lod) * .75 / uRes;
  return .25 * (textureLod(tScene, uv + e * vec2(.9, .3), lod).rgb + textureLod(tScene, uv + e * vec2(-.3, .9), lod).rgb
    + textureLod(tScene, uv + e * vec2(-.9, -.3), lod).rgb + textureLod(tScene, uv + e * vec2(.3, -.9), lod).rgb);
}
vec3 bloom(vec2 uv) {
  vec3 b = textureLod(tScene, uv, 3.5).rgb * .5 + textureLod(tScene, uv, 5.).rgb * .3 + textureLod(tScene, uv, 6.5).rgb * .2;
  return b * b * .16;
}

/** Bends, frosts, tints and lights what lies under one piece of glass. */
vec3 coat(vec2 uv, Glass g, vec2 n, vec3 under) {
  float len = length(n);
  n = len > 1e-4 ? n / len : vec2(0., -1.);
  float rim = max(g.rim, 1.);
  float t = clamp(-g.d / rim, 0., 1.);
  vec2 off = -n * pow(1. - t, 3.2) * rim * 1.3;
  off.y = -off.y;
  vec2 ruv = off / uRes;
  float lod = g.frost * mix(2.2, 5.4, t);
  vec3 glass = vec3(take(uv + ruv * .88, lod).r, take(uv + ruv, lod).g, take(uv + ruv * 1.13, lod).b);
  glass = tone(glass + bloom(uv));
  glass = mix(glass, g.tint.rgb, g.tint.a * mix(.72, 1., t));

  // Rim light, its echo on the far side, and a thin film of colour.
  float lit = dot(n, normalize(uLight));
  float line = smoothstep(2.4, .2, abs(g.d + 1.3));
  float broad = pow(1. - t, 3.);
  vec3 film = .5 + .5 * cos(6.2831 * (vec3(0., .33, .67) + lit * .55 + t * .9 + uTime * .03));
  glass += line * (.16 + .84 * pow(max(lit, 0.), 2.) + .42 * pow(max(-lit, 0.), 3.));
  glass += broad * (.10 * max(lit, 0.) + .05) * mix(vec3(1.), film, .75);
  glass += g.glow * uAccent * (broad * .55 + line * .6);
  glass *= 1. - .16 * smoothstep(.0, .5, 1. - abs(t - .35) * 3.);
  return mix(under, glass, smoothstep(.8, -.8, g.d));
}

void main() {
  vec2 uv = vUv;
  if (uGlitch > .001) {
    float beat = floor(uTime * 18.);
    float row = floor(uv.y * mix(9., 42., hash(vec2(beat, 3.))));
    float hit = step(1. - uGlitch * .75, hash(vec2(row, beat)));
    uv.x += hit * (hash(vec2(beat, row)) - .5) * .22 * uGlitch;
    uv.y += step(.965, hash(vec2(beat, 7.))) * .03 * uGlitch;
  }
  vec2 p = vec2(uv.x, 1. - uv.y) * uRes;
  float split = uGlitch * .012;
  vec3 base = textureLod(tScene, uv, 0.).rgb;
  if (split > 0.) base = vec3(textureLod(tScene, uv + vec2(split, 0.), 0.).r, base.g, textureLod(tScene, uv - vec2(split, 0.), 0.).b);
  if (uRest > .001) base = mix(base, take(uv, uRest * 3.4), min(uRest * 4., 1.));
  vec3 col = tone(base + bloom(uv)) * (1. - uRest * .62);

  // The island being entered swells behind everything else.
  if (uBack) {
    int i = uCount;
    Glass back = Glass(shape(i, p), uTint[i], uForm[i].z, uMove[i].y, uMove[i].z, 1.);
    if (back.d < 1.5) {
      const float e = 1.2;
      vec2 n = vec2(shape(i, p + vec2(e, 0.)), shape(i, p + vec2(0., e))) - back.d;
      col = coat(uv, back, n, col);
    }
  }
  Glass g = field(p);
  if (g.d < 60. && g.d > -1.5) {
    float shade = field(p - vec2(0., 10.)).d;
    col *= 1. - .42 * exp(-max(shade, 0.) / 20.) * smoothstep(0., .25, g.tint.a + .12);
  }
  if (g.d < 1.5) {
    const float e = 1.2;
    col = coat(uv, g, vec2(field(p + vec2(e, 0.)).d, field(p + vec2(0., e)).d) - g.d, col);
  }

  col *= 1. - .035 * step(.5, fract(p.y * .25));
  col += (hash(p + fract(uTime) * 91.) - .5) * .045;
  vec2 v = vUv - .5;
  col *= 1. - dot(v, v) * .55;
  col *= 1. - uDim;
  gl_FragColor = vec4(col, 1.);
}`

/** Four sprung edges. The leading edge runs ahead of the trailing one, so a moving shape stretches. */
export class Shape {
  constructor(options = {}) {
    Object.assign(this, {
      corner: 28, cut: 0, frost: 1, goo: 10, tint: [0.03, 0.03, 0.03], tintAmount: 0.6, rim: 22, glow: 0,
      wobble: 0, stiffness: 190, damping: 23, follow: false,
    }, options)
    this.seed = Math.random() * 50
    this.edge = [0, 0, 0, 0]
    this.speed = [0, 0, 0, 0]
    this.goal = [0, 0, 0, 0]
    this.energy = 0
    this.alive = true
  }
  jump(l, t, r, b) {
    this.edge = [l, t, r, b]
    this.goal = [l, t, r, b]
    this.speed = [0, 0, 0, 0]
    return this
  }
  to(l, t, r, b) {
    this.goal = [l, t, r, b]
    return this
  }
  step(dt, still) {
    if (still) {
      this.edge = [...this.goal]
      this.energy = 0
      return
    }
    const steps = Math.max(1, Math.ceil(dt / 0.008))
    const h = dt / steps
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < 4; i++) {
        const gap = this.goal[i] - this.edge[i]
        // Edges 0 and 1 lead when moving towards the top left, 2 and 3 otherwise.
        const leads = i < 2 ? gap < 0 : gap > 0
        const k = this.stiffness * (leads ? 1.35 : 0.72)
        this.speed[i] += (gap * k - this.speed[i] * this.damping) * h
        this.edge[i] += this.speed[i] * h
      }
    }
    const pace = Math.abs(this.speed[0]) + Math.abs(this.speed[1]) + Math.abs(this.speed[2]) + Math.abs(this.speed[3])
    const target = Math.min(pace / 240, 9)
    this.energy += (target - this.energy) * Math.min(1, dt * (target > this.energy ? 12 : 2.6))
  }
}

export class Liquid {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.target = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
    })
    const vectors = () => Array.from({ length: MAX }, () => new THREE.Vector4())
    this.uniforms = {
      tScene: { value: this.target.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uCount: { value: 0 }, uBack: { value: false },
      uRect: { value: vectors() }, uForm: { value: vectors() }, uTint: { value: vectors() }, uMove: { value: vectors() },
      uTime: { value: 0 }, uGlitch: { value: 0 }, uDim: { value: 0 }, uRest: { value: 0 }, uLight: { value: new THREE.Vector2(-0.5, -0.8) },
      uAccent: { value: new THREE.Color(0.776, 1, 0.1) },
    }
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms, fragmentShader: fragment, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    })
    this.screen = new THREE.Scene()
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
    quad.frustumCulled = false
    this.screen.add(quad)
    this.flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.quality = 1
    this.slow = 0
  }

  resize(width, height) {
    this.width = width
    this.height = height
    const ratio = Math.min(devicePixelRatio || 1, 1.75)
    this.renderer.setPixelRatio(ratio * Math.max(this.quality, 0.7))
    this.renderer.setSize(width, height, false)
    // The sea and the islands are drawn a little softer than the glass and the text above them.
    const scale = Math.min(ratio * 0.82, 1.3) * this.quality
    this.target.setSize(Math.max(2, Math.round(width * scale)), Math.max(2, Math.round(height * scale)))
    this.uniforms.uRes.value.set(width, height)
  }

  /** Lowers the resolution when frames stay slow, so motion survives on weak laptops. */
  watch(dt) {
    if (dt > 0.2) return
    this.slow = this.slow * 0.97 + (dt > 0.021 ? 1 : 0) * 0.03
    if (this.slow > 0.6 && this.quality > 0.5) {
      this.quality -= 0.15
      this.slow = 0
      this.resize(this.width, this.height)
    }
  }

  render(world, shapes, time, behind = null) {
    const u = this.uniforms
    let n = 0
    const put = s => {
      const [l, t, r, b] = s.edge
      const w = (r - l) / 2
      const h = (b - t) / 2
      if (n >= MAX || w < 1 || h < 1) return
      u.uRect.value[n].set(l + w, t + h, w, h)
      u.uForm.value[n].set(s.corner, s.cut, s.frost, s.goo + s.energy * 5)
      u.uTint.value[n].set(...s.tint, s.tintAmount)
      u.uMove.value[n].set(s.wobble + s.energy, s.rim, s.glow, s.seed)
      n++
    }
    for (const s of shapes) if (n < MAX - 1) put(s)
    u.uCount.value = n
    if (behind) put(behind)
    u.uBack.value = n > u.uCount.value
    u.uTime.value = time
    world.reflect()
    this.renderer.setRenderTarget(this.target)
    this.renderer.render(world.scene, world.camera)
    this.renderer.setRenderTarget(null)
    this.renderer.render(this.screen, this.flat)
  }
}
