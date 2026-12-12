import * as THREE from './vendor/three.js'
import { canvasTexture, dice } from './kit.js'
import { CAST } from './drawings.js'

/** Prints the drawings of each island on card, as standing figures. */
export { CAST }

/* ---------------------------------------------------------------- printing */

/**
 * The print stores no colours. Red is brightness, green says how much of the group
 * colour shows, blue how much of the spot colour.
 */
const INKS = { t: 'rgb(255,255,0)', d: 'rgb(168,255,0)', a: 'rgb(255,0,255)', p: 'rgb(248,0,0)', k: 'rgb(26,0,0)' }

function sheet(cells, width, height, style, zoom) {
  const roll = dice(9)
  const texture = canvasTexture(Math.round(width * zoom) * cells.length, Math.round(height * zoom), c => {
    cells.forEach((cell, i) => {
      c.save()
      c.translate(i * Math.round(width * zoom), 0)
      c.scale(zoom, zoom)
      c.beginPath()
      c.rect(1, 1, width - 2, height - 2)
      c.clip()
      c.lineJoin = style === 'cut' || style === 'pixel' ? 'miter' : 'round'
      c.miterLimit = 2.5
      c.strokeStyle = c.fillStyle = INKS.p
      const parts = cell.map(([role, path]) => [role, new Path2D(path)])
      // The white edge left by the scissors. Torn card is uneven.
      for (const [role, path] of parts) {
        if (role === 'l') continue
        c.lineWidth = style === 'pixel' ? 5 : 8
        c.stroke(path)
        if (style === 'tear') {
          c.setLineDash([roll(3, 7), roll(4, 9), roll(2, 5), roll(3, 8)])
          c.lineWidth = 11.5
          c.stroke(path)
          c.setLineDash([])
        }
      }
      for (const [role, path] of parts) {
        if (role === 'l') {
          c.strokeStyle = INKS.k
          c.lineWidth = 3.6
          c.lineCap = 'round'
          c.stroke(path)
        } else {
          c.fillStyle = INKS[role]
          c.fill(path)
          // A thin ink line keeps neighbours of the same colour apart.
          if (style !== 'pixel' && role !== 'k') {
            c.strokeStyle = 'rgba(26,0,0,.8)'
            c.lineWidth = 2
            c.stroke(path)
          }
        }
      }
      c.restore()
    })
  })
  texture.colorSpace = THREE.NoColorSpace
  texture.repeat.set(1 / cells.length, 1)
  if (style === 'pixel') texture.magFilter = THREE.NearestFilter
  return texture
}

const printed = new Map()
export function cast(id) {
  if (!printed.has(id)) {
    const { style, spot, person, noise, work, gate } = CAST[id] ?? CAST.sorina
    printed.set(id, {
      spot, swarm: Boolean(noise.swarm),
      person: sheet(person, 100, 130, style, 2.4), noise: sheet(noise.cells, 100, 100, style, 2), work: sheet(work, 100, 130, style, 2.4), gate: sheet([gate], 200, 240, style, 2.6),
    })
  }
  return printed.get(id)
}

/** A standing cutout, pivoted at its foot. Several sheets behind each other give the card its thickness. */
export function standee(width, height, depth, layers, base = 0) {
  const position = []
  const normal = []
  const uv = []
  const edge = []
  for (let k = 0; k < layers; k++) {
    const z = depth / 2 - (k / (layers - 1)) * depth
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      position.push((x - 0.5) * width, (y + base) * height, z)
      normal.push(0, 0.25, 0.97)
      uv.push(x, y)
      edge.push(k ? 1 : 0)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1))
  return g
}

/** Printed card, coloured per figure. `pose` chooses the drawing on the sheet. */
export class Troupe extends THREE.InstancedMesh {
  constructor(geometry, count) {
    const spot = { value: new THREE.Color() }
    const material = new THREE.MeshStandardMaterial({ map: new THREE.Texture(), roughness: 1, envMapIntensity: 0, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide })
    material.onBeforeCompile = shader => {
      shader.uniforms.spot = spot
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float pose, edge; varying float vEdge;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.x += pose * mapTransform[0][0]; vEdge = edge;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 spot; varying float vEdge;')
        .replace('#include <map_fragment>', '')
        .replace('#include <color_fragment>', `
          vec4 ink = texture2D(map, vMapUv);
          vec3 tone = mix(mix(vec3(.90, .87, .79), vColor.rgb, ink.g), spot, ink.b);
          diffuseColor = vec4(mix(tone * ink.r * ink.r, vec3(.42, .38, .31), vEdge), ink.a);`)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb * .64; diffuseColor.rgb *= .68;')
    }
    const poses = new THREE.InstancedBufferAttribute(new Float32Array(count), 1)
    geometry.setAttribute('pose', poses)
    super(geometry, material, count)
    Object.assign(this, { poses, spot, castShadow: true, receiveShadow: true, frustumCulled: false })
    const white = new THREE.Color('#fff')
    for (let i = 0; i < count; i++) this.setColorAt(i, white)
  }
  dress(texture, spot) {
    this.material.map = texture
    this.spot.value.set(spot)
  }
  flush(count) {
    this.count = count
    this.instanceMatrix.needsUpdate = this.instanceColor.needsUpdate = this.poses.needsUpdate = true
  }
}
