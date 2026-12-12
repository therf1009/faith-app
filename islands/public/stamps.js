import * as THREE from './vendor/three.js'
import { loadArt } from './craft.js'
import { Liquid } from './liquid.js'
import { World } from './scene.js'

/**
 * A tool, not a part of any page. It photographs each island on an empty background, for the
 * pictures in stamps/ that the pages show wherever a person is named. After changing an
 * island, open the app, sign in and run this in the browser's console:
 *
 *   (await import('/stamps.js')).save(await (await fetch('/api/cases')).json())
 *
 * It downloads one file per person. An island is borrowed from its world and put back unchanged.
 */
const SIZE = 480
let studio = null

function open(world) {
  const { renderer } = world.liquid
  const scene = new THREE.Scene()
  scene.environment = world.scene.environment
  scene.environmentIntensity = world.scene.environmentIntensity
  // The same set of lights as on the map, so no material has to be compiled again.
  const sun = new THREE.DirectionalLight('#ffffff', 2.15)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.05
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 })
  const lamp = new THREE.PointLight('#ffffff', 0, 22, 1.8)
  lamp.position.set(0, 4.5, 4)
  scene.add(new THREE.HemisphereLight('#ffffff', '#3a3a40', 0.95), sun, sun.target, lamp)
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 100)
  camera.position.set(0, 20, 27)
  camera.lookAt(0, 1.1, 0)
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.HalfFloatType, samples: 4 })
  return { renderer, scene, sun, lamp, camera, target }
}

async function stamp(world, id) {
  const island = world.byId.get(id)
  if (!island) return null
  studio ??= open(world)
  const { renderer, scene, sun, lamp, camera, target } = studio
  const { group, items } = island.world
  const springs = items.map(i => ({ ...i.open }))
  const home = group.parent
  scene.add(group)
  island.world.update(0, 0, { up: 1, lean: 0.24, size: 1.22, still: true })
  sun.color.set(island.theme.sun)
  sun.position.set(...island.theme.sunAt).multiplyScalar(2.4)
  lamp.color.set(island.theme.accent)
  lamp.intensity = island.theme.key * 1.4

  const clear = renderer.getClearColor(new THREE.Color())
  const alpha = renderer.getClearAlpha()
  renderer.setClearColor('#000000', 0)
  renderer.shadowMap.needsUpdate = true
  renderer.setRenderTarget(target)
  renderer.render(scene, camera)
  const raw = new Uint16Array(SIZE * SIZE * 4)
  renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, raw)
  renderer.setRenderTarget(null)
  renderer.setClearColor(clear, alpha)
  renderer.shadowMap.needsUpdate = true

  home.add(group)
  items.forEach((i, n) => Object.assign(i.open, springs[n]))

  const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE })
  const c = canvas.getContext('2d')
  const image = c.createImageData(SIZE, SIZE)
  const half = THREE.DataUtils.fromHalfFloat
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const from = ((SIZE - 1 - y) * SIZE + x) * 4
    const to = (y * SIZE + x) * 4
    const a = Math.min(1, half(raw[from + 3]))
    if (a <= 0) continue
    for (let j = 0; j < 3; j++) image.data[to + j] = 255 * Math.min(1, Math.max(0, half(raw[from + j]) / a)) ** (1 / 2.2)
    image.data[to + 3] = 255 * a
  }
  c.putImageData(image, 0, 0)
  return canvas.toDataURL('image/webp', 0.86)
}

/** One picture per person, as `{ id: data URL }`. */
export async function photograph(people) {
  await loadArt()
  const world = new World(new Liquid(document.createElement('canvas')), people, { still: true })
  const pictures = {}
  for (const { id } of people) pictures[id] = await stamp(world, id)
  world.liquid.renderer.dispose()
  return pictures
}

export async function save(people) {
  for (const [id, href] of Object.entries(await photograph(people))) {
    Object.assign(document.createElement('a'), { href, download: id + '.webp' }).click()
    await new Promise(done => setTimeout(done, 300))
  }
}
