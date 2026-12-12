/**
 * Composes the grid of figures in a post. The backend may send any three to six figures
 * in any order, most important first. Each post gets the composition that suits what it
 * was sent, so two posts rarely look alike and the same post always looks the same.
 */

export const COLS = 6

/** One letter per tile, one word per row. Every plan is also used mirrored. */
const PLANS = {
  1: ['aaaaaa aaaaaa'],
  2: ['aaaabb aaaabb aaaabb', 'aaabbb aaabbb aaabbb', 'aaaaaa aaaaaa bbbbbb'],
  3: ['aaaabb aaaabb aaaacc aaaacc', 'aabbbb aabbbb cccccc cccccc', 'aaabbb aaabbb aaabbb cccccc', 'aaaaaa aaaaaa bbbccc bbbccc'],
  4: ['aaaabb aaaabb aaaacc ddddcc', 'aabbbb aabbbb aabbbb ccdddd', 'aaabbb aaabbb ccdddd ccdddd', 'aaaabb aaaabb aaaacc aaaacc dddddd'],
  5: ['aaaabb aaaabb aaaacc ddeecc', 'aabbbb aabbbb aabbbb ccddee ccddee', 'aaabbb aaabbb ccddee ccddee', 'aaaabb aaaabb aaaabb ccdddd cceeee'],
  6: ['aaaabb aaaabb aaaacc ddeecc ffffff', 'aabbbb aabbbb aabbbb ccddee ccddff', 'aaabbb aaabbb ccddee ccddee ffffff', 'aaaabb aaaabb ccccbb ddeeff ddeeff'],
}

/** For posts where most figures need a big room. Used only when no plan above can hold them all. */
const ROOMY = { 5: ['aaabbb aaabbb cccddd cccddd eeeeee'], 6: ['aaabbb aaabbb cccddd cccddd eeefff eeefff'] }

/** The smallest rooms each kind can be read in, as [columns, rows]. */
const ROOM = {
  crowd: [[3, 2]], bars: [[3, 2]], back: [[2, 2]], growth: [[2, 2], [3, 1]], ask: [[2, 2], [3, 1]],
  index: [[2, 1]], change: [[2, 1]], market: [[3, 2], [4, 1]], path: [[2, 2], [4, 1]],
}
export const KINDS = Object.keys(ROOM)

export const fits = (kind, w, h) => ROOM[kind].some(([a, b]) => w >= a && h >= b)

/** Turns a plan into rooms: { name, x, y, w, h }. */
export function rooms(rows) {
  const found = new Map()
  rows.forEach((row, y) => [...row].forEach((name, x) => {
    const r = found.get(name)
    if (!r) found.set(name, { name, x, y, w: 1, h: 1 })
    else Object.assign(r, { w: Math.max(r.w, x - r.x + 1), h: Math.max(r.h, y - r.y + 1) })
  }))
  return [...found.values()]
}

const flips = [rows => rows, rows => rows.map(r => [...r].reverse().join('')), rows => [...rows].reverse(), rows => [...rows].reverse().map(r => [...r].reverse().join(''))]
const build = (all, mark = '') => Object.fromEntries(Object.entries(all).map(([n, plans]) => [n, plans.flatMap((plan, p) => flips.map((flip, f) => {
  const rows = flip(plan.split(' '))
  return { id: `${n}${mark}${p}${f}`, plan: `${n}${mark}${p}`, rows, rooms: rooms(rows) }
}))]))
const VARIANTS = build(PLANS)
const SPARE = build(ROOMY, 'r')
export const variants = n => VARIANTS[n]

/** Puts figures in rooms so that the important ones get the space. Null if something cannot be read. */
function seat(stats, places) {
  let best = null
  const taken = []
  const walk = (i, score) => {
    if (i === stats.length) {
      if (!best || score > best.score) best = { score, places: [...taken] }
      return
    }
    for (const room of places) {
      if (taken.includes(room) || !fits(stats[i].kind, room.w, room.h)) continue
      taken.push(room)
      walk(i + 1, score + room.w * room.h * (stats.length - i))
      taken.pop()
    }
  }
  walk(0, 0)
  return best
}

export function hash(text) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return (h ^ (h >>> 13)) >>> 0
}

/** `last` is the plan of the post above, which is not used twice in a row. */
export function arrange(stats, seed, last = '') {
  // Figures this version cannot draw are left out, so the backend can be ahead of the page.
  let shown = stats.filter(s => ROOM[s.kind]).slice(0, 6)
  while (shown.length) {
    const seated = list => (list ?? []).map(v => ({ ...v, ...seat(shown, v.rooms) })).filter(v => v.places)
    let ready = seated(VARIANTS[shown.length])
    if (!ready.length) ready = seated(SPARE[shown.length])
    if (ready.length) {
      const fresh = ready.filter(v => v.plan !== last)
      const pool = fresh.length ? fresh : ready
      const pick = pool[hash(seed) % pool.length]
      return { id: pick.id, plan: pick.plan, rows: pick.rows, tiles: shown.map((stat, i) => ({ stat, ...pick.places[i] })) }
    }
    shown = shown.slice(0, -1)
  }
  return null
}

const touch = (a, b) => a.x < b.x + b.w + 0.1 && b.x < a.x + a.w + 0.1 && a.y < b.y + b.h + 0.1 && b.y < a.y + a.h + 0.1
/** Gives every tile an ink that none of its neighbours has, starting from what suits the kind. */
export function colour(tiles, wishes, inks, seed) {
  const turn = hash(seed + 'ink') % inks.length
  const order = [...inks.slice(turn), ...inks.slice(0, turn)]
  const done = []
  for (const tile of tiles) {
    const used = done.filter(d => touch(d, tile)).map(d => d.ink)
    const wish = wishes[tile.stat.kind] ?? []
    const list = [...order.filter(i => wish.includes(i)), ...order.filter(i => !wish.includes(i))]
    done.push({ ...tile, ink: list.find(i => !used.includes(i)) ?? list[0] })
  }
  return done
}
