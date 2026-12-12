/**
 * Liquid glass for things that lie above the page. The shader in liquid.js only sees the
 * scene, so a menu that posts slide under needs this one: it bends whatever the browser
 * has drawn behind the element, text included. Browsers that cannot do this show frost.
 */

const NS = 'http://www.w3.org/2000/svg'
const able = Boolean(navigator.userAgentData?.brands.some(b => b.brand === 'Chromium')) && CSS.supports('backdrop-filter', 'url(#a)')
let count = 0

/** Red and green say how far each pixel is pushed: outward at the rim, not at all inside. */
function bend(w, h, radius, rim) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h })
  const c = canvas.getContext('2d')
  const image = c.createImageData(w, h)
  const r = Math.min(radius, w / 2, h / 2)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = x + 0.5 - w / 2
    const py = y + 0.5 - h / 2
    const qx = Math.abs(px) - w / 2 + r
    const qy = Math.abs(py) - h / 2 + r
    const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
    const depth = r - out - Math.min(Math.max(qx, qy), 0)
    const k = Math.max(0, 1 - depth / rim) ** 2.2
    const [nx, ny] = out > 0 ? [Math.max(qx, 0) / out, Math.max(qy, 0) / out] : qx > qy ? [1, 0] : [0, 1]
    const i = (y * w + x) * 4
    image.data[i] = 128 - Math.sign(px) * nx * k * 127
    image.data[i + 1] = 128 - Math.sign(py) * ny * k * 127
    image.data[i + 2] = 128
    image.data[i + 3] = 255
  }
  c.putImageData(image, 0, 0)
  return canvas.toDataURL()
}

const made = new WeakMap()
export function lens(node, { radius = 30, rim = 20, power = 46, blur = 3 } = {}) {
  if (!able || !node) return
  const w = Math.round(node.offsetWidth)
  const h = Math.round(node.offsetHeight)
  const old = made.get(node)
  if (!w || !h || old?.size === w + 'x' + h) return
  old?.svg.remove()
  const id = 'lens-' + ++count
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('class', 'defs')
  svg.setAttribute('width', 0)
  svg.setAttribute('height', 0)
  svg.setAttribute('aria-hidden', 'true')
  svg.innerHTML = `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
    <feImage href="${bend(w, h, radius, rim)}" x="0" y="0" width="${w}" height="${h}" result="map"/>
    <feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="soft"/>
    <feDisplacementMap in="soft" in2="map" scale="${power}" xChannelSelector="R" yChannelSelector="G"/></filter>`
  // Kept inside the element, so it leaves together with it.
  node.append(svg)
  node.style.backdropFilter = `url(#${id}) saturate(1.35)`
  made.set(node, { svg, size: w + 'x' + h })
}
