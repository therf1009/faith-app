import { REGIONS as LABELS } from './regions.js'
import { TABLE } from './worlds-table.js'
import { PAPER_WORLDS } from './worlds-paper.js'
import { BENCH } from './worlds-bench.js'
import { OPEN } from './worlds-open.js'
import { CENTER } from './worlds-center.js'

/**
 * The worlds and the map. Each creator has a world about what they make, in the file of
 * their region. A theme holds its builder and its light: `lens` shapes the island's glass,
 * `sky` is the light inside, and `water` is how the sea behaves around it.
 */
export const THEMES = { ...TABLE, ...PAPER_WORLDS, ...BENCH, ...OPEN, ...CENTER }

/**
 * The map has three depths: all regions, one region, one island. A creator belongs to
 * the region named in creators.mjs and takes the next free place there. `at` and `tall`
 * are the centres on wide and narrow screens. `home` marks a region that is a single
 * island: the map goes straight to it. `reach` is its size, wide and narrow. The sea in
 * water.js has room for five regions and 21 islands.
 */
// On a narrow screen the four regions stand in a column without a gap. If the island in the
// middle comes back, it needs room there: -88, -45, 43 and 86.
const SPOTS = {
  table: { at: [-41, -25], tall: [0, -66] },
  paper: { at: [41, -26], tall: [0, -22] },
  bench: { at: [-41, 26], tall: [0, 22] },
  open: { at: [41, 25], tall: [0, 66] },
}
export const REGIONS = [
  ...LABELS.map(region => ({ ...region, ...SPOTS[region.id] })),
  { id: 'center', name: 'notOcto', note: 'Fortnite Shorts and loud keyboards', at: [0, 0], tall: [0, 0], home: 'notocto', reach: [14, 11] },
]
const PLACES = {
  at: [[[0, 0]], [[-9.4, 1.6], [9.4, -1.6]], [[-15, 1.6], [0.6, -3], [15.4, 2.4]], [[-10, -8.5], [10.5, -9.5], [-10.5, 10], [10, 9]], [[-18, -5.5], [0, -11], [18, -6], [-9.8, 11], [9.8, 11]]],
  tall: [[[0, 0]], [[-5.6, -6.2], [5.6, 5.4]], [[-6, -10], [6, 0], [-6, 10]], [[-6.6, -11], [6.6, -6], [-6.6, 4], [6.6, 9]], [[-6.8, -13.5], [6.8, -9.5], [-6.8, 0], [6.8, 4], [-6.8, 13.5]]],
}
/** Where the nth of `count` islands stands. Larger regions continue outward in a spiral. */
export function place(region, n, count, narrow) {
  const [x, z] = narrow ? region.tall : region.at
  const spots = PLACES[narrow ? 'tall' : 'at'][count - 1]
  const [dx, dz] = spots ? spots[n] : [Math.cos(n * 2.4) * 9.5 * Math.sqrt(n), Math.sin(n * 2.4) * 8 * Math.sqrt(n)]
  return [x + dx, z + dz]
}
