import { dice, fold } from './basics.js'
import { CAST } from './drawings.js'
import { INKS } from './inks.js'
import { LOOKS } from './looks.js'
import { arrange, colour, hash } from './mosaic.js'

/**
 * Markup of the feed. A post is an island in the form of a post: its tiles have the cut
 * of that island, its figures are printed in the island's inks and its crowd is the
 * island's own cast. Nothing here knows where the figures come from, or needs the 3D code.
 */

const swaps = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => swaps[c])
const blend = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')
const num = n => n.toLocaleString('en-GB', { maximumFractionDigits: 1 })
const short = n => (n < 10000 ? num(n) : Intl.NumberFormat('en', { notation: 'compact', maximumSignificantDigits: 3 }).format(n).toLowerCase())
const signed = n => `${n > 0 ? '+' : n < 0 ? '−' : ''}${num(Math.abs(n))}%`
const many = (n, one, more = one + 's') => `${num(n)} ${n === 1 ? one : more}`
const initials = name => name.split(' ').map(w => w[0]).join('').slice(0, 2)

const PLAIN = { deep: '#141413', mid: '#3d3e38', pop: '#c6ff1a', paper: '#e9e9df' }
const inksOf = id => INKS[id] ?? PLAIN
const NAMES = ['mid', 'pop', 'paper', 'deep']
/** Which inks suit a figure. The rest are used when a neighbour already has them. */
const WISHES = { crowd: ['mid', 'deep'], ask: ['paper', 'pop'], index: ['pop', 'mid'], growth: ['deep', 'paper'], bars: ['paper', 'deep'], market: ['deep', 'paper'], path: ['paper', 'mid'] }

const light = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}
/** Text on an ink is the island's darkest or lightest one, whichever reads better. */
export const textOn = (inks, name) => (contrast(inks[name], inks.deep) > contrast(inks[name], inks.paper) ? inks.deep : inks.paper)
const second = (inks, name) => (name === 'pop' ? inks.mid : name === 'paper' ? inks.mid : inks.pop)

/* ---------------------------------------------------------------- shared drawings */

const star = 'M12 1.8 15.1 8.6 22.5 9.5 17 14.5 18.5 21.8 12 18.1 5.5 21.8 7 14.5 1.5 9.5 8.9 8.6Z'
const FILLS = { t: 'var(--t)', d: 'color-mix(in srgb, var(--t), #000 28%)', a: 'var(--a)', p: '#fffaf0', k: '#14100c' }
const figure = (id, cell, height) => {
  const paths = cell.filter(([role]) => role !== 'l')
  const thick = CAST[id].style === 'pixel' ? 5 : 8
  return `<symbol id="${id}" viewBox="0 0 100 ${height}"></symbol>`.replace(`id="${id}"`, `id="fig-${id}-${cell.key}"`).replace('></symbol>',
    `><path d="${paths.map(([, d]) => d).join('')}" fill="#fffaf0" stroke="#fffaf0" stroke-width="${thick}" stroke-linejoin="round"/>${cell.map(([role, d]) => (role === 'l'
      ? `<path d="${d}" fill="none" stroke="#14100c" stroke-width="3.6" stroke-linecap="round"/>`
      : `<path d="${d}" fill="${FILLS[role]}"/>`)).join('')}</symbol>`)
}
const channel = (hexes, i) => hexes.map(hex => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ')

/** Figures, the star and one printing filter per island, shared by every post. */
export const defs = ids => `<svg class="defs" width="0" height="0" aria-hidden="true"><defs>
  <symbol id="star" viewBox="0 0 24 24"><path d="${star}"/></symbol>
  <symbol id="chart" viewBox="0 0 24 24"><path d="M4 21V11M12 21V3M20 21v-7" stroke-linecap="round"/></symbol>
  <symbol id="heart" viewBox="0 0 24 24"><path d="M12 21 3 12.2C.6 9.7 1 5.8 3.8 4.1 6.6 2.4 10 3.2 12 6.3c2-3.1 5.4-3.9 8.2-2.2C23 5.8 23.4 9.7 21 12.2Z"/></symbol>
  ${ids.filter(id => CAST[id]).map(id => {
    const { person, noise } = CAST[id]
    const key = (cell, name) => Object.assign([...cell], { key: name })
    return person.map((cell, i) => figure(id, key(cell, 'p' + i), 130)).join('') + noise.cells.map((cell, i) => figure(id, key(cell, 'n' + i), 100)).join('')
  }).join('')}
  ${ids.filter(id => INKS[id]?.art).map(id => {
    const { deep, mid, pop } = INKS[id]
    const tones = [deep, mid, pop]
    return `<filter id="ink-${id}" color-interpolation-filters="sRGB"><feColorMatrix values=".38 .74 .14 0 -.12 .38 .74 .14 0 -.12 .38 .74 .14 0 -.12 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="${channel(tones, 1)}"/><feFuncG type="table" tableValues="${channel(tones, 3)}"/><feFuncB type="table" tableValues="${channel(tones, 5)}"/></feComponentTransfer></filter>`
  }).join('')}
