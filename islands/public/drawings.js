/**
 * The small cast of each island: its audience, its noise, its works and its doorways.
 * Two icons say what a creator makes. The audience holds them, the works show them and
 * the first one is the crest over the doors, so twenty islands need only forty icons.
 *
 * Drawings are lists of [role, path]. Roles: t takes the group colour, d is the same
 * in shade, a is the island's spot colour, p is bare paper, k is ink, l is an ink line.
 */

const disc = (x, y, r, s = r) => `M${x - r} ${y}a${r} ${s} 0 1 0 ${2 * r} 0a${r} ${s} 0 1 0 ${-2 * r} 0Z`
const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`
/** A bar between two points. */
const limb = (x1, y1, x2, y2, w = 11) => {
  const l = Math.hypot(x2 - x1, y2 - y1)
  const a = ((y2 - y1) / l) * w * 0.5
  const b = ((x2 - x1) / l) * w * 0.5
  return `M${x1 + a} ${y1 - b}L${x2 + a} ${y2 - b}L${x2 - a} ${y2 + b}L${x1 - a} ${y1 + b}Z`
}
const ringOf = (n, f) => 'M' + Array.from({ length: n }, (_, i) => f(i).map(v => v.toFixed(1)).join(' ')).join('L') + 'Z'
/** A cog wheel. */
const teeth = (x, y, r, n) => ringOf(n * 4, i => {
  const a = (i / (n * 4)) * 6.2832
  const k = i % 4 < 2 ? r : r * 0.78
  return [x + Math.cos(a) * k, y + Math.sin(a) * k]
})
const star = (x, y, r) => ringOf(10, i => {
  const a = (i / 10) * 6.2832 - 1.5708
  const k = i % 2 ? r * 0.45 : r
  return [x + Math.cos(a) * k, y + Math.sin(a) * k]
})
const leaf = (x, y, a, s = 1) => {
  const c = Math.cos(a) * 26 * s
  const d = Math.sin(a) * 26 * s
  return `M${x} ${y}Q${x + c * 0.5 - d * 0.42} ${y + d * 0.5 + c * 0.42} ${x + c} ${y + d}Q${x + c * 0.5 + d * 0.42} ${y + d * 0.5 - c * 0.42} ${x} ${y}Z`
}

/** Moves and scales a path. Small letters are relative, so they are only scaled. */
export function move(path, dx, dy, s = 1) {
  return path.replace(/([a-zA-Z])([^a-zA-Z]*)/g, (_, letter, rest) => {
    const n = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number)
    const free = letter === letter.toLowerCase()
    const kind = letter.toLowerCase()
    const place = (v, i) => {
      if (kind === 'a') {
        const k = i % 7
        return k < 2 ? v * s : k < 5 ? v : v * s + (free ? 0 : k === 5 ? dx : dy)
      }
      return v * s + (free ? 0 : kind === 'h' ? dx : kind === 'v' ? dy : i % 2 ? dy : dx)
    }
    return letter + n.map((v, i) => +place(v, i).toFixed(2)).join(' ')
  })
}
/** An icon in place. Ink lines keep their width, so a very small icon goes without them. */
const put = (icon, x, y, s) => icon.filter(([role]) => role !== 'l' || s >= 0.5).map(([role, path]) => [role, move(path, x, y, s)])

/* ---------------------------------------------------------------- icons, 100 by 100 */

const ICONS = {
  pad: [['k', 'M26 26H74Q92 26 96 62Q98 86 82 84Q74 82 68 68H32Q26 82 18 84Q2 86 4 62Q8 26 26 26Z'], ['p', box(22, 42, 20, 7) + box(28.5, 35.5, 7, 20)], ['a', disc(72, 37, 5) + disc(72, 54, 5) + disc(63, 45.5, 5) + disc(81, 45.5, 5)]],
  keycap: [['k', 'M8 90L18 12H82L92 90Z'], ['a', 'M22 70L28 18H72L78 70Z'], ['p', 'M36 52L50 30L64 52H56V62H44V52Z']],
  mug: [['k', 'M68 36H82Q95 36 95 56Q95 76 82 76H68V66H80Q85 66 85 56Q85 46 80 46H68Z'], ['a', 'M18 24H72V82Q72 92 62 92H28Q18 92 18 82Z'], ['p', box(18, 24, 54, 13)], ['k', disc(36, 62, 5) + disc(54, 62, 5)]],
  jug: [['k', 'M62 22Q92 20 92 46Q92 66 76 70V60Q82 56 82 46Q82 32 64 32Z'], ['a', 'M26 8H68L62 30Q80 46 78 68Q75 92 50 92Q25 92 22 68Q20 46 38 30Z'], ['p', 'M22 56H79V68H22Z']],
  loaf: [['a', 'M6 58Q6 22 34 26Q50 14 66 26Q94 22 94 58V86H6Z'], ['p', limb(28, 34, 38, 56, 8) + limb(46, 30, 56, 52, 8) + limb(64, 34, 74, 56, 8)], ['k', box(6, 76, 88, 10)]],
  slice: [['k', 'M18 92V52Q4 46 10 28Q18 8 50 10Q82 8 90 28Q96 46 82 52V92Z'], ['p', 'M27 83V46Q14 40 19 30Q26 18 50 19Q74 18 81 30Q86 40 73 46V83Z'], ['a', disc(40, 38, 6) + disc(60, 48, 7) + disc(42, 64, 7) + disc(62, 70, 5)]],
  dumpling: [['p', 'M4 70Q8 24 50 22Q92 24 96 70Q50 92 4 70Z'], ['a', [18, 31, 44, 57, 70].map((x, i) => `M${x} ${[46, 35, 31, 32, 37][i]}h9l-2 22h-5Z`).join('')], ['k', 'M6 70Q50 90 94 70Q50 100 6 70Z']],
  steamer: [['p', 'M8 42Q50 2 92 42Z'], ['k', disc(50, 14, 7)], ['a', box(10, 42, 80, 22) + box(10, 68, 80, 22)], ['k', box(6, 62, 88, 7)]],
  plant: [['a', leaf(50, 62, -1.57, 2.1) + leaf(46, 62, -2.5, 1.6) + leaf(54, 62, -0.64, 1.6) + leaf(48, 60, -2.05, 1.8) + leaf(52, 60, -1.1, 1.8)], ['p', 'M28 62H72L66 94H34Z'], ['k', box(24, 58, 52, 9)]],
  can: [['k', 'M70 36H94V80H70V70H84V46H70Z'], ['a', 'M30 62L12 24L4 28L22 82H30Z'], ['a', 'M28 34H74V90H28Z'], ['p', box(28, 50, 46, 12)], ['k', limb(3, 30, 18, 20, 7)]],
  cloth: [['a', 'M14 12H86V82L74 72L62 84L50 72L38 84L26 72L14 82Z'], ['p', disc(34, 44, 10) + disc(62, 36, 8) + disc(58, 58, 11)], ['k', box(24, 5, 9, 18) + box(67, 5, 9, 18)]],
  onion: [['a', 'M50 6Q54 24 70 34Q92 50 86 70Q78 92 50 92Q22 92 14 70Q8 50 30 34Q46 24 50 6Z'], ['p', 'M50 34Q34 60 50 88Q66 60 50 34Z'], ['k', 'M42 89H58L50 97Z']],
  book: [['k', 'M3 24Q28 14 50 28Q72 14 97 24V90Q72 80 50 93Q28 80 3 90Z'], ['p', 'M9 20Q30 10 50 24Q70 10 91 20V80Q70 72 50 85Q30 72 9 80Z'], ['a', 'M62 17L76 14V52L69 44L62 54Z'], ['k', box(48, 24, 4, 62) + box(17, 34, 22, 5) + box(17, 46, 22, 5) + box(17, 58, 16, 5)]],
  journal: [['a', 'M16 6H86V94H16Z'], ['k', box(16, 6, 16, 88)], ['p', box(20, 16, 8, 10) + box(20, 34, 8, 10) + box(20, 52, 8, 10) + box(20, 70, 8, 10)], ['p', box(42, 22, 34, 24)]],
  popup: [['p', 'M4 88L22 56H78L96 88Z'], ['a', 'M26 74V54H42V38H58V22H76V74Z'], ['k', box(26, 70, 50, 6) + box(42, 38, 5, 16) + box(58, 22, 5, 16)], ['p', star(32, 22, 14)]],
  envelope: [['p', 'M6 24H94V82H6Z'], ['a', 'M6 24L50 60L94 24L90 18H10Z'], ['k', disc(50, 56, 9)]],
  nib: [['a', 'M50 96L24 54Q32 30 34 6H66Q68 30 76 54Z'], ['k', box(48, 52, 4, 40) + disc(50, 46, 8)], ['p', box(34, 6, 32, 14)]],
  ink: [['a', 'M14 44Q14 36 24 36H76Q86 36 86 44V94H14Z'], ['k', box(30, 8, 40, 20)], ['p', box(36, 28, 28, 10)], ['p', box(24, 54, 52, 26)], ['k', box(32, 64, 36, 6)]],
  crab: [['k', limb(28, 72, 12, 92, 7) + limb(72, 72, 88, 92, 7) + limb(38, 78, 30, 94, 7) + limb(62, 78, 70, 94, 7)], ['a', 'M22 58Q2 46 8 22Q14 10 26 14L20 26L32 24Q36 38 28 48ZM78 58Q98 46 92 22Q86 10 74 14L80 26L68 24Q64 38 72 48Z'], ['a', disc(50, 64, 32, 20)], ['p', disc(40, 42, 7) + disc(60, 42, 7)], ['k', disc(41, 42, 3) + disc(59, 42, 3)]],
  shell: [['a', 'M50 92L12 58Q2 34 22 24Q30 6 50 8Q70 6 78 24Q98 34 88 58Z'], ['p', 'M47 84L22 34L31 28ZM49 84L44 18H56L51 84ZM53 84L69 28L78 34Z'], ['k', 'M36 82H64L58 95H42Z']],
  sketch: [['p', box(4, 18, 92, 68)], ['a', 'M10 80L34 36L50 60L66 40L90 80Z'], ['k', box(47, 12, 6, 80)], ['a', disc(76, 32, 7)]],
  pine: [['k', box(43, 68, 14, 28)], ['a', 'M50 4L74 36H63L86 72H14L37 36H26Z'], ['p', limb(40, 56, 62, 46, 5)]],
  tin: [['a', 'M12 26H88V94H12Z'], ['k', box(20, 34, 60, 52)], ['p', box(27, 42, 18, 18) + box(56, 50, 17, 36)], ['a', box(27, 72, 20, 14)], ['p', 'M6 10H94V26H6Z']],
  sock: [['a', 'M28 6H64V48L86 62Q98 74 86 88Q76 96 64 88L36 70Q28 64 28 56Z'], ['p', box(28, 6, 36, 14)], ['k', box(28, 28, 36, 8)], ['p', 'M86 62Q98 74 86 88Q78 93 72 84Q72 70 86 62Z']],
  basket: [['k', 'M16 48Q16 4 50 4Q84 4 84 48H73Q73 15 50 15Q27 15 27 48Z'], ['a', 'M8 46H92L82 94H18Z'], ['p', box(20, 56, 12, 9) + box(44, 56, 12, 9) + box(68, 56, 12, 9) + box(32, 68, 12, 9) + box(56, 68, 12, 9) + box(24, 80, 10, 9) + box(45, 80, 10, 9) + box(66, 80, 10, 9)]],
  hamper: [['a', 'M14 42H86V86Q86 94 78 94H22Q14 94 14 86Z'], ['k', 'M8 42Q50 6 92 42Z'], ['p', disc(50, 18, 7)], ['p', box(22, 52, 14, 9) + box(50, 52, 14, 9) + box(36, 64, 14, 9) + box(64, 64, 14, 9) + box(22, 76, 14, 9) + box(50, 76, 14, 9)]],
  burr: [['k', box(6, 30, 88, 17) + box(6, 53, 88, 17)], ['a', box(30, 6, 17, 88) + box(53, 6, 17, 88)], ['p', box(22, 38, 56, 24)]],
  piece: [['a', 'M10 30H38Q30 7 49 7Q68 7 60 30H88V54Q66 46 66 66Q66 86 88 78V94H10Z'], ['k', disc(34, 56, 6) + disc(34, 74, 6)]],
  cat: [['a', 'M14 86Q6 56 16 10L38 28H62L84 10Q94 56 86 86Q50 100 14 86Z'], ['p', disc(34, 52, 9) + disc(66, 52, 9)], ['k', disc(35, 52, 4.5) + disc(65, 52, 4.5) + 'M43 66H57L50 75Z']],
  house: [['a', 'M14 40H86V94H14Z'], ['p', 'M3 46L50 5L97 46L90 54L50 20L10 54Z'], ['k', 'M33 94V70Q33 52 50 52Q67 52 67 70V94Z']],
  patch: [['a', 'M12 20H84V92H12Z'], ['p', [18, 34, 50, 66].map(v => box(v, 25, 10, 4) + box(v, 83, 10, 4) + box(17, v + 8, 4, 8) + box(75, v + 8, 4, 8)).join('')], ['p', limb(30, 66, 66, 44, 9)], ['k', 'M20 90L90 8L96 14L27 95Z']],
  button: [['a', disc(50, 50, 44)], ['p', disc(50, 50, 31)], ['k', disc(40, 40, 6) + disc(60, 40, 6) + disc(40, 60, 6) + disc(60, 60, 6)]],
  bird: [['k', box(42, 74, 5, 20) + box(58, 74, 5, 20)], ['a', 'M4 70L18 52Q26 32 48 34Q54 10 74 14Q88 18 88 34Q88 78 52 80Q34 80 24 68Z'], ['p', 'M32 50Q52 44 66 58Q50 72 34 62Z'], ['k', disc(73, 28, 5) + 'M86 24L98 33L87 38Z']],
  bench: [['k', box(14, 18, 9, 76) + box(77, 18, 9, 76)], ['a', box(4, 22, 92, 12) + box(4, 40, 92, 12) + box(4, 62, 92, 14)]],
  paw: [['a', disc(50, 68, 26, 20)], ['a', disc(17, 48, 11, 14) + disc(37, 26, 11, 15) + disc(63, 26, 11, 15) + disc(83, 48, 11, 14)]],
  bone: [['p', 'M32 38Q36 16 20 18Q4 22 10 42Q2 50 10 58Q4 78 20 82Q36 84 32 62H68Q64 84 80 82Q96 78 90 58Q98 50 90 42Q96 22 80 18Q64 16 68 38Z'], ['a', box(40, 38, 20, 24)]],
  skate: [['k', disc(30, 84, 12) + disc(76, 84, 12)], ['a', 'M20 8H58V40Q90 42 92 66H20Z'], ['p', box(20, 8, 38, 11) + box(42, 26, 16, 5) + box(42, 36, 16, 5)], ['k', box(14, 64, 80, 9)], ['p', disc(30, 84, 5) + disc(76, 84, 5)]],
  chalk: [['k', disc(50, 50, 46)], ['p', star(50, 50, 40)], ['a', star(50, 50, 22)]],
  rope: [['k', 'M30 34C4 60 22 94 50 94C78 94 96 60 70 34L64 38C84 60 72 87 50 87C28 87 16 60 36 38Z'], ['a', limb(22, 6, 35, 38, 13) + limb(78, 6, 65, 38, 13)], ['p', limb(24, 11, 27, 18, 13) + limb(76, 11, 73, 18, 13)]],
  shoe: [['a', 'M6 28H36L52 48Q64 56 86 58Q95 62 95 76H6Z'], ['k', limb(34, 44, 46, 34, 5) + limb(42, 54, 54, 44, 5)], ['p', box(6, 74, 89, 13)]],
  kite: [['a', 'M50 4L82 36L50 76L18 36Z'], ['p', 'M50 4L82 36H50ZM50 76L18 36H50Z'], ['k', limb(50, 76, 60, 94, 5)], ['a', 'M46 80L34 88L46 92L62 84L74 80L70 92Z']],
  pinwheel: [['k', box(46, 48, 8, 48)], ['a', 'M50 44L50 4L82 20ZM50 44L50 84L18 68Z'], ['p', 'M50 44L90 44L74 76ZM50 44L10 44L26 12Z'], ['k', disc(50, 44, 7)]],
}

/* ---------------------------------------------------------------- people, 100 by 130 */

const robe = 'M50 126C22 126 19 120 23 100C27 76 34 60 50 60C66 60 73 76 77 100C81 120 78 126 50 126Z'
const apron = 'M25 126V94C25 75 35 68 50 68C65 68 75 75 75 94V126Z'
const jacket = 'M29 126L27 88Q29 70 50 70Q71 70 73 88L71 126Z'

/** Hair and hats, drawn around a head at 50, 50 with a radius of 16. */
const HEADS = {
  short: [['k', 'M33 50C32 28 68 28 67 50C58 42 42 42 33 50Z']],
  band: [['k', 'M33 50C32 28 68 28 67 50C58 42 42 42 33 50Z'], ['a', 'M33 41H67V47H33Z']],
  glasses: [['k', 'M33 45C32 28 68 28 67 45C58 38 42 38 33 45Z'], ['k', 'M33 47H67V51H64V56H53V51H47V56H36V51H33Z']],
  bun: [['k', disc(50, 28, 9)], ['k', 'M33 50C32 30 68 30 67 50C58 42 42 42 33 50Z']],
  curls: [['k', disc(35, 43, 8) + disc(41, 34, 8) + disc(51, 31, 8) + disc(61, 35, 8) + disc(66, 44, 8)]],
  long: [['k', 'M32 70V46C32 26 68 26 68 46V70H61V48Q50 40 39 48V70Z']],
  beard: [['k', 'M34 52Q35 74 50 74Q65 74 66 52Q58 60 50 57Q42 60 34 52Z'], ['k', 'M34 44C36 30 64 30 66 44Q50 38 34 44Z']],
  headset: [['k', 'M33 50C32 28 68 28 67 50C58 42 42 42 33 50Z'], ['a', 'M28 54Q26 24 50 24Q74 24 72 54H66Q68 30 50 30Q32 30 34 54Z'], ['a', box(27, 46, 9, 15) + box(64, 46, 9, 15)]],
  cap: [['a', 'M33 46Q34 29 50 29Q66 29 67 46Z'], ['k', box(46, 42, 34, 6)]],
  beanie: [['a', 'M32 44Q32 24 50 24Q68 24 68 44Z'], ['p', box(31, 40, 38, 7) + disc(50, 22, 5)]],
  scarf: [['a', 'M30 58Q27 28 50 28Q73 28 70 58L63 47Q50 36 37 47Z']],
  straw: [['p', 'M20 43H80V49H20ZM35 43V27H65V43Z'], ['a', box(35, 37, 30, 6)]],
  toque: [['p', 'M34 45V35Q24 31 30 21Q38 12 50 17Q62 12 70 21Q76 31 66 35V45Z']],
  beret: [['a', 'M29 43C25 28 56 20 73 32C79 39 70 45 62 43Z']],
  helmet: [['a', 'M30 48Q29 27 50 27Q71 27 70 48Z'], ['k', box(38, 33, 6, 10) + box(56, 33, 6, 10)]],
}
const head = (kind, x, y) => [['t', disc(x, y, 16)], ...HEADS[kind].map(([role, path]) => [role, move(path, x - 50, y - 50)])]

/** Arms up, with the icon overhead. */
const cheer = (icon, hair) => [['t', limb(32, 90, 22, 44, 12) + limb(68, 90, 78, 44, 12)], ['t', jacket], ...head(hair, 50, 64), ...put(icon, 25, 2, 0.5)]
/** One arm up, and an apron. */
const wave = (icon, hair) => [['t', limb(62, 88, 80, 48, 12)], ['t', apron], ['p', 'M36 82H60V126H36Z'], ['a', box(41, 98, 14, 12)], ...head(hair, 42, 56), ...put(icon, 55, 5, 0.42)]
/** The icon held in front. */
const hold = (icon, hair) => [['t', robe], ...head(hair, 50, 48), ...put(icon, 30, 78, 0.4), ['t', disc(27, 98, 7) + disc(73, 98, 7)]]

const DOG = [
  ['t', 'M34 116Q8 108 12 80Q20 96 36 98Z'], ['t', 'M28 126V88Q28 68 44 62L48 44Q52 28 70 30L90 42Q95 52 84 56L72 60Q74 76 73 90V126H59V104H45V126Z'],
  ['k', 'M54 32Q38 34 40 58Q52 60 60 42Z'], ['k', disc(89, 45, 5.5) + disc(72, 42, 3.5)], ['a', limb(46, 61, 74, 67, 8)], ['p', 'M60 76Q71 80 70 98H58Q54 86 60 76Z'],
]
const CAT = [
  ['t', 'M68 124Q88 116 80 88Q98 100 94 116Q90 126 72 126Z'], ['t', 'M27 126C20 102 28 88 36 78Q26 68 27 52L24 22L42 36H58L76 22L73 52Q74 68 64 78C72 88 80 102 73 126Z'],
  ['p', 'M50 86Q62 98 59 122H41Q38 98 50 86Z'], ['a', box(34, 75, 32, 7)], ['p', disc(40, 53, 6.5) + disc(60, 53, 6.5)], ['k', disc(40, 53, 3.2) + disc(60, 53, 3.2) + 'M45 63H55L50 69Z'], ['l', 'M14 60L30 63M14 70L30 67M86 60L70 63M86 70L70 67'],
]
/** The audience of notOcto includes a few relatives. */
const OCTO = [
  ['t', 'M50 14C80 14 88 42 82 70Q86 98 97 112Q90 122 78 108Q78 124 66 124Q58 122 58 108Q50 128 42 108Q42 122 34 124Q22 124 22 108Q10 122 3 112Q14 98 18 70C12 42 20 14 50 14Z'],
  ['p', disc(37, 54, 10) + disc(63, 54, 10)], ['k', disc(39, 55, 5) + disc(61, 55, 5) + 'M50 74Q62 66 76 74Q64 84 50 78Q36 84 24 74Q38 66 50 74Z'], ['a', 'M16 46Q18 8 50 8Q82 8 84 46L77 46Q76 16 50 16Q24 16 23 46Z'], ['a', box(10, 42, 14, 24) + box(76, 42, 14, 24)],
]

/* ---------------------------------------------------------------- noise, 100 by 100 */

const NOISE = {
  flyers: { cells: [
    [['t', 'M16 26L80 12L90 74L26 88Z'], ['k', 'M28 34L72 25L74 34L30 43Z'], ['l', 'M33 54L76 45M36 66L70 59'], ['a', disc(74, 66, 11)]],
    [['t', 'M14 40C30 20 44 50 60 30C70 20 82 24 88 30L80 84C66 72 56 92 40 76C30 70 22 74 10 82Z'], ['l', 'M28 48C40 40 48 56 64 44M26 62C40 54 48 70 66 58'], ['a', 'M62 62L78 56L76 72L62 76Z']],
  ] },
  shouts: { swarm: true, cells: [
    [['t', 'M8 14H92V68H54L34 92V68H8Z'], ['k', box(26, 24, 9, 24) + box(26, 52, 9, 8) + box(46, 24, 9, 24) + box(46, 52, 9, 8) + box(66, 24, 9, 24) + box(66, 52, 9, 8)]],
    [['t', 'M14 40L62 12V84L14 62Z'], ['t', box(6, 40, 14, 24)], ['a', 'M62 12H70V84H62Z'], ['k', 'M24 64H38L42 88H30Z'], ['l', 'M78 30L94 20M80 48H95M78 66L94 76']],
  ] },
  planes: { swarm: true, cells: [
    [['t', 'M4 44L96 14L56 84L44 58Z'], ['d', 'M96 14L44 58L42 80L54 66Z'], ['l', 'M4 44L96 14L44 58']],
    [['t', 'M4 30L96 40L48 74L42 52Z'], ['d', 'M96 40L42 52L34 70L48 62Z'], ['l', 'M4 30L96 40L42 52']],
  ] },
  drones: { swarm: true, cells: [0, 1].map(q => [
    ['k', limb(50, 50, 18, 26, 8) + limb(50, 50, 82, 26, 8) + limb(50, 50, 18, 74, 8) + limb(50, 50, 82, 74, 8)],
    ['t', [[18, 24], [82, 24], [18, 72], [82, 72]].map(([x, y]) => (q ? box(x - 16, y - 3, 32, 6) : box(x - 8, y - 3, 16, 6))).join('')],
    ['t', 'M50 28L70 44L64 68L36 68L30 44Z'], ['k', 'M40 44H60L56 56H44Z'], ['a', 'M46 47H54V53H46Z'],
  ]) },
  fluff: { cells: [0.2, 0.8].map(q => [
    ['t', Array.from({ length: 9 }, (_, i) => { const a = q + (i / 9) * 6.283; return limb(50, 50, 50 + Math.cos(a) * 34, 50 + Math.sin(a) * 34, 5) + disc(50 + Math.cos(a) * 36, 50 + Math.sin(a) * 36, 8) }).join('')], ['d', disc(50, 50, 10)],
  ]) },
  blots: { cells: [
    [['t', 'M50 14C64 10 66 26 80 28C96 32 84 50 92 60C98 74 78 74 70 84C60 98 48 84 36 88C20 92 24 72 12 64C2 54 18 46 18 32C20 16 38 24 50 14Z'], ['a', disc(40, 42, 9)], ['p', disc(64, 58, 6)]],
    [['t', 'M44 8C56 8 52 28 64 32C80 34 88 44 80 54C70 62 72 78 62 78V94H54V78C46 74 46 88 38 92C28 94 32 74 24 66C10 60 12 42 26 38C38 34 32 10 44 8Z'], ['a', disc(52, 50, 10)]],
  ] },
  crumple: { cells: [
    [['t', 'M30 14L54 8L78 22L92 46L80 74L58 92L28 84L10 62L14 34Z'], ['l', 'M30 14L48 36L92 46M48 36L28 84M48 36L14 34M58 92L62 60L80 74']],
    [['t', 'M28 34C28 8 76 6 76 36C76 54 58 54 58 68H42C42 46 58 48 58 36C58 26 44 26 44 36Z'], ['t', disc(50, 84, 10)]],
  ] },
  cogs: { cells: [
    [['t', teeth(50, 50, 42, 9)], ['k', disc(50, 50, 14)], ['p', disc(50, 50, 6)]],
    [['t', teeth(36, 42, 28, 8)], ['k', disc(36, 42, 9)], ['a', teeth(72, 72, 20, 7)], ['k', disc(72, 72, 6)]],
  ] },
  links: { cells: [
    [['t', 'M8 46C8 22 46 18 50 40L40 46C36 34 22 36 22 48C22 62 38 64 42 54L52 60C44 82 8 74 8 46Z'], ['a', 'M60 58L92 34L86 62L96 66L62 84L72 68Z']],
    [['t', 'M92 54C92 78 54 82 50 60L60 54C64 66 78 64 78 52C78 38 62 36 58 46L48 40C56 18 92 26 92 54Z'], ['l', 'M30 26L40 38M18 44L34 48M26 70L36 60']],
  ] },
  bolts: { cells: [
    [['t', 'M58 4L22 52H44L34 96L80 40H56Z'], ['a', 'M54 24L38 46H52L46 70L64 46H50Z']],
    [['t', 'M50 6L58 34L84 18L68 44L96 50L68 58L84 84L58 68L50 96L42 68L16 84L32 58L4 50L32 44L16 18L42 34Z'], ['k', disc(50, 50, 10)]],
  ] },
}

/* ---------------------------------------------------------------- works and doors */

const works = (first, second) => [
  [['t', box(8, 8, 84, 114)], ...put(first, 18, 13, 0.64), ['k', box(16, 88, 68, 10) + box(16, 104, 42, 8)]],
  [['k', box(6, 8, 88, 114)], ['t', box(13, 15, 74, 78)], ...put(second, 20, 24, 0.6), ['p', box(13, 102, 74, 9)], ['a', box(13, 102, 30, 9)]],
]

/** The crest hangs on a plate in the colour of the group. */
const crest = icon => [['t', disc(100, 46, 43)], ...put(icon, 69, 15, 0.62)]
const GATES = {
  /** A kitchen counter with an awning. */
  table: icon => [
    ['t', box(14, 76, 36, 160) + box(150, 76, 36, 160)], ['t', 'M4 40H196V78H4Z'],
    ['a', [4, 68, 132].map(x => `M${x} 76h32v14q-16 18 -32 0Z`).join('')], ['p', [36, 100, 164].map(x => `M${x} 76h32v14q-16 18 -32 0Z`).join('')],
    ['k', box(20, 126, 24, 8) + box(156, 126, 24, 8) + box(20, 176, 24, 8) + box(156, 176, 24, 8)], ...crest(icon),
  ],
  /** A folded card. */
  paper: icon => [
    ['t', 'M10 236V74L100 24L190 74V236H150V98L100 70L50 98V236Z'], ['d', 'M10 74L30 86V236H10ZM190 74L170 86V236H190Z'],
    ['p', 'M36 112H44V128H36ZM36 144H44V160H36ZM36 176H44V192H36ZM156 112H164V128H156ZM156 144H164V160H156ZM156 176H164V192H156Z'], ['a', box(10, 208, 40, 14) + box(150, 208, 40, 14)], ...crest(icon),
  ],
  /** Planks and pegs. */
  bench: icon => [
    ['d', limb(44, 132, 92, 70, 14) + limb(156, 132, 108, 70, 14)], ['t', box(12, 52, 38, 184) + box(150, 52, 38, 184)], ['t', 'M2 34H198V76H2Z'],
    ['k', disc(18, 55, 5) + disc(182, 55, 5) + disc(31, 100, 5) + disc(169, 100, 5) + disc(31, 220, 5) + disc(169, 220, 5)], ['a', box(12, 150, 38, 22) + box(150, 150, 38, 22)], ...crest(icon),
  ],
  /** Two poles and bunting. */
  open: icon => [
    ['t', box(14, 26, 34, 210) + box(152, 26, 34, 210)], ['t', 'M14 30Q100 96 186 30V52Q100 118 14 52Z'],
    ['a', 'M48 70L72 80L54 106ZM152 70L128 80L146 106Z'], ['p', 'M76 82L98 86L86 110ZM124 82L102 86L114 110Z'], ['a', disc(31, 18, 12) + disc(169, 18, 12)],
    ['k', box(14, 118, 34, 10) + box(152, 118, 34, 10) + box(14, 196, 34, 10) + box(152, 196, 34, 10)], ...crest(icon),
  ],
}

/* ---------------------------------------------------------------- the casts */

const cast = (region, style, spot, icons, heads, noise, guest) => {
  const [first, second] = icons.map(name => ICONS[name])
  return {
    style, spot, noise: NOISE[noise], work: works(first, second), gate: GATES[region](first),
    person: [cheer(first, heads[0]), wave(second, heads[1]), guest ?? hold(first, heads[2])],
  }
}

export const CAST = {
  sorina: cast('table', 'tear', '#e07a48', ['mug', 'jug'], ['short', 'bun', 'scarf'], 'flyers'),
  miron: cast('table', 'soft', '#d8904a', ['loaf', 'slice'], ['glasses', 'toque', 'beard'], 'fluff'),
  iulia: cast('table', 'cut', '#e8503a', ['dumpling', 'steamer'], ['band', 'bun', 'toque'], 'shouts'),
  flori: cast('table', 'soft', '#5fb04a', ['plant', 'can'], ['short', 'straw', 'curls'], 'fluff'),
  alva: cast('table', 'tear', '#e2a12e', ['cloth', 'onion'], ['glasses', 'scarf', 'bun'], 'blots'),
  ilinca: cast('paper', 'tear', '#b8324a', ['book', 'journal'], ['short', 'glasses', 'bun'], 'crumple'),
  brina: cast('paper', 'cut', '#ff8fb0', ['popup', 'envelope'], ['band', 'curls', 'beret'], 'planes'),
  vlad: cast('paper', 'soft', '#3f6ae0', ['nib', 'ink'], ['short', 'beard', 'glasses'], 'blots'),
  naia: cast('paper', 'soft', '#ff7d66', ['crab', 'shell'], ['band', 'straw', 'long'], 'links'),
  silvan: cast('paper', 'tear', '#4f9460', ['sketch', 'pine'], ['short', 'beanie', 'beard'], 'crumple'),
  zenia: cast('bench', 'soft', '#e8688c', ['tin', 'sock'], ['band', 'long', 'bun'], 'shouts'),
  lazar: cast('bench', 'tear', '#b59a3c', ['basket', 'hamper'], ['short', 'straw', 'beard'], 'fluff'),
  calin: cast('bench', 'cut', '#e8822e', ['burr', 'piece'], ['glasses', 'cap', 'curls'], 'cogs'),
  octav: cast('bench', 'soft', '#c08a58', ['cat', 'house'], ['short', 'beanie', 'beard'], 'links', CAT),
  nora: cast('bench', 'tear', '#f0b92e', ['patch', 'button'], ['band', 'bun', 'scarf'], 'links'),
  corvin: cast('open', 'soft', '#f08a3c', ['bird', 'bench'], ['glasses', 'cap', 'beard'], 'drones'),
  petru: cast('open', 'soft', '#ffc832', ['paw', 'bone'], ['short', 'cap', 'curls'], 'flyers', DOG),
  sabina: cast('open', 'cut', '#f0409c', ['skate', 'chalk'], ['band', 'helmet', 'long'], 'shouts'),
  alin: cast('open', 'cut', '#f0402e', ['rope', 'shoe'], ['band', 'cap', 'short'], 'bolts'),
  notocto: cast('open', 'cut', '#a5dc2e', ['pad', 'keycap'], ['headset', 'beanie', 'short'], 'shouts', OCTO),
  felix: cast('open', 'cut', '#ff8a30', ['kite', 'pinwheel'], ['short', 'beanie', 'curls'], 'planes'),
}
