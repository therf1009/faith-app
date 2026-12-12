/**
 * The only door to the 3D code. app.js imports this file once somebody has signed in,
 * and only then are the map's styles, Three.js and the worlds requested.
 */
export class NoWebGL extends Error {}

function styles() {
  if (document.querySelector('link[href="/map.css"]')) return null
  return new Promise((done, failed) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/map.css', onload: done })
    link.onerror = () => {
      link.remove()
      failed(new Error('The styles of the map did not load'))
    }
    document.head.append(link)
  })
}

/** Takes the creators, `visit(hash)` and `lost()`, and answers with the map. See openMap() in map.js. */
export async function openIsland(options) {
  // Asked first, so that a browser without 3D does not download any of it.
  const probe = document.createElement('canvas').getContext('webgl2')
  if (!probe) throw new NoWebGL('This browser has no WebGL 2')
  probe.getExtension('WEBGL_lose_context')?.loseContext()
  const [{ openMap }] = await Promise.all([import('./map.js'), styles()])
  return openMap(options)
}

/** A worker normally makes the member prints. Load the same small painter here if workers are disabled. */
export const printModule = () => import('./member-print.js')