</defs></svg>`

/* ---------------------------------------------------------------- figures */

/** A number as large as its tile allows. Archivo gets narrower or wider to fill the room. */
const big = (text, t, share = 0.5) => {
  const ratio = (t.w * 118) / (t.h * 100) / text.length
  const [stretch, em] = ratio > 0.62 ? [125, 0.8] : ratio > 0.36 ? [100, 0.66] : [72, 0.52]
  return `<b class="big" style="font-stretch:${stretch}%;font-size:min((100cqw - 32px) * ${(1 / (text.length * em)).toFixed(3)}, ${(share * 100).toFixed(0)}cqh)">${text}</b>`
}
const WHAT = { views: 'Views', seconds: 'Watched for', follows: 'New followers', shares: 'Shares', clicks: 'Clicks' }
const amount = (what, n) => short(n) + (what === 'seconds' ? 's' : '')

/** The size, in percent of the width, at which a handwritten line fills a tile. */
const fill = (w, h, text) => ((Math.sqrt(((w - 34) * (h - 62)) / text.length / 0.86) / w) * 100).toFixed(1)
/** Permanent Marker has no ș or ț, so their commas are added by hand. */
const marker = text => esc(text).replace(/[șțȘȚ]/g, c => `<span class="tail">${{ ș: 's', ț: 't', Ș: 'S', Ț: 'T' }[c]}</span>`)

/** How a single mark is drawn on this island. */
const mark = (style, x, y, r, cls) => style === 'pixel' ? `<rect class="${cls}" x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}"/>`
  : style === 'cut' ? `<path class="${cls}" d="M${x} ${y - r * 1.16}L${x + r * 1.16} ${y}L${x} ${y + r * 1.16}L${x - r * 1.16} ${y}Z"/>`
    : `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`

