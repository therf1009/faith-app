import * as THREE from './vendor/three.js'
import { canvasTexture, dice } from './kit.js'

/**
 * The small cast of each island: its audience, its noise, its works and its doorways.
 * They are cut from the same card as the scenery. Colour still carries the meaning,
 * so one part of every drawing is left blank and takes the colour of its group.
 *
 * Drawings are lists of [role, path]. Roles: t takes the group colour, d is the same
 * in shade, a is the island's spot colour, p is bare paper, k is ink, l is an ink line.
 */

const disc = (x, y, r, s = r) => `M${x - r} ${y}a${r} ${s} 0 1 0 ${2 * r} 0a${r} ${s} 0 1 0 ${-2 * r} 0Z`
const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`
/** An arm: a bar between two points. */
const limb = (x1, y1, x2, y2, w = 11) => {
  const l = Math.hypot(x2 - x1, y2 - y1)
  const a = ((y2 - y1) / l) * w * 0.5
  const b = ((x2 - x1) / l) * w * 0.5
  return `M${x1 + a} ${y1 - b}L${x2 + a} ${y2 - b}L${x2 - a} ${y2 + b}L${x1 - a} ${y1 + b}Z`
}
/** A cog wheel. */
const teeth = (x, y, r, n) => 'M' + Array.from({ length: n * 4 }, (_, i) => {
  const a = (i / (n * 4)) * 6.2832
  const k = i % 4 < 2 ? r : r * 0.78
  return `${(x + Math.cos(a) * k).toFixed(1)} ${(y + Math.sin(a) * k).toFixed(1)}`
}).join('L') + 'Z'
/** Pixel drawings are written as rows. */
const sprite = (rows, size, left = 2, top = 0) => {
  const roles = {}
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== '.') (roles[c] ??= []).push(box(left + x * size, top + y * size, size + 0.2, size + 0.2))
  }))
  return Object.entries(roles).map(([role, list]) => [role, list.join('')])
}

/* ---------------------------------------------------------------- drawings */

const swimmer = 'M33 126L39 80L44 60H57L62 80L68 126H54L51 100L47 126Z'
const shades = 'M36 33H64V41H54L50 37L46 41H36Z'
const angular = 'M50 20L63 28L61 45L50 52L38 45L37 28Z'

const robe = 'M50 126C22 126 19 120 23 100C27 76 34 60 50 60C66 60 73 76 77 100C81 120 78 126 50 126Z'
const cook = 'M25 126V94C25 75 35 68 50 68C65 68 75 75 75 94V126Z'
const jacket = 'M29 126L27 88Q29 70 50 70Q71 70 73 88L71 126Z'
const coat = 'M26 126C24 100 29 73 50 72C71 73 76 100 74 126Z'
const petals = (x, y, r) => [0, 1, 2, 3, 4].map(i => disc(x + Math.cos(i * 1.257) * r, y + Math.sin(i * 1.257) * r, r * 0.62)).join('')
const leaf = (x, y, a, s = 1) => {
  const c = Math.cos(a) * 26 * s
  const d = Math.sin(a) * 26 * s
  return `M${x} ${y}Q${x + c * 0.5 - d * 0.42} ${y + d * 0.5 + c * 0.42} ${x + c} ${y + d}Q${x + c * 0.5 + d * 0.42} ${y + d * 0.5 - c * 0.42} ${x} ${y}Z`
}

export const CAST = {
  /** A beach crowd with neon sticks. The noise is a fleet of drones. */
  vlad: {
    style: 'cut', spot: '#8a2bff',
    person: [
      [['t', limb(42, 66, 22, 30)], ['t', limb(58, 66, 80, 28)], ['a', limb(22, 34, 14, 4, 7) + limb(80, 32, 90, 4, 7)], ['t', swimmer], ['t', angular], ['a', 'M38 84H63L67 108H53L51 98L48 108H35Z'], ['k', shades]],
      [['t', limb(58, 70, 72, 60)], ['k', box(69, 34, 5, 92)], ['t', swimmer], ['t', angular], ['a', 'M22 40L70 4L98 34L84 33L74 41L60 34L48 43L36 37Z'], ['l', 'M70 6L48 41M70 6L74 40'], ['k', 'M37 40H63L60 47H54L50 44L46 47H40Z']],
      [['a', 'M70 126L62 66L72 10L84 66L78 126Z'], ['l', 'M72 22V120'], ['t', limb(58, 68, 74, 84)], ['t', swimmer], ['t', angular], ['p', 'M30 30L50 10L69 30L50 25Z'], ['k', shades]],
    ],
    noise: { swarm: true, cells: [0, 1].map(q => [
      ['k', limb(50, 50, 18, 26, 8) + limb(50, 50, 82, 26, 8) + limb(50, 50, 18, 74, 8) + limb(50, 50, 82, 74, 8)],
      ['t', [[18, 24], [82, 24], [18, 72], [82, 72]].map(([x, y]) => q ? `M${x - 16} ${y - 3}L${x + 16} ${y - 3}L${x + 16} ${y + 3}L${x - 16} ${y + 3}Z` : `M${x - 8} ${y - 3}L${x + 8} ${y - 3}L${x + 8} ${y + 3}L${x - 8} ${y + 3}Z`).join('')],
      ['t', 'M50 28L70 44L64 68L36 68L30 44Z'], ['k', 'M40 44H60L56 56H44Z'], ['a', 'M46 47H54V53H46Z'],
    ]) },
    work: [
      [['t', 'M8 12L92 8L94 122L6 124Z'], ['a', 'M50 18L60 42L92 34L70 54L86 82L58 70L50 96L42 70L14 82L30 54L8 34L40 42Z'], ['k', 'M12 102H88V112H12Z']],
      [['t', 'M8 12L92 8L94 122L6 124Z'], ['a', 'M12 78L34 34L50 62L68 26L89 78Z'], ['k', box(16, 88, 68, 9) + box(16, 103, 44, 9)], ['p', 'M18 18H36L27 34Z']],
    ],
    gate: [['t', 'M8 236L26 66L2 48L44 42L30 6L70 30L100 0L130 30L170 6L156 42L198 48L174 66L192 236H150L142 84L100 62L58 84L50 236Z'], ['a', 'M100 10L118 46L100 38L82 46ZM44 52L90 34L50 72ZM156 52L110 34L150 72Z'], ['k', 'M22 120L50 112V126L21 134ZM18 170L49 162V176L17 184ZM150 112L180 120L181 134L151 126ZM151 162L183 170L184 184L152 176Z']],
  },

  /** Cinema guests in 3D glasses. The noise is people filming the screen. */
  alma: {
    style: 'cut', spot: '#d4213c',
    person: [
      [['t', jacket], ['t', disc(50, 46, 17)], ['k', 'M33 34Q50 18 67 34L64 28Q50 14 36 28Z'], ['p', 'M30 40H70V54H54L50 48L46 54H30Z'], ['a', 'M33 43H47V51H33Z'], ['k', 'M53 43H67V51H53Z'], ['p', 'M36 84H64L60 118H40Z'], ['a', 'M42 84H47V118H44ZM53 84H58L56 118H53Z'], ['p', disc(40, 80, 7) + disc(50, 77, 8) + disc(60, 80, 7)]],
      [['t', limb(68, 84, 82, 58, 12)], ['t', jacket], ['t', disc(48, 48, 16)], ['k', 'M28 42Q30 22 50 24Q68 24 68 40Z'], ['a', 'M70 50L98 34V74L70 62Z'], ['k', box(62, 50, 10, 12)], ['p', 'M42 72L50 84L58 72L50 70Z']],
      [['t', limb(32, 88, 24, 46, 12)], ['t', limb(68, 88, 76, 46, 12)], ['k', box(14, 18, 72, 30)], ['p', 'M14 4H30L38 16H22ZM46 4H62L70 16H54Z'], ['k', 'M30 4H46L54 16H38ZM62 4H78L86 16H70Z'], ['a', box(22, 28, 30, 6)], ['t', jacket], ['t', disc(50, 60, 14)], ['k', 'M36 56Q38 44 50 44Q62 44 64 56Z']],
    ],
    noise: { cells: [
      [['t', 'M14 34H70V72H14Z'], ['t', 'M70 46L92 34V72L70 60Z'], ['k', disc(38, 53, 13)], ['p', disc(38, 53, 5)], ['a', disc(60, 42, 5)], ['k', box(24, 24, 22, 10)]],
      [['t', 'M14 30L34 24L38 32L46 22L88 28L84 46L76 50L82 60L78 78L30 72L14 78L18 58L26 54L16 48Z'], ['l', 'M36 36L34 68'], ['a', 'M48 40H74V48H48Z'], ['k', box(46, 56, 22, 6)]],
    ] },
    work: [
      [['t', box(8, 8, 84, 116)], ['a', disc(50, 48, 28)], ['k', 'M34 78L42 44L50 36L58 44L66 78Z'], ['k', box(16, 86, 68, 10) + box(28, 101, 44, 5) + box(34, 110, 32, 5)]],
      [['k', box(8, 8, 84, 116)], ['t', box(22, 14, 56, 46)], ['t', box(22, 68, 56, 46)], ['p', [12, 28, 44, 60, 76, 92, 108].map(y => box(11, y, 8, 9) + box(81, y, 8, 9)).join('')], ['a', 'M42 26L62 37L42 48Z' + 'M42 80L62 91L42 102Z']],
    ],
    gate: [['t', box(16, 70, 34, 166) + box(150, 70, 34, 166)], ['a', 'M6 20H194V80H6Z'], ['p', box(20, 32, 160, 36)], ['k', box(32, 40, 56, 8) + box(96, 40, 72, 8) + box(32, 54, 96, 7) + box(136, 54, 32, 7)], ['p', [14, 36, 58, 80, 102, 124, 146, 168, 186].map(x => disc(x, 24, 4) + disc(x, 76, 4)).join('')], ['a', 'M50 80H150L146 92Q138 108 128 92Q120 108 110 92Q100 108 90 92Q82 108 72 92Q62 108 54 92Z'], ['k', box(22, 110, 22, 60) + box(156, 110, 22, 60)]],
  },

  /** Badges, briefcases and one sky dancer. The noise is flyers. */
  costin: {
    style: 'tear', spot: '#2f62ff',
    person: [
      [['t', jacket], ['p', 'M40 70H60L50 98Z'], ['a', 'M47 74H53L56 94L50 102L44 94Z'], ['t', disc(50, 48, 16)], ['k', 'M33 46C32 26 68 26 67 46C58 38 42 38 33 46Z'], ['k', 'M66 100H94V122H66Z'], ['l', 'M74 100V94H86V100'], ['t', disc(72, 98, 6)]],
      [['t', 'M38 126C44 104 30 96 38 76C42 66 40 60 40 50H60C60 62 64 70 60 84C56 98 66 108 62 126Z'], ['t', limb(40, 70, 12, 48, 10) + limb(60, 70, 88, 38, 10)], ['t', disc(50, 42, 14, 16)], ['a', 'M40 30L34 8L46 24L50 4L54 24L66 8L60 30Z'], ['k', disc(45, 42, 3) + disc(56, 42, 3)], ['a', 'M36 94H62V102H36ZM38 112H64V120H38Z']],
      [['k', box(72, 30, 5, 96)], ['a', 'M50 6H98V40H50Z'], ['p', 'M74 10L78 20L88 20L80 26L83 36L74 30L65 36L68 26L60 20L70 20Z'], ['t', limb(64, 84, 74, 72, 11)], ['t', jacket], ['t', disc(46, 50, 15)], ['l', 'M38 70L46 92L56 70'], ['p', box(38, 92, 18, 22)], ['k', box(42, 98, 10, 4) + box(42, 105, 10, 4)]],
    ],
    noise: { cells: [
      [['t', 'M16 26L80 12L90 74L26 88Z'], ['k', 'M28 34L72 25L74 34L30 43Z'], ['l', 'M33 54L76 45M36 66L70 59'], ['a', disc(74, 66, 11)]],
      [['t', 'M14 40C30 20 44 50 60 30C70 20 82 24 88 30L80 84C66 72 56 92 40 76C30 70 22 74 10 82Z'], ['l', 'M28 48C40 40 48 56 64 44M26 62C40 54 48 70 66 58'], ['a', 'M62 62L78 56L76 72L62 76Z']],
    ] },
    work: [
      [['t', box(8, 8, 84, 116)], ['a', box(16, 16, 68, 48)], ['p', disc(50, 40, 18)], ['k', 'M44 30L62 40L44 50Z'], ['k', box(16, 74, 68, 10) + box(16, 92, 50, 7) + box(16, 106, 34, 7)]],
      [['t', box(8, 8, 84, 116)], ['a', 'M8 8H92V60L8 92Z'], ['k', box(18, 22, 46, 12) + box(18, 42, 30, 12)], ['p', disc(68, 98, 17)], ['k', 'M60 98L66 105L78 91L75 88L66 98L63 95Z']],
    ],
    gate: [['t', 'M6 236V92C6 34 46 6 100 6C154 6 194 34 194 92V236H148V96C148 66 130 52 100 52C70 52 52 66 52 96V236Z'], ['a', 'M6 130H52V164H6ZM148 130H194V164H148ZM20 48L50 72L70 56L52 18ZM180 48L150 72L130 56L148 18Z'], ['p', 'M72 14H128L122 46H78Z'], ['k', 'M100 17L104 26L114 26L106 32L109 42L100 36L91 42L94 32L86 26L96 26Z'], ['l', 'M6 200H52M148 200H194']],
  },

  /** Buyers drawn in pixels. The noise is bugs. */
  mihnea: {
    style: 'pixel', spot: '#ff5f4d',
    person: [
      sprite(['....aaaa....', '...aaaaaa...', '...tttttt...', '...tkttkt...', '...tttttt...', '....tttt....', '.tttttttttt.', '.ttaattaatt.', '.ttttttttt..', '.tt.tttt.tt.', '....tttt....', '...tttttt...', '...tt..tt...', '...tt..tt...', '..kkk..kkk..'], 8, 2, 6),
      sprite(['..........tt', '....kkkk..tt', '...kkkkkk.aa', '...tttttt.tt', '...tkttkt.tt', '...tttttttt.', '....ttttttt.', '.ttttttttt..', '.ttppppptt..', '.ttpkkkpt...', '..tppppp....', '...tttttt...', '...tt..tt...', '...tt..tt...', '..kkk..kkk..'], 8, 2, 6),
      sprite(['............', '...kkkkkk...', '..kkkkkkkk..', '..kttttttk..', '..aatttaaa..', '..aatttaaa..', '...tttttt...', '..tttttttt..', '.ttttttttt..', '.ttkkkkktt..', '...kakak....', '...tttttt...', '...tt..tt...', '...tt..tt...', '..kkk..kkk..'], 8, 2, 6),
    ],
    noise: { swarm: true, cells: [
      sprite(['..t.....t..', '...t...t...', '..ttttttt..', '.tt.ttt.tt.', 'ttttttttttt', 't.ttttttt.t', 't.t.....t.t', '...tt.tt...'], 8.4, 4, 16),
      sprite(['..t.....t..', 't..t...t..t', 't.ttttttt.t', 'tttktttkttt', 'ttttttttttt', '..ttttttt..', '..t.....t..', '.t.......t.'], 8.4, 4, 16),
    ] },
    work: [
      sprite(['kkkkkkkkkkkk', 'kakpkppppppk', 'kkkkkkkkkkkk', 'ktttttttttttk'.slice(0, 12), 'ktaaaaattttk', 'kttttttttttk', 'ktkkkkkkkttk', 'ktkkkkktttk'.padEnd(12, 'k'), 'kttttttttttk', 'ktaaaattttkk', 'ktaaaatttttk', 'kttttttttttk', 'kkkkkkkkkkkk'], 8, 2, 10),
      sprite(['kkkkkkkkkkkk', 'kakpkppppppk', 'kkkkkkkkkkkk', 'kkkttttttkkk', 'kkkttkktttkk', 'ktttttttattk', 'ktkkttkkattk', 'ktkkttkktttk', 'kttttttttttk', 'ktakktaakttk', 'kttkktttkttk', 'kttttttttttk', 'kkkkkkkkkkkk'], 8, 2, 10),
    ],
    gate: [['t', 'M8 236V8H192V236H152V56H48V236Z'], ['k', box(8, 8, 184, 24)], ['a', box(16, 14, 12, 12)], ['p', box(34, 14, 12, 12) + box(60, 14, 120, 12)], ['a', box(16, 92, 24, 16) + box(16, 140, 24, 16) + box(16, 188, 24, 16) + box(160, 92, 24, 16) + box(160, 140, 24, 16) + box(160, 188, 24, 16)]],
  },

  /** A small venue. The noise is broken records. */
  mara: {
    style: 'tear', spot: '#ff5a14',
    person: [
      [['t', limb(68, 88, 84, 38, 12)], ['t', disc(84, 34, 8)], ['t', jacket], ['t', disc(50, 50, 15)], ['k', 'M30 54A20 22 0 0 1 70 54H64A14 16 0 0 0 36 54Z'], ['a', box(25, 46, 12, 18) + box(63, 46, 12, 18)]],
      [['t', limb(32, 88, 18, 40, 12)], ['t', limb(68, 88, 82, 40, 12)], ['a', 'M82 6C93 20 90 32 82 32C74 32 71 20 82 6Z'], ['k', box(77, 32, 10, 12)], ['t', disc(18, 36, 8)], ['t', jacket], ['k', disc(50, 44, 21)], ['t', disc(50, 53, 13)]],
      [['t', jacket], ['t', disc(50, 46, 15)], ['k', 'M28 40H72V46H28ZM36 40V28H64V40Z'], ['k', limb(54, 94, 94, 62, 7)], ['a', disc(36, 106, 17) + disc(54, 94, 13)], ['k', disc(44, 101, 6)]],
    ],
    noise: { cells: [
      [['t', 'M54 6A44 44 0 1 0 88 72L66 62L58 44L70 30Z'], ['l', 'M50 20A30 30 0 0 0 30 72M52 30A20 20 0 0 0 36 62'], ['a', 'M54 36A14 14 0 1 0 64 60L56 50Z']],
      [['t', 'M30 14A44 44 0 0 1 92 60L70 54L56 64L46 44L34 38Z'], ['t', 'M14 40L34 56L42 74L60 80A40 40 0 0 1 14 40Z'], ['l', 'M46 24A34 34 0 0 1 80 52M24 58A30 30 0 0 0 46 82']],
    ] },
    work: [
      [['k', disc(66, 74, 30)], ['a', disc(66, 74, 8)], ['t', box(6, 30, 70, 92)], ['a', disc(41, 66, 20)], ['k', box(14, 98, 52, 8) + box(14, 111, 34, 5)]],
      [['k', disc(66, 74, 30)], ['a', disc(66, 74, 8)], ['t', box(6, 30, 70, 92)], ['k', 'M14 88L24 48L34 88L44 40L54 88L66 56V96H14Z'], ['a', box(14, 104, 54, 9)]],
    ],
    gate: [['t', 'M14 236V20H186V236H156V56H44V236Z'], ['l', 'M16 64L42 96L16 128L42 160M184 64L158 96L184 128L158 160M44 24L64 52L84 24L104 52L124 24L144 52L158 24'], ['k', box(4, 160, 46, 76) + box(150, 160, 46, 76)], ['a', disc(27, 210, 16) + disc(173, 210, 16) + disc(27, 178, 9) + disc(173, 178, 9)],
      ['a', 'M66 56H88L84 78H70ZM112 56H134L130 78H116Z']],
  },

  /** Toy robots. The noise is feedback. */
  sandu: {
    style: 'cut', spot: '#ff7a1a',
    person: [
      [['k', limb(50, 26, 50, 10, 5)], ['a', disc(50, 9, 6)], ['t', box(28, 24, 44, 34)], ['k', box(34, 32, 32, 14)], ['p', box(38, 35, 8, 8) + box(54, 35, 8, 8)], ['t', box(32, 64, 36, 38)], ['a', box(40, 72, 20, 12)], ['t', limb(32, 70, 16, 96, 10) + limb(68, 70, 84, 96, 10)], ['t', box(34, 104, 12, 22) + box(54, 104, 12, 22)], ['k', box(30, 118, 18, 8) + box(52, 118, 18, 8)]],
      [['a', 'M22 44A28 28 0 0 1 78 44H70A20 20 0 0 0 30 44Z'], ['t', disc(50, 46, 19)], ['a', box(20, 38, 12, 20) + box(68, 38, 12, 20)], ['k', disc(43, 45, 5) + disc(57, 45, 5)], ['t', 'M34 68H66L74 104H26Z'], ['k', disc(50, 86, 8)], ['t', limb(66, 72, 86, 44, 10) + limb(34, 72, 14, 44, 10)], ['t', box(34, 104, 12, 22) + box(54, 104, 12, 22)]],
      [['t', 'M30 18H70V54H30Z'], ['k', 'M36 28H64V40H36Z'], ['a', limb(38, 34, 62, 34, 5)], ['a', box(22, 26, 8, 18) + box(70, 26, 8, 18)], ['t', box(24, 60, 52, 46)], ['k', disc(50, 82, 17)], ['a', disc(50, 82, 8)], ['t', box(28, 106, 16, 20) + box(56, 106, 16, 20)]],
    ],
    noise: { cells: [
      [['t', 'M58 4L22 52H44L34 96L80 40H56Z'], ['a', 'M54 24L38 46H52L46 70L64 46H50Z']],
      [['t', 'M50 6L58 34L84 18L68 44L96 50L68 58L84 84L58 68L50 96L42 68L16 84L32 58L4 50L32 44L16 18L42 34Z'], ['k', disc(50, 50, 10)]],
    ] },
    work: [
      [['t', 'M8 10H92V122H8Z'], ['k', [0, 1, 2, 3].flatMap(y => [0, 1, 2].map(x => box(17 + x * 24, 40 + y * 20, 18, 14))).join('')], ['a', box(17, 40, 18, 14) + box(41, 60, 18, 14) + box(65, 80, 18, 14) + box(17, 100, 18, 14)], ['k', disc(26, 25, 8) + disc(74, 25, 8)], ['p', box(40, 18, 20, 12)]],
      [['t', 'M8 10H92V122H8Z'], ['k', box(14, 18, 72, 58)], ['a', [10, 26, 40, 22, 48, 34, 16, 30, 12].map((h, i) => box(18 + i * 7.4, 47 - h / 2, 4.6, h)).join('')], ['p', box(16, 86, 68, 12)], ['k', [0, 1, 2, 3, 4].map(i => box(26 + i * 12, 86, 5, 7)).join('') + box(16, 106, 40, 7)]],
    ],
    gate: [['t', box(8, 18, 52, 218) + box(140, 18, 52, 218)], ['t', 'M8 18L30 4H170L192 18V48H8Z'], ['k', disc(34, 84, 20) + disc(166, 84, 20) + disc(34, 148, 22) + disc(166, 148, 22) + disc(34, 206, 18) + disc(166, 206, 18)], ['a', disc(34, 84, 9) + disc(166, 84, 9) + disc(34, 148, 11) + disc(166, 148, 11) + disc(34, 206, 8) + disc(166, 206, 8)], ['a', [18, 30, 22, 34, 26, 20, 30, 16].map((h, i) => box(64 + i * 9.4, 44 - h, 6, h)).join('')]],
  },

  /** Fans with phones and signs. The noise shouts. */
  ada: {
    style: 'tear', spot: '#ffd60a',
    person: [
      [['t', limb(66, 84, 82, 44, 12)], ['k', box(72, 12, 24, 36)], ['p', box(75, 17, 18, 25)], ['a', disc(84, 29, 6)], ['t', jacket], ['t', disc(48, 52, 16)], ['k', 'M30 60C24 28 72 24 66 58C60 44 42 42 36 50Z']],
      [['t', limb(32, 88, 22, 48, 12)], ['t', limb(68, 88, 78, 48, 12)], ['p', 'M8 8H92V46H8Z'], ['a', 'M50 42C26 28 34 10 50 20C66 10 74 28 50 42Z'], ['t', jacket], ['t', disc(50, 62, 14)], ['k', 'M36 60Q36 46 50 46Q64 46 64 60L58 54H42Z']],
      [['t', jacket], ['k', disc(50, 42, 25)], ['t', disc(50, 50, 14)], ['a', 'M34 46H66V54H54L50 50L46 54H34Z'], ['a', 'M30 92C44 82 56 82 70 92V104C56 96 44 96 30 104Z'], ['t', limb(70, 88, 90, 72, 11)]],
    ],
    noise: { swarm: true, cells: [
      [['t', 'M8 14H92V68H54L34 92V68H8Z'], ['k', box(26, 24, 9, 24) + box(26, 52, 9, 8) + box(46, 24, 9, 24) + box(46, 52, 9, 8) + box(66, 24, 9, 24) + box(66, 52, 9, 8)]],
      [['t', 'M14 40L62 12V84L14 62Z'], ['t', box(6, 40, 14, 24)], ['a', 'M62 12H70V84H62Z'], ['k', 'M24 64H38L42 88H30Z'], ['l', 'M78 30L94 20M80 48H98M78 66L94 76']],
    ] },
    work: [
      [['t', 'M8 12L92 8L94 122L6 124Z'], ['a', disc(50, 48, 30)], ['k', box(45, 24, 10, 34) + disc(50, 24, 10, 13)], ['k', box(16, 88, 68, 10) + box(16, 104, 40, 8)]],
      [['t', 'M8 12L92 8L94 122L6 124Z'], ['a', 'M50 18C30 18 22 32 24 46C26 62 42 70 50 88C58 70 74 62 76 46C78 32 70 18 50 18Z'], ['p', disc(50, 42, 11)], ['k', box(16, 98, 68, 12)]],
    ],
    gate: [['t', 'M34 4C6 4 -2 34 8 56C16 76 26 84 28 110V236H50V110C52 84 62 76 68 56C76 34 62 4 34 4Z' + 'M166 4C194 4 202 34 192 56C184 76 174 84 172 110V236H150V110C148 84 138 76 132 56C124 34 138 4 166 4Z'], ['p', disc(37, 38, 14) + disc(163, 38, 14)], ['a', 'M52 70C80 92 120 92 148 70V116C120 136 80 136 52 116Z'], ['k', 'M66 96C88 108 112 108 134 96V104C112 116 88 116 66 104Z'], ['k', box(20, 226, 38, 10) + box(142, 226, 38, 10)]],
  },

  /** Listeners and couriers. The noise is broken links. */
  crina: {
    style: 'cut', spot: '#6df0c2',
    person: [
      [['t', jacket], ['t', disc(50, 46, 16)], ['k', 'M28 42L72 36V28Q50 16 30 32Z'], ['a', box(24, 78, 52, 34)], ['k', 'M44 78H56V92L50 88L44 92Z'], ['t', disc(24, 94, 7) + disc(76, 94, 7)]],
      [['t', jacket], ['t', disc(50, 46, 16)], ['a', 'M28 48A22 24 0 0 1 72 48H65A15 17 0 0 0 35 48Z'], ['a', box(23, 42, 13, 20) + box(64, 42, 13, 20)], ['k', disc(72, 100, 20)], ['a', disc(72, 100, 7)], ['t', limb(62, 84, 78, 88, 11)]],
      [['t', jacket], ['k', disc(50, 24, 12)], ['t', disc(50, 46, 16)], ['k', 'M34 40Q50 22 66 40Q50 34 34 40Z'], ['l', disc(43, 48, 6) + disc(58, 48, 6) + 'M49 48H52'], ['p', box(20, 78, 36, 38)], ['a', disc(38, 97, 12)], ['t', disc(58, 100, 7)]],
    ],
    noise: { cells: [
      [['t', 'M8 46C8 22 46 18 50 40L40 46C36 34 22 36 22 48C22 62 38 64 42 54L52 60C44 82 8 74 8 46Z'], ['a', 'M60 58L92 34L86 62L96 66L62 84L72 68Z']],
      [['t', 'M92 54C92 78 54 82 50 60L60 54C64 66 78 64 78 52C78 38 62 36 58 46L48 40C56 18 92 26 92 54Z'], ['l', 'M30 26L40 38M18 44L34 48M26 70L36 60']],
    ] },
    work: [
      [['k', disc(66, 74, 30)], ['a', disc(66, 74, 8)], ['t', box(6, 30, 70, 92)], ['a', 'M41 44L62 66L41 88L20 66Z'], ['k', box(14, 102, 52, 7)]],
      [['t', box(8, 10, 84, 112)], ['k', [20, 34, 48, 62].map((y, i) => box(18, y, [60, 48, 64, 40][i], 6)).join('')], ['a', [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => box(18 + i * 7.4, 80, 2 + (i * 5) % 5, 28)).join('')]],
    ],
    gate: [['t', 'M10 8H190V236H150V70H50V236H10Z'], ['k', box(18, 16, 164, 46)], ['a', [0, 3, 6, 9, 12].map(i => box(24 + i * 10.4, 22, 8, 38)).join('')], ['p', [1, 4, 7, 10, 13].map(i => box(24 + i * 10.4, 20, 8, 40)).join('')], ['d', [2, 5, 8, 11, 14].map(i => box(24 + i * 10.4, 24, 8, 36)).join('')], ['k', [84, 134, 184].map(y => box(18, y, 24, 40) + box(158, y, 24, 40)).join('')], ['a', [90, 140, 190].map(y => box(21, y, 7, 32) + box(161, y, 7, 32)).join('')], ['p', [90, 140, 190].map(y => box(31, y, 7, 32) + box(171, y, 7, 32)).join('')]],
  },

  /** Travellers from everywhere. The noise is paper planes. */
  luca: {
    style: 'tear', spot: '#e8412f',
    person: [
      [['t', coat], ['t', disc(50, 52, 15)], ['k', 'M22 44H78V50H22ZM34 44V28H66V44Z'], ['a', box(34, 38, 32, 6)], ['a', 'M66 92H96V122H66Z'], ['l', 'M74 92V84H88V92M66 102H96'], ['t', disc(80, 86, 6)]],
      [['k', box(76, 10, 5, 80)], ['a', 'M78 8L38 14L46 24L38 36L78 34Z'], ['t', limb(64, 88, 78, 72, 11)], ['t', coat], ['t', disc(46, 54, 15)], ['k', 'M30 52C28 32 64 32 62 52C54 44 38 44 30 52Z'], ['p', 'M34 74H60L56 84H38Z']],
      [['t', coat], ['t', disc(50, 50, 15)], ['p', 'M34 42Q36 26 50 26Q64 26 66 42Z'], ['k', 'M34 46H66V53H54L50 49L46 53H34Z'], ['l', 'M36 70L50 88L64 70'], ['k', box(34, 86, 32, 22)], ['p', disc(50, 97, 8)], ['a', disc(50, 97, 4)]],
    ],
    noise: { swarm: true, cells: [
      [['t', 'M4 44L96 14L56 84L44 58Z'], ['d', 'M96 14L44 58L42 80L54 66Z'], ['l', 'M4 44L96 14L44 58']],
      [['t', 'M4 30L96 40L48 74L42 52Z'], ['d', 'M96 40L42 52L34 70L48 62Z'], ['l', 'M4 30L96 40L42 52']],
    ] },
    work: [
      [['p', box(6, 8, 88, 114)], ['t', box(13, 15, 74, 100)], ['a', disc(50, 56, 27)], ['l', 'M23 56H77M50 29V83M50 29Q30 56 50 83M50 29Q70 56 50 83'], ['k', box(20, 96, 60, 9)], ['k', [18, 34, 50, 66, 82].map(x => disc(x, 8, 4) + disc(x, 122, 4)).join('') + [24, 42, 60, 78, 96, 112].map(y => disc(6, y, 4) + disc(94, y, 4)).join('')]],
      [['k', box(8, 8, 84, 114)], ['p', box(15, 15, 70, 100)], ['t', disc(50, 54, 29)], ['l', disc(50, 54, 22) + disc(50, 54, 16)], ['a', disc(50, 54, 9)], ['t', box(26, 94, 48, 12)]],
    ],
    gate: [['t', 'M14 236V74H2V44H198V74H186V236H148V92H52V236Z'], ['k', 'M36 8H164V52H36Z'], ['p', box(44, 15, 50, 6) + box(44, 27, 66, 6) + box(44, 39, 40, 6)], ['a', box(128, 15, 28, 6) + box(128, 27, 28, 6) + box(128, 39, 28, 6)], ['a', 'M18 92H48V112H18ZM152 92H182V112H152Z'], ['l', 'M33 120V226M167 120V226'], ['p', 'M14 56H186V64H14Z']],
  },

  /** Robes, candles and books. The noise is dandelion fluff. */
  teo: {
    style: 'soft', spot: '#fff0b8',
    person: [
      [['t', robe], ['t', disc(50, 42, 16)], ['d', 'M28 92C36 84 64 84 72 92L68 106C60 98 40 98 32 106Z'], ['p', box(44, 78, 12, 24)], ['a', 'M50 52C62 66 60 78 50 78C40 78 38 66 50 52Z']],
      [['a', disc(50, 38, 27)], ['t', robe], ['t', disc(50, 40, 16)], ['p', 'M50 70C59 80 58 98 50 104C42 98 41 80 50 70Z'], ['l', 'M50 74V102']],
      [['t', robe], ['t', disc(50, 42, 16)], ['k', 'M33 40C32 20 68 20 67 40C58 32 42 32 33 40Z'], ['p', 'M18 80Q36 72 50 82Q64 72 82 80V106Q64 98 50 108Q36 98 18 106Z'], ['l', 'M50 82V106M26 88Q36 84 44 90M74 88Q64 84 56 90']],
    ],
    noise: { cells: [0.2, 0.8].map(q => [
      ['t', Array.from({ length: 9 }, (_, i) => { const a = q + (i / 9) * 6.283; return limb(50, 50, 50 + Math.cos(a) * 34, 50 + Math.sin(a) * 34, 5) + disc(50 + Math.cos(a) * 36, 50 + Math.sin(a) * 36, 8) }).join('')], ['d', disc(50, 50, 10)],
    ]) },
    work: [
      [['d', 'M14 16Q14 8 24 8H84Q92 8 92 18V122H24Q14 122 14 112Z'], ['t', 'M26 8H84Q92 8 92 18V112H26Z'], ['a', disc(59, 48, 20)], ['k', box(40, 82, 38, 7) + box(46, 94, 26, 6)]],
      [['d', 'M14 16Q14 8 24 8H84Q92 8 92 18V122H24Q14 122 14 112Z'], ['t', 'M26 8H84Q92 8 92 18V112H26Z'], ['p', leaf(59, 92, -1.57, 2.4)], ['l', 'M59 34V92M59 66L48 56M59 66L70 56']],
    ],
    gate: [['t', 'M14 236V100A86 86 0 0 1 186 100V236H150V106A50 50 0 0 0 50 106V236Z'],
      ['a', [0, 1, 2, 3, 4, 5, 6].map(i => petals(100 - Math.cos((i / 6) * 3.1416) * 68, 100 - Math.sin((i / 6) * 3.1416) * 68, 10)).join('')], ['d', [140, 172, 204].flatMap(y => [leaf(32, y, -1.1, 0.8), leaf(32, y, -2.04, 0.8), leaf(168, y, -1.1, 0.8), leaf(168, y, -2.04, 0.8)]).join('')]],
  },

  /** A choir of engineers. The noise is static. */
  tudor: {
    style: 'soft', spot: '#ffe08a',
    person: [
      [['t', robe], ['t', disc(50, 42, 16)], ['a', 'M30 44A20 22 0 0 1 70 44H64A14 16 0 0 0 36 44Z'], ['a', box(25, 38, 10, 16) + box(65, 38, 10, 16)], ['l', 'M68 52Q68 60 56 58'], ['d', 'M24 78H76V106H24Z'], ['p', box(29, 82, 42, 20)], ['k', box(34, 87, 20, 4) + box(34, 94, 30, 4)]],
      [['t', robe], ['t', disc(50, 42, 16)], ['k', 'M33 40C32 20 68 20 67 40C58 32 42 32 33 40Z'], ['p', 'M18 80Q36 72 50 82Q64 72 82 80V106Q64 98 50 108Q36 98 18 106Z'], ['a', disc(34, 90, 5) + disc(66, 90, 5)], ['l', 'M39 89V78M71 89V78M50 82V106']],
      [['t', robe], ['t', disc(50, 42, 16)], ['d', 'M30 92C38 84 62 84 70 92L66 106C58 98 42 98 34 106Z'], ['a', disc(50, 78, 13)], ['k', box(44, 90, 12, 10)], ['l', 'M50 100V112Q50 120 62 120H74'], ['l', 'M45 78L50 84L55 78']],
    ],
    noise: { cells: [
      [['t', disc(32, 46, 20) + disc(54, 36, 22) + disc(72, 50, 18) + box(32, 44, 42, 23)], ['a', 'M52 60L38 82H50L44 98L66 74H54L60 60Z']],
      [['t', disc(30, 40, 18) + disc(50, 32, 20) + disc(70, 44, 18) + box(30, 40, 40, 20)], ['l', 'M28 72L22 88M46 72L40 90M64 72L58 88M78 70L74 82']],
    ] },
    work: [
      [['d', 'M14 16Q14 8 24 8H84Q92 8 92 18V122H24Q14 122 14 112Z'], ['t', 'M26 8H84Q92 8 92 18V112H26Z'], ['a', box(34, 60, 10, 34) + box(48, 44, 10, 50) + box(62, 52, 10, 42) + box(76, 30, 10, 64)], ['k', box(34, 98, 52, 5)]],
      [['d', 'M14 16Q14 8 24 8H84Q92 8 92 18V122H24Q14 122 14 112Z'], ['t', 'M26 8H84Q92 8 92 18V112H26Z'], ['l', 'M34 84L46 60L58 70L70 38L84 48'], ['a', disc(46, 60, 6) + disc(58, 70, 6) + disc(70, 38, 6)], ['k', box(34, 96, 40, 6)]],
    ],
    gate: [['t', [[8, 70], [24, 46], [40, 22], [146, 22], [162, 46], [178, 70]].map(([x, y]) => `M${x} ${y + 8}a7 7 0 0 1 14 0V236h-14Z`).join('')], ['t', 'M40 60Q100 -20 160 60V90Q100 20 40 90Z'], ['a', disc(100, 38, 14)], ['k', [8, 24, 40, 146, 162, 178].map(x => box(x + 3, 180, 8, 14)).join('')], ['d', box(4, 206, 54, 30) + box(142, 206, 54, 30)], ['a', [12, 28, 44, 150, 166, 182].map(x => disc(x + 3, 221, 4)).join('')]],
  },

  /** A painting class. The noise is spilled paint. */
  cezar: {
    style: 'cut', spot: '#ff9e7a',
    person: [
      [['t', cook], ['t', disc(50, 50, 16)], ['k', 'M28 40C24 22 60 12 74 30C78 38 68 42 62 40Z'], ['p', 'M58 82C76 70 98 84 94 100C92 112 80 106 76 112C70 122 54 112 54 98C54 90 54 86 58 82Z'], ['a', disc(70, 90, 5)], ['k', disc(82, 94, 5)], ['t', disc(66, 103, 5)]],
      [['t', limb(68, 86, 82, 48, 12)], ['k', limb(80, 60, 92, 18, 5)], ['a', 'M88 22L86 4L98 8L97 24Z'], ['t', cook], ['t', disc(48, 50, 16)], ['k', 'M30 48C28 26 68 26 66 48C56 38 42 38 30 48Z'], ['p', 'M34 76H62V110Q48 118 34 110Z'], ['a', disc(44, 90, 6)]],
      [['t', limb(32, 88, 28, 60, 12)], ['t', limb(68, 88, 72, 60, 12)], ['t', cook], ['a', 'M22 14H78V66H22Z'], ['p', 'M29 21H71V59H29Z'], ['t', disc(50, 42, 15)], ['k', 'M36 40Q40 24 50 26Q62 24 64 40Q50 32 36 40Z']],
    ],
    noise: { cells: [
      [['t', 'M50 14C64 10 66 26 80 28C96 32 84 50 92 60C98 74 78 74 70 84C60 98 48 84 36 88C20 92 24 72 12 64C2 54 18 46 18 32C20 16 38 24 50 14Z'], ['a', disc(40, 42, 9)], ['p', disc(64, 58, 6)]],
      [['t', 'M44 8C56 8 52 28 64 32C80 34 88 44 80 54C70 62 72 78 62 78V94H54V78C46 74 46 88 38 92C28 94 32 74 24 66C10 60 12 42 26 38C38 34 32 10 44 8Z'], ['a', disc(52, 50, 10)]],
    ] },
    work: [
      [['k', 'M18 12Q18 4 28 4H72Q82 4 82 12V118Q82 126 72 126H28Q18 126 18 118Z'], ['t', box(24, 14, 52, 98)], ['a', disc(50, 48, 18)], ['p', box(30, 92, 30, 6) + disc(68, 72, 4) + disc(68, 84, 4) + disc(68, 96, 4)]],
      [['k', 'M18 12Q18 4 28 4H72Q82 4 82 12V118Q82 126 72 126H28Q18 126 18 118Z'], ['t', box(24, 14, 52, 98)], ['a', 'M24 14H76L24 70Z'], ['p', 'M40 50L66 64L40 78Z'], ['k', box(30, 92, 34, 6)]],
    ],
    gate: [['t', 'M14 236V96Q14 30 100 2Q186 30 186 96V236H150V104Q150 66 100 48Q50 66 50 104V236Z'], ['a', 'M22 130L42 118V160L22 172ZM158 118L178 130V172L158 160ZM64 34L98 12V40L72 52Z'], ['p', 'M22 180L42 168V210L22 216ZM158 168L178 180V216L158 210ZM102 12L136 34L128 52L102 40Z'], ['l', 'M14 96L50 104M186 96L150 104M40 46L64 72M160 46L136 72M22 124L42 112M178 124L158 112M22 176L42 164M178 176L158 164']],
  },

  /** Wind-up people. The noise is loose cogs. */
  radu: {
    style: 'cut', spot: '#ff9a4d',
    person: [
      [['a', 'M74 78C74 66 94 66 94 78C94 86 86 86 84 84C86 86 94 88 94 96C94 108 74 108 74 96V90H66V84H74Z'], ['t', jacket], ['t', disc(48, 48, 16)], ['k', 'M30 42H66V36H60V24H36V36H30Z'], ['k', disc(43, 49, 3) + disc(55, 49, 3)], ['p', disc(48, 92, 10)], ['l', 'M48 92V85M48 92H53']],
      [['a', teeth(50, 42, 30, 10)], ['t', jacket], ['t', disc(50, 42, 17)], ['k', 'M36 38H64V45H54L50 41L46 45H36Z'], ['t', limb(32, 88, 18, 66, 11) + limb(68, 88, 82, 66, 11)]],
      [['t', disc(50, 84, 32)], ['p', disc(50, 84, 23)], ['l', 'M50 84V68M50 84L62 90'], ['t', disc(50, 36, 14)], ['a', box(44, 12, 12, 10)], ['t', box(34, 112, 10, 14) + box(56, 112, 10, 14)], ['k', disc(45, 36, 3) + disc(56, 36, 3)]],
    ],
    noise: { cells: [
      [['t', teeth(50, 50, 42, 9)], ['k', disc(50, 50, 14)], ['p', disc(50, 50, 6)]],
      [['t', teeth(36, 42, 28, 8)], ['k', disc(36, 42, 9)], ['a', teeth(72, 72, 20, 7)], ['k', disc(72, 72, 6)]],
    ] },
    work: [
      [['a', 'M34 2H66V30H34ZM34 100H66V128H34Z'], ['t', disc(50, 65, 38)], ['p', disc(50, 65, 28)], ['l', 'M50 65V46M50 65L64 72'], ['k', box(48, 40, 4, 5) + box(48, 85, 4, 5) + box(25, 63, 5, 4) + box(70, 63, 5, 4)]],
      [['t', 'M8 16H92V96H44L24 120V96H8Z'], ['a', 'M36 32L41 48L57 53L41 58L36 74L31 58L15 53L31 48Z'], ['k', box(62, 38, 22, 6) + box(62, 52, 22, 6) + box(62, 66, 14, 6)]],
    ],
    gate: [['t', 'M18 236V96H50V236ZM150 236V96H182V236Z'], ['t', teeth(100, 66, 64, 18)], ['p', disc(100, 66, 44)], ['l', 'M100 66V36M100 66L122 78'], ['k', box(97, 24, 6, 8) + box(97, 100, 6, 8) + box(58, 63, 8, 6) + box(134, 63, 8, 6)], ['a', disc(34, 150, 12) + disc(166, 150, 12) + disc(34, 200, 12) + disc(166, 200, 12)], ['l', 'M34 108V140M166 108V140M34 162V188M166 162V188']],
  },

  /** A class made of blocks. The noise is crumpled paper. */
  dinu: {
    style: 'cut', spot: '#ffc72e',
    person: [
      [['t', 'M50 62L78 126H22Z'], ['t', disc(50, 48, 17)], ['k', 'M50 16L86 30L50 44L14 30Z'], ['l', 'M78 32V52'], ['a', disc(78, 54, 5)], ['a', disc(50, 100, 8)]],
      [['t', box(28, 68, 44, 58)], ['t', disc(50, 48, 17)], ['a', 'M33 44A17 17 0 0 1 67 44Z'], ['p', 'M26 82L50 88L74 82V106L50 112L26 106Z'], ['l', 'M50 88V112M33 92L43 95M67 92L57 95']],
      [['t', limb(68, 88, 84, 60, 12)], ['a', 'M80 66V24H92V66Z'], ['p', 'M80 24L86 8L92 24Z'], ['t', disc(50, 94, 28, 32)], ['t', box(34, 32, 32, 32)], ['k', disc(43, 47, 3.5) + disc(57, 47, 3.5)], ['a', 'M34 32L50 14L66 32Z']],
    ],
    noise: { cells: [
      [['t', 'M30 14L54 8L78 22L92 46L80 74L58 92L28 84L10 62L14 34Z'], ['l', 'M30 14L48 36L92 46M48 36L28 84M48 36L14 34M58 92L62 60L80 74']],
      [['t', 'M28 34C28 8 76 6 76 36C76 54 58 54 58 68H42C42 46 58 48 58 36C58 26 44 26 44 36Z'], ['t', disc(50, 84, 10)]],
    ] },
    work: [
      [['t', box(8, 8, 84, 114)], ['a', disc(34, 40, 17)], ['k', box(56, 24, 28, 28)], ['p', 'M50 58L76 96H24Z'], ['k', box(18, 104, 64, 8)]],
      [['t', box(8, 8, 84, 114)], ['k', box(14, 14, 72, 54)], ['a', 'M40 26L66 41L40 56Z'], ['k', box(14, 76, 60, 8) + box(14, 90, 44, 8)], ['a', box(14, 106, 30, 8)]],
    ],
    gate: [['t', box(12, 96, 40, 140) + box(148, 96, 40, 140)], ['a', 'M12 96A88 88 0 0 1 188 96H148A48 48 0 0 0 52 96Z'], ['k', 'M12 190H52V236H12ZM148 190H188V236H148Z'], ['p', disc(32, 130, 13)], ['p', 'M168 114L182 142H154Z'], ['a', box(20, 154, 24, 24) + box(156, 154, 24, 24)], ['t', 'M84 0H116V20H84Z']],
  },
}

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
    const { style, spot, person, noise, work, gate } = CAST[id] ?? CAST.mara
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
