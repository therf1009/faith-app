/** Small helpers that the page and the 3D code share. Nothing here may import Three.js. */

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
/** How many responses one figure stands for, so that a large audience still fits on its island. */
export const share = ({ observed, perPost }) => Math.max(1, Math.ceil(Math.max(observed / 300, ...perPost.map(p => p.observed / 40))))
/** Lower case without accents, so that "iasi" finds Iași. */
export const fold = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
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