/** Each kind returns what is seen and, as one sentence, what is read aloud. */
const FIGURES = {
  crowd({ people, noise }, t, { by, seed }) {
    const total = people + noise
    const per = Math.max(1, Math.ceil(total / (t.w * t.h >= 10 ? 52 : 34)))
    const [real, rest] = [Math.round(people / per), Math.round(noise / per)]
    const n = real + rest
    const [dx, dy] = [70, 88]
    const ratio = (t.w * 118 - 24) / (t.h * 100 - 78)
    const cols = Math.max(3, Math.round(Math.sqrt(n * ratio * (dy / dx))))
    const rows = Math.ceil(n / cols)
    const roll = dice(hash(seed))
    const cast = CAST[by] ?? CAST.sorina
    const id = CAST[by] ? by : 'sorina'
    const list = []
    for (let i = n - 1; i >= 0; i--) {
      const row = Math.floor(i / cols)
      const x = (i % cols) * dx + (row % 2 ? dx / 2 : 0) + roll(-6, 6)
      const y = (rows - 1 - row) * dy + roll(-5, 5) + 6
      list.push(i < real
        ? `<use href="#fig-${id}-p${Math.floor(roll(cast.person.length))}" x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="100" height="130"/>`
        : `<use class="noise" href="#fig-${id}-n${Math.floor(roll(cast.noise.cells.length))}" x="${(x + 8).toFixed(0)}" y="${(y + 30).toFixed(0)}" width="84" height="84"/>`)
    }
    return [`<p class="split"><span><b>${num(people)}</b> passed the filters</span><span class="off"><b>${num(noise)}</b> left out</span></p>
      <svg class="crowd" viewBox="-8 0 ${cols * dx + 76} ${rows * dy + 52}" preserveAspectRatio="xMidYMax meet" style="--a:${cast.spot}">${list.join('')}</svg>
      <p class="per">1 figure = ${many(per, 'response')}</p>`, `${many(people, 'response')} passed the filters, and ${num(noise)} more ${noise === 1 ? 'was' : 'were'} left out`]
  },
  index: ({ score }, t, { by }) => [`${INKS[by]?.art && t.h > 1 ? `<img class="art" src="/art/${INKS[by].art}.webp" alt="" loading="lazy" style="filter:url(#ink-${by})">` : ''}
    <p class="label">Responses per post</p>${big(signed(Math.round(score - 100)), t, t.h > 1 ? 0.46 : 0.5)}${t.h > 1 ? '<p class="foot">since last month</p>' : ''}`, `Responses per post: ${signed(Math.round(score - 100))} since last month`],
  bars({ values, was }, t) {
    const top = Math.max(...values, was)
    return [`<p class="label">Responses on each post <span>was ${num(was)}</span></p>
      <div class="columns" style="--was:${((was / top) * 100).toFixed(1)}%">${values.map((v, i) => `<i style="height:${((v / top) * 100).toFixed(1)}%;--i:${i}"><b>${v}</b></i>`).join('')}<em></em></div>`,
    `Responses on each post: ${values.join(', ')}. Last month the average was ${num(was)}`]
  },
  back({ back, of }, t, { style }) {
    const per = Math.ceil(of / 140)
    const [on, all] = [Math.round(back / per), Math.round(of / per)]
    const ratio = (t.w * 118 - 28) / Math.max(40, t.h * 100 - 104)
    const cols = Math.max(4, Math.ceil(Math.sqrt(all * ratio)))
    const rows = Math.ceil(all / cols)
    return [`<p class="label">Commented again</p>${big(`${num(back)}<small> of ${num(of)}</small>`.replace(/<.*/, ''), { ...t, h: t.h * 0.6 }, 0.3).replace('</b>', `<small> of ${num(of)}</small></b>`)}
      <svg class="dots" viewBox="0 0 ${cols * 10} ${rows * 10}" preserveAspectRatio="xMinYMax meet">${Array.from({ length: all }, (_, i) => mark(style, (i % cols) * 10 + 5, Math.floor(i / cols) * 10 + 5, 3.7, i < on ? 'on' : 'off')).join('')}</svg>${per > 1 ? `<p class="per">1 mark = ${per} accounts</p>` : ''}`,
    `${num(back)} of ${num(of)} accounts that commented last month came back`]
  },
  growth: ({ raw, real }, t) => [`<p class="label">Responses per post</p><div class="pair${t.w > t.h * 1.3 ? ' wide' : ''}"><p><s>${signed(raw)}</s><span>all responses</span></p><p><b>${signed(real)}</b><span>after the filters</span></p></div>`,
    `Responses per post: ${signed(raw)} for all of them, ${signed(real)} after the filters`],
  change({ what, from, to }, t, { style }) {
    const text = amount(what, to)
    const top = Math.max(from, to)
    const [a, b] = [from, to].map(n => Math.sqrt(n / top) * 46)
    return [`${t.h > 1 ? `<svg class="grown" viewBox="0 0 100 100" preserveAspectRatio="xMaxYMax meet">${mark(style === 'cut' ? 'round' : style, 100 - b, 100 - b, b, 'to')}${mark(style === 'cut' ? 'round' : style, 100 - a, 100 - a, a, 'from')}</svg>` : ''}
      <p class="label">${WHAT[what] ?? esc(what)}</p>${big(text, t, t.h > 1 ? 0.36 : 0.48)}<p class="foot">was ${amount(what, from)}</p>`, `${WHAT[what] ?? what}: ${amount(what, to)}, was ${amount(what, from)}`]
  },
  ask: ({ text, accounts }, t) => [`<p class="quote" style="--size:min(${fill(t.w * 118, t.h * 100, text)}cqw, ${t.w * t.h >= 8 ? 3.3 : 2.1}rem);--narrow:min(${fill(t.alone ? 336 : 165, 158, text)}cqw, 2rem)">${marker(text)}</p><p class="foot"><b>${num(accounts)}</b> ${accounts === 1 ? 'account' : 'accounts'} asked</p>`,
    `${many(accounts, 'account')} asked: ${text}`],
  market({ documented, assisted, unknown, generated }) {
    const all = documented + assisted + unknown + generated
    const part = (cls, n) => `<i class="${cls}" style="flex-grow:${n}"></i>`
    return [`<p class="says"><b>${num(documented)} of ${num(all)}</b> similar posts show how they were made</p>
      <div class="strip">${part('documented', documented)}${part('assisted', assisted)}${part('unknown', unknown)}${part('generated', generated)}</div>
      <p class="keys"><span>Shown</span><span>${num(generated)} made by AI</span></p>`,
    `Of ${num(all)} similar posts, ${num(documented)} show how they were made, ${num(assisted)} are made with some AI, ${num(unknown)} do not say and ${num(generated)} are made entirely by AI`]
  },
  path: ({ steps }, t) => [`<p class="label">Episodes</p><ol class="climb${t.h === 1 ? ' flat' : ''}${steps.join('').length > 70 ? ' long' : ''}">${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`, `Episodes: ${steps.join(', then ')}`],
}

/* ---------------------------------------------------------------- tiles */

const px = n => n.toFixed(1) + 'px'
/** The outline of a tile follows the scissors used on that island. */
function outline(style, seed, i) {
  if (style === 'pixel') return 'polygon(0 12px, 6px 12px, 6px 6px, 12px 6px, 12px 0, calc(100% - 12px) 0, calc(100% - 12px) 6px, calc(100% - 6px) 6px, calc(100% - 6px) 12px, 100% 12px, 100% calc(100% - 12px), calc(100% - 6px) calc(100% - 12px), calc(100% - 6px) calc(100% - 6px), calc(100% - 12px) calc(100% - 6px), calc(100% - 12px) 100%, 12px 100%, 12px calc(100% - 6px), 6px calc(100% - 6px), 6px calc(100% - 12px), 0 calc(100% - 12px))'
  if (style === 'cut') return i % 2
    ? 'polygon(0 0, calc(100% - 20px) 0, 100% 20px, 100% 100%, 20px 100%, 0 calc(100% - 20px))'
    : 'polygon(20px 0, 100% 0, 100% calc(100% - 20px), calc(100% - 20px) 100%, 0 100%, 0 20px)'
  if (style !== 'tear') return ''
  const roll = dice(hash(seed) + i)
  const side = (n, f) => Array.from({ length: n }, (_, k) => f(((k + roll(0.2, 0.8)) / n) * 100, roll(0, 4.5)))
  return `polygon(${[
    ...side(18, (p, d) => `${p.toFixed(1)}% ${px(d)}`), ...side(12, (p, d) => `calc(100% - ${px(d)}) ${p.toFixed(1)}%`),
    ...side(18, (p, d) => `${(100 - p).toFixed(1)}% calc(100% - ${px(d)})`), ...side(12, (p, d) => `${px(d)} ${(100 - p).toFixed(1)}%`),
  ].join(', ')})`
}

function board(post, last) {
  const made = arrange(post.stats ?? [], post.id, last)
  if (!made) return { html: '', plan: last }
  const inks = inksOf(post.by)
  const style = LOOKS[post.by]?.style ?? 'round'
  const tiles = colour(made.tiles, WISHES, NAMES, post.id)
  // On a phone the grid has two columns. A tile left alone there takes both.
  const narrow = tiles.filter(t => t.w < 4 && !['crowd', 'path'].includes(t.stat.kind))
  const alone = narrow.length % 2 ? narrow[0] : null
  const html = `<div class="board is-${style}" role="group" aria-label="Figures" style="--rows:${made.rows.length};grid-template-areas:${made.rows.map(r => `'${[...r].join(' ')}'`).join(' ')}">${tiles.map((t, i) => {
    const full = !narrow.includes(t) || t === alone
    const [seen, said] = FIGURES[t.stat.kind](t.stat, { ...t, alone: full }, { by: post.by, seed: post.id, style })
    const [bg, fg, more] = [inks[t.ink], textOn(inks, t.ink), second(inks, t.ink)]
    const clip = outline(style, post.id, i)
    return `<div class="tile k-${t.stat.kind} on-${t.ink}${t.h === 1 ? ' low' : ''}${full ? ' full' : ''}" style="grid-area:${t.name};--bg:${bg};--fg:${fg};--t:${more};--i:${i}${clip ? `;clip-path:${clip}` : ''}"><p class="sr">${esc(said)}.</p><div class="print" aria-hidden="true">${seen}</div></div>`
  }).join('')}</div>`
  return { html, plan: made.plan }
}

/* ---------------------------------------------------------------- posts */

/** The island in small, photographed by stamps.js. It stands wherever a person is named. */
export const stamp = (p, size = '') => `<span class="stamp ${size}" aria-hidden="true">${LOOKS[p.id] ? `<img src="/stamps/${esc(p.id)}.webp" alt="" loading="lazy" width="480" height="480">` : `<i>${esc(initials(p.name))}</i>`}</span>`
const stars = n => `<span class="stars" role="img" aria-label="${n} of 5 stars">${[1, 2, 3, 4, 5].map(i => `<svg class="${i <= n ? 'on' : ''}" aria-hidden="true"><use href="#star"/></svg>`).join('')}</span>`
const mean = list => list.reduce((sum, r) => sum + r.stars, 0) / list.length

const YOU = { id: '', name: 'You', role: '' }
const person = (s, id) => s.people.find(p => p.id === id) ?? YOU
const visit = (p, key, inner, cls) => (p.id ? `<a class="${cls}" href="#${esc(p.id)}" data-key="${esc(key)}">${inner}</a>` : `<span class="${cls}">${inner}</span>`)

const review = (s, post, r, i) => {
  const who = person(s, r.by)
  return `<li>${visit(who, `rev-${post.id}-${i}`, `${stamp(who, 'small')}<b>${esc(who.name)}</b>`, 'by')}${stars(r.stars)}<p>${esc(r.text)}</p></li>`
}

/** An example keeps its scripted numbers apart from what this account added. A saved post has only counted ones. */
export function reactions(s, post) {
  if (post.by) {
    const own = s.forum?.demo.find(d => d.id === post.id)
    return { example: true, on: Boolean(own?.liked), mine: own?.review ?? null, others: post.reviews, stats: { count: post.reviews.length, average: post.reviews.length ? mean(post.reviews) : null } }
  }
  return { example: false, on: post.liked, mine: post.reviews.find(r => r.mine) ?? null, others: post.reviews.filter(r => !r.mine), stats: post.reviewStats }
}
/** Reviews of a post that others can read are signed, so they need a listed profile. */
const mayReview = (s, post) => !post.shared || Boolean(s.home?.listed)
const ONLY_YOU = 'Only you can see this'
const EVERYONE = 'Everyone signed in can see this'
const small = (label, act, key) => `<button type="button" class="plain-button" data-do="${esc(act)}" data-key="${esc(key)}">${label}</button>`

export function like(s, post) {
  const { on, example } = reactions(s, post)
  const said = example ? `Like, ${many(post.likes, 'example like')}${on ? ' and yours' : ''}` : `Like, ${many(post.likes, 'like')}`
  return `<button type="button" class="act${on ? ' on' : ''}" data-do="like:${esc(post.id)}" data-key="like-${esc(post.id)}" aria-pressed="${on}" aria-label="${said}"><svg aria-hidden="true"><use href="#heart"/></svg>${num(post.likes)}${example && on ? ' <span>+ you</span>' : ''}</button>`
}

/** What this account wrote about a post. It is shown once, and written again only on request. */
const yours = (post, mine) => `<div class="yours"><p><b>Your review</b>${stars(mine.stars)}</p><p>${esc(mine.text)}</p>
  <p class="sees">${post.shared ? EVERYONE : ONLY_YOU}. ${small('Edit', 'edit:' + post.id, 'edit-' + post.id)} ${small('Delete', 'unreview:' + post.id, 'unreview-' + post.id)}</p></div>`

function write(s, post, mine) {
  if (!mayReview(s, post)) return '<p class="sees">To review posts by members, first list your island in <a href="#me">My space</a>.</p>'
  const { stars: given, text = '' } = s.drafts?.get(post.id) ?? mine ?? {}
  return `<form class="write" data-review="${esc(post.id)}">
      <fieldset><legend class="sr">Your rating</legend>${[5, 4, 3, 2, 1].map(i => `<input type="radio" name="stars" id="s-${esc(post.id)}-${i}" value="${i}" required${Number(given) === i ? ' checked' : ''}><label for="s-${esc(post.id)}-${i}"><span class="sr">${many(i, 'star')}</span><svg aria-hidden="true"><use href="#star"/></svg></label>`).join('')}</fieldset>
      <label class="sr" for="t-${esc(post.id)}">Your review</label><textarea id="t-${esc(post.id)}" name="text" rows="2" maxlength="280" required data-key="write-${esc(post.id)}" aria-describedby="w-${esc(post.id)}" placeholder="What worked, what did not?">${esc(text)}</textarea>
      <button type="submit" class="chip" data-key="send-${esc(post.id)}">${mine ? 'Update review' : 'Save review'}</button>
      <p class="sees" id="w-${esc(post.id)}">${post.shared ? 'Everyone signed in will see this review with your name and craft.' : 'Only you will see this review.'}</p>
      <p class="problem" role="alert"></p></form>`
}

export function talk(s, post) {
  const open = s.open.has(post.id)
  const { example, mine, others, stats } = reactions(s, post)
  const list = open ? others : others.slice(0, 1)
  const n = stats.count
  return `<div class="acts"><span data-like="${esc(post.id)}">${like(s, post)}</span>
      <button type="button" class="act" data-do="reviews:${esc(post.id)}" data-key="reviews-${esc(post.id)}" aria-expanded="${open}">
        ${n ? `<svg class="gold" aria-hidden="true"><use href="#star"/></svg>${stats.average.toFixed(1)} <span>${many(n, 'review')}</span>` : '<span>Write the first review</span>'}</button>
      ${post.by ? `<button type="button" class="act" data-do="analysis:${esc(post.by)}" data-key="analysis-${esc(post.id)}"><svg aria-hidden="true"><use href="#chart"/></svg><span>Analysis</span></button>` : ''}
      ${post.mine ? `<button type="button" class="act" data-do="remove:${esc(post.id)}" data-key="remove-${esc(post.id)}"><span>Delete post</span></button>` : ''}</div>
    <p class="problem" role="alert" data-trouble="${esc(post.id)}"></p>
    ${example ? '<p class="scripted">Example likes and reviews</p>' : ''}
    ${post.voices?.length ? `<div class="voices"><p>Fans wrote</p>${post.voices.map(v => `<blockquote>${esc(v.text)}${v.times > 1 ? `<span> ${num(v.times)} times</span>` : ''}</blockquote>`).join('')}</div>` : ''}
    ${list.length ? `<ul class="reviews">${list.map((r, i) => (example ? review(s, post, r, i) : signedReview(post, r))).join('')}</ul>` : ''}
    ${open && post.reviews.length < n ? `<p class="sees">Showing ${num(post.reviews.length)} of ${num(n)} reviews, newest first. The rating includes all of them.</p>` : ''}
    ${mine && !s.editing?.has(post.id) ? yours(post, mine) : open ? write(s, post, mine) : ''}`
}

/** Members are named as they listed themselves, and their name leads to their island. */
const member = author => ({ id: author ? 'members/' + author.id : '', name: author?.name ?? 'A member' })
const signedReview = (post, r) => {
  const who = member(r.author)
  return `<li>${visit(who, `rev-${post.id}-${r.author?.id}`, `${stamp(who, 'small')}<b>${esc(who.name)}</b>`, 'by')}${stars(r.stars)}<p>${esc(r.text)}</p></li>`
}

/** Attributes of a piece of glass in the colour and the cut of one island. map.js draws it. */
export function glass(id, key) {
  const { deep, mid } = inksOf(id)
  const ink = blend(deep, mid, 0.3)
  return `data-glass="${esc(key)}" data-lazy data-theme="${esc(id)}" data-ink="${ink}" style="--accent:${LOOKS[id]?.accent ?? '#c6ff1a'};--glass:${ink}"`
}

/** One post, and the plan of its grid so that the next one looks different. */
export function article(s, post, last = '') {
  const who = person(s, post.by)
  const { html, plan } = board(post, last)
  return [`<article class="post${html ? '' : ' words'}" id="post-${esc(post.id)}" data-post="${esc(post.id)}" ${glass(post.by, 'post-' + post.id)} aria-labelledby="by-${esc(post.id)}">
    <header>${visit(who, 'by-' + esc(post.id), `${stamp(who)}<span><b id="by-${esc(post.id)}">${esc(who.name)}</b><span>${esc(who.role)}</span></span>`, 'author')}<time>${esc(post.at)}</time></header>
    <p class="copy">${esc(post.text)}</p>
    ${html}
    <footer data-talk="${esc(post.id)}">${talk(s, post)}</footer>
  </article>`, plan]
}

const when = at => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** A post that somebody saved here. It carries no figures, because nothing about it was analysed. */
export function entry(s, post) {
  const who = post.mine ? YOU : member(post.author)
  const role = post.mine ? (post.shared ? EVERYONE : ONLY_YOU) : 'Member' + (post.author?.craft ? ', ' + post.author.craft : '')
  const id = esc(post.id)
  return `<article class="post words entry" id="post-${id}" data-post="${id}" ${glass('', 'post-' + post.id)} aria-labelledby="by-${id}">
    <header>${visit(who, 'by-' + post.id, `${stamp(who)}<span><b id="by-${id}">${esc(who.name)}</b><span>${esc(role)}</span></span>`, 'author')}<time datetime="${new Date(post.at).toISOString()}">${when(post.at)}</time></header>
    <p class="copy">${esc(post.text)}</p>
    <footer data-talk="${id}">${talk(s, post)}</footer>
  </article>`
}

/** Saved posts, apart from the examples. Nothing is shown until there is something to show. */
export function entries(s) {
  const f = s.forum
  if (!f) return ''
  const option = (label, on, key) => `<button type="button" data-do="following:${key}" data-key="show-${key}" aria-pressed="${on}">${label}</button>`
  const head = `<div class="entries-head"><h2 class="feed-title" tabindex="-1">Saved posts</h2>
    <div class="switch" role="group" aria-label="Whose posts to show">${option('All', !s.following, 'all')}${option('Following', Boolean(s.following), 'only')}</div></div>`
  // Without the choice, somebody whose filter fails or finds nothing could not leave it.
  const top = s.following || f.total ? head : ''
  if (f.lost) return top + `<p class="about-feed" role="alert">Saved posts did not load. ${small('Try again', 'page:' + f.lost, 'page-again')}</p>`
  if (f.loading) return top + '<p class="about-feed" role="status">Loading saved posts</p>'
  if (!f.total) return s.following ? `${head}<p class="about-feed">Nothing here yet. Posts that the members you follow share will show up here. <a href="#members">Find members to follow</a></p>` : ''
  const pages = Math.ceil(f.total / f.limit)
  const turn = (label, page, off) => `<button type="button" class="chip" data-do="page:${page}" data-key="${label}"${off ? ' disabled' : ''}>${label}</button>`
  return `${head}
    ${f.items.map(post => entry(s, post)).join('')}
    ${pages > 1 ? `<nav class="pager" aria-label="Saved posts">${turn('Newer', f.page - 1, f.page === 1)}<span>Page ${num(f.page)} of ${num(pages)}</span>${turn('Older', f.page + 1, f.page === pages)}</nav>` : ''}`
}

/** Who will read a new post is said and chosen before it is saved. It is private unless somebody decides otherwise. */
function compose(s) {
  const { text = '', audience } = s.drafts?.get('') ?? {}
  const share = Boolean(s.home?.listed)
  const choice = (value, label, on) => `<label><input type="radio" name="audience" value="${value}" data-key="to-${value}"${on ? ' checked' : ''}><span>${label}</span></label>`
  return `<form class="compose" id="compose" data-glass="compose" data-lazy data-round="26">
        <label for="words">What did you make, fix or learn?</label>
        <textarea id="words" name="text" rows="1" maxlength="280" required data-key="words" aria-describedby="sees">${esc(text)}</textarea>
        <button type="submit" class="chip" data-key="post">Post</button>
        ${share ? `<fieldset class="audience" id="sees"><legend>Who can see it?</legend>${choice('me', 'Only me', audience !== 'all')}${choice('all', 'Everyone signed in, with my name and craft', audience === 'all')}</fieldset>`
          : '<p class="sees" id="sees">Only you will see this. To share posts, list your island in <a href="#me">My space</a>.</p>'}
        <p class="problem" role="alert"></p>
      </form>`
}

/** Asks once more, because a deleted text cannot be brought back. */
export const farewell = (id, what) => `<h2 id="info-title">Delete this ${what}?</h2>
  <p>${what === 'post' ? 'Its likes and reviews are deleted too.' : 'Its stars and its text are deleted.'} This cannot be undone.</p>
  <p class="problem" role="alert"></p>
  <div class="farewell"><button type="button" class="main" data-do="erase:${esc(id)}:${what}">Delete ${what}</button>
  <button type="button" class="plain-button" data-do="close" autofocus>Keep it</button></div>`

/** One person, or one plan of theirs, in a side column. */
export const line = (who, title, note, key) => `<li>${visit(who, key, `${stamp(who, 'small')}<span><b>${esc(title)}</b><span>${esc(note)}</span></span>`, 'line')}</li>`

/** The posts, with the real channel on one side and suggestions on the other. */
export function feed(s) {
  let last = ''
  const posts = s.feed.posts.map(post => {
    const [html, plan] = article(s, post, last)
    last = plan
    return html
  }).join('')
  const real = s.people.find(p => p.real)
  return `${defs(s.people.map(p => p.id))}
  <div class="home-page">
    <h1 class="sr" tabindex="-1">Feed</h1>
    ${real ? `<aside class="channel-card" aria-label="Real channel" ${glass(real.id, 'real').replace('data-lazy ', '')}>
      <a href="#${esc(real.id)}" data-key="real">${stamp(real, 'large')}<b>${esc(real.name)}</b><span>${esc(real.role)}. ${num(real.followers)} subscribers on ${esc(real.platform)}.</span></a>
      <p class="badge">Real channel</p>
    </aside>` : ''}
    <div class="feed">
      ${compose(s)}
      <section class="entries" data-entries aria-label="Saved posts">${entries(s)}</section>
      <p class="about-feed"><b>Example posts.</b> These creators are fictional. Their posts, likes and reviews are written for the demo, and the figures come from the analysis of fictional data. Only you can see what you add to them.</p>
      ${posts}
    </div>
    <aside class="rail" data-glass="rail" data-tone="smoke" data-round="22" aria-label="Suggestions">
      <h2>People you may know</h2>
      <ul>${s.feed.people.map(id => person(s, id)).map(p => line(p, p.name, p.role, 'know-' + p.id)).join('')}</ul>
      <h2>Most wanted next</h2>
      <ul>${s.feed.plans.map((p, i) => line(person(s, p.by), p.title, p.note, 'plan-' + i)).join('')}</ul>
    </aside>
  </div>`
}

/* ---------------------------------------------------------------- search */

export { fold }
/** Marks the words that were typed. Accents do not matter, so "afis" finds Afiș. */
function lit(text, words) {
  const chars = [...text]
  const plain = chars.map(c => fold(c) || ' ')
  const hit = new Array(chars.length).fill(false)
  const line = plain.map(c => c[0]).join('')
  for (const word of words) for (let at = line.indexOf(word); at >= 0; at = line.indexOf(word, at + word.length)) hit.fill(true, at, at + word.length)
  return chars.map((c, i) => (hit[i] && !hit[i - 1] ? '<mark>' : '') + esc(c) + (hit[i] && !hit[i + 1] ? '</mark>' : '')).join('')
}

export function seek(s, query) {
  const words = fold(query).split(/\s+/).filter(Boolean)
  const all = text => words.every(w => text.includes(w))
  if (!words.length) return { words, people: [], posts: [] }
  // Names first, then roles and everything else.
  const people = s.people.map(p => ({ p, name: fold(p.name), rest: fold([p.name, p.role, p.series, p.city, p.product, p.goal].join(' ')) }))
    .filter(x => all(x.rest)).sort((a, b) => all(b.name) - all(a.name)).map(x => x.p)
  const posts = (s.feed?.posts ?? []).filter(post => {
    const who = person(s, post.by)
    return all(fold([post.text, who.name, who.series ?? '', ...(post.voices ?? []).map(v => v.text), ...(post.stats ?? []).filter(x => x.kind === 'ask').map(x => x.text), ...post.reviews.map(r => r.text)].join(' ')))
  })
  return { words, people: people.slice(0, 4), posts: posts.slice(0, 5) }
}

export function results(s, query) {
  const { words, people, posts } = seek(s, query)
  if (!words.length) return ''
  if (!people.length && !posts.length) return `<p class="none">Nothing for “${esc(query.trim())}”. Try a name, a city or a craft.</p>`
  const row = (act, who, title, note) => `<li><button type="button" data-do="${act}">${stamp(who)}<span><b>${lit(title, words)}</b><span>${lit(note, words)}</span></span></button></li>`
  return `${people.length ? `<h2>People</h2><ul>${people.map(p => row('found:' + esc(p.id), p, p.name, p.role)).join('')}</ul>` : ''}
    ${posts.length ? `<h2>Posts</h2><ul>${posts.map(post => {
      const who = person(s, post.by)
      // When the words are not in the post itself, the line below shows where they were found.
      const seen = text => words.every(w => fold(text).includes(w))
      const quote = seen(post.text + ' ' + who.name) ? null : [...(post.stats ?? []).filter(x => x.kind === 'ask'), ...(post.voices ?? []), ...post.reviews].map(x => x.text).find(seen)
      return row('found:feed/' + esc(post.id), who, post.text, `${who.name}, ${quote ? `“${quote}”` : post.at}`)
    }).join('')}</ul>` : ''}`
}
