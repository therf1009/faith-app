import { share } from './basics.js'
import { arrow, button, day, esc, next, num } from './views.js'

/**
 * The five steps of a real channel. Every figure comes from the published snapshot that
 * the server sends. The charts are plain SVG and HTML: each mark has a tip, and every
 * chart has its numbers in a table too.
 */

export const STEPS = [
  { id: 'channel', label: 'Channel' },
  { id: 'shorts', label: 'Shorts' },
  { id: 'comments', label: 'Comments' },
  { id: 'change', label: 'Change' },
  { id: 'test', label: 'Next test' },
]

const KINDS = [['short', 'Shorts'], ['video', 'Videos'], ['live', 'Live']]
const kind = format => KINDS.find(([k]) => k === format)[1].replace(/s$/, '')
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const month = key => MONTHS[Number(key.slice(5)) - 1]
const date = iso => `${day(iso.slice(0, 10))} ${iso.slice(0, 4)}`
const signed = n => `${n < 0 ? '−' : '+'}${num(Math.abs(n))}%`
const sum = (list, f) => list.reduce((n, x) => n + f(x), 0)
const tip = text => ` data-tip="${esc(text)}"`
const short = views => (views >= 1000 ? num(views / 1000) + 'k' : num(views))
/** A title without its tags. Some clips have nothing but tags, so they are named after their day. */
const plain = u => u.title.replace(/\s*#[^\s#]+/g, '').trim() || `Clip of ${day(u.at.slice(0, 10))}`
const length = s => (s < 60 ? `${num(s)} s` : `${num(Math.round(s / 60))} min`)

/**
 * What the tips say, for a keyboard, a finger and a screen reader. A long one scrolls in its own box,
 * so that a chart never adds more than two stops for the Tab key.
 */
const table = (name, heads, rows) => `<details class="data"><summary>Show the numbers<span class="sr">: ${esc(name)}</span></summary><div class="scroll" tabindex="0" role="region" aria-label="${esc(name)}"><table>
  <thead><tr>${heads.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(([head, ...cells]) => `<tr><th scope="row">${head}</th>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`
const part = (value, total) => `${num(value)} (${num((value / total) * 100)}%)`
const legend = items => `<p class="tones">${items.map(([cls, label]) => `<span><i class="${cls}"></i>${label}</span>`).join('')}</p>`

/* ---------------------------------------------------------------- charts */

/** One bar cut into parts. A part too thin for its label is named in the legend and the table. */
const split = (name, parts) => {
  const total = sum(parts, p => p.value)
  return `<div class="share-bar" role="img" aria-label="${esc(name + ': ' + parts.map(p => `${p.label} ${num(p.value)}`).join(', '))}">${parts.map(p => {
    const share = (p.value / total) * 100
    return `<i class="${p.cls}" style="flex-grow:${p.value}"${tip(`${p.label}: ${num(p.value)}, ${num(share)}%`)}>${share > 12 ? `<b>${p.text ?? num(p.value)}</b>` : ''}</i>`
  }).join('')}</div>`
}

/** Columns on one shared baseline. `parts` are stacked from the bottom. */
const columns = (title, list, { mark = [] } = {}) => {
  const top = Math.max(...list.map(x => sum(x.parts, p => p.value)))
  return `<figure class="monthly"><figcaption>${title}</figcaption>
    <div class="pillars" style="--n:${list.length}">${list.map((x, i) => {
      const value = sum(x.parts, p => p.value)
      return `<div class="pillar"${tip(x.tip)}><span>${mark.includes(i) ? short(value) : ''}</span>${[...x.parts].reverse().map(p => `<i class="${p.cls}" style="height:${(p.value / top) * 82}%"></i>`).join('')}</div>`
    }).join('')}</div>
    <div class="ticks" style="--n:${list.length}" aria-hidden="true">${list.map(x => `<span>${x.label}</span>`).join('')}</div></figure>`
}

/** Dots on a field of 640 by 300. Both scales are given as functions from 0 to 1. */
const field = ({ name, dots, across, up, x, y, lines = '', notes = [] }) => {
  const [L, R, T, B] = [50, 628, 16, 262]
  const px = v => (L + x(v) * (R - L)).toFixed(1)
  const py = v => (B - y(v) * (B - T)).toFixed(1)
  return `<svg class="field-chart" viewBox="0 0 640 300" role="img" aria-label="${esc(name)}">
    <g class="grid">${up.map(([v, label]) => `<line x1="${L}" x2="${R}" y1="${py(v)}" y2="${py(v)}"/><text x="${L - 9}" y="${py(v)}" dy=".34em" text-anchor="end">${label}</text>`).join('')}
    ${across.map(([v, label]) => `<text x="${px(v)}" y="${B + 25}" text-anchor="middle">${label}</text>`).join('')}</g>
    ${typeof lines === 'function' ? lines(px, py, { L, R, T, B }) : lines}
    ${dots.map(d => `<g class="dot ${d.cls ?? ''}"${tip(d.tip)}><circle class="reach" cx="${px(d.x)}" cy="${py(d.y)}" r="13"/><circle cx="${px(d.x)}" cy="${py(d.y)}" r="${d.r ?? 4.5}"/></g>`).join('')}
    ${notes.map(n => `<text class="note" x="${px(n.x)}" y="${py(n.y)}" dx="${n.dx ?? 11}" dy="${n.dy ?? 5}" text-anchor="${n.end ? 'end' : 'start'}">${esc(n.text)}</text>`).join('')}
  </svg>`
}
const log = (from, to) => v => (Math.log10(Math.max(v, from)) - Math.log10(from)) / (Math.log10(to) - Math.log10(from))
/** One row for each dot, with the same facts as its tip. */
const clips = (name, list) => table(name, ['Short', 'Views', 'Accounts'], list.map(u => [`${esc(plain(u))} <small>${date(u.at)}</small>`, num(u.views), num(u.accounts)]))
const inOrder = list => [...list].sort((a, b) => a.at.localeCompare(b.at))
const about = u => `${plain(u)}\n${date(u.at)}, ${num(u.views)} views, ${num(u.accounts)} ${u.accounts === 1 ? 'account' : 'accounts'} commented`

/** How many uploads each day had. Days without any are left out. */
function perDay(r) {
  const days = new Map()
  for (const { at } of inOrder(r.uploads)) days.set(at.slice(0, 10), (days.get(at.slice(0, 10)) ?? 0) + 1)
  return days
}

/** A day per square, a column per week, from the end of April to December 2025. */
function calendar(r) {
  const days = perDay(r)
  const start = Date.UTC(2025, 3, 28)
  const weeks = 36
  const cells = []
  const names = []
  for (let w = 0; w < weeks; w++) for (let k = 0; k < 7; k++) {
    const at = new Date(start + (w * 7 + k) * 864e5)
    const iso = at.toISOString().slice(0, 10)
    const n = days.get(iso) ?? 0
    if (iso.endsWith('-01') && iso < '2026') names.push(`<text x="${w * 17.4}" y="12">${MONTHS[at.getUTCMonth()]}</text>`)
    if (iso < '2026') cells.push(`<rect x="${(w * 17.4).toFixed(1)}" y="${20 + k * 17.4}" width="15.4" height="15.4" rx="3.5" class="n${Math.min(n, 3)}"${tip(`${date(iso)}: ${n ? `${n} upload${n > 1 ? 's' : ''}` : 'nothing'}`)}/>`)
  }
  return `<svg class="calendar" viewBox="0 0 ${weeks * 17.4} 142" role="img" aria-label="Uploads per day from May to December 2025, on ${days.size} different days">${names.join('')}${cells.join('')}</svg>`
}

/* ---------------------------------------------------------------- 1 channel */

export function channel({ result: r }) {
  const f = r.formats
  const parts = (key, text) => KINDS.map(([k, label]) => ({ cls: 'c-' + k, label, value: f[k][key], text: text?.(f[k][key]) }))
  const tall = Math.max(...r.tags.map(t => t.count))
  return `<div class="panels channel">
    <section class="score" data-glass="main" data-tone="acid">
      <h1 tabindex="-1" class="sr">${num(r.channel.totalViews)} views</h1>
      <p class="number long" data-count="${r.channel.totalViews}" aria-hidden="true">${num(r.channel.totalViews)}</p>
      <p class="lead">views on ${num(r.channel.publicUploads)} uploads</p>
      <p>${num(r.channel.subscribers)} subscribers. Joined in January 2025.</p>
    </section>
    <section class="truth" data-glass="side" data-late="90">
      <h2>No recent trend</h2>
      <p class="number none">Unavailable</p>
      <p>The last upload was ${num(r.channel.daysSinceLastUpload)} days ago, on ${date(r.channel.mostRecentPublicationUtc)}. We compare two recent months once both have five posts. Both are empty.</p>
      <p class="quiet">Nothing was filled in.</p>
    </section>
    <section data-glass="wide" data-late="170">
      <div class="row"><h2>Shorts carry the channel</h2>${legend(KINDS.map(([k, label]) => ['c-' + k, label]))}</div>
      <div class="pair-of"><p>Uploads</p>${split('Uploads', parts('uploads'))}<p>Views</p>${split('Views', parts('views', v => `${num((v / r.channel.totalViews) * 100)}%`))}</div>
      ${table('Uploads by format', ['Format', 'Uploads', 'Views', 'Typical views', 'Typical length'], KINDS.map(([k, label]) => [label, part(f[k].uploads, sum(KINDS, ([x]) => f[x].uploads)), part(f[k].views, sum(KINDS, ([x]) => f[x].views)), num(f[k].medianViews), length(f[k].medianDurationSeconds)]))}
    </section>
    <section data-glass="group-0" data-late="240">
      <div class="row"><h2>${num(new Set(r.uploads.map(u => u.at.slice(0, 10))).size)} days with an upload</h2><p class="tones steps"><span>None <i class="n0"></i><i class="n1"></i><i class="n2"></i><i class="n3"></i> 3 or more</span></p></div>
      ${calendar(r)}
      <p>Almost daily through the summer. From October it goes quiet.</p>
      <p class="quiet">In 3D, each tower is a month. One figure represents about ${num(share(r.current))} comments.</p>
      ${table('Uploads by day', ['Day', 'Uploads'], [...perDay(r)].map(([d, n]) => [date(d), num(n)]))}
      <p class="quiet">The table lists the days with an upload. All other days until 31 December 2025 had none.</p>
    </section>
    <section data-glass="group-1" data-late="300">
      <h2>His own tags</h2>
      <ul class="lines">${r.tags.map(t => `<li${tip(`${t.tag} is in ${t.count} of ${r.channel.publicUploads} titles`)}><span>${esc(t.tag)}</span><i style="width:${(t.count / tall) * 100}%"></i><b>${t.count}</b></li>`).join('')}</ul>
      <p class="quiet">Titles with each tag, out of ${num(r.channel.publicUploads)}.</p>
    </section>
    <footer>${button('Where this comes from', 'formula', { kind: 'plain-button' })}${next('Look at the Shorts', 1)}</footer>
  </div>`
}

/* ---------------------------------------------------------------- 2 shorts */

export function shorts({ result: r }) {
  const list = r.uploads.filter(u => u.format === 'short')
  const { topTwoShorts: two, mostViewedShorts: best, shortsByDuration: by } = r.highlights
  const median = r.formats.short.medianViews
  const [first, last] = [Date.UTC(2025, 4, 1), Date.UTC(2025, 11, 31)]
  const leaders = new Set(best.map(b => b.id))
  const sizes = [['10 s or shorter', by.through10Seconds], ['Longer than 10 s', by.over10Seconds]]
  const peak = r.months.reduce((at, m, i) => (m.views > r.months[at].views ? i : at), 0)
  const high = r.months.reduce((at, m, i) => (m.medianViews > r.months[at].medianViews ? i : at), 0)
  const busy = r.months.reduce((at, m, i) => (m.uploads > r.months[at].uploads ? i : at), 0)
  const named = id => list.find(u => u.id === id)
  return `<div class="panels shorts">
    <section class="title" data-glass="main"><h1 tabindex="-1">Two clips, a fifth of the views</h1>
      <p>The two biggest made ${num(two.shareOfShortViewsPct)}% of all Shorts views. A typical Short gets ${num(median)}.</p></section>
    <section data-glass="wide" data-late="90">
      <h2>Every Short, by day and views</h2>
      ${field({
        name: `${list.length} Shorts. The median is ${num(median)} views. The highest has ${num(best[0].views)}.`,
        x: v => (v - first) / (last - first), y: log(100, 40000),
        across: r.months.map(m => [Date.UTC(2025, Number(m.month.slice(5)) - 1, 15), month(m.month)]), up: [[100, '100'], [1000, '1k'], [10000, '10k'], [40000, '40k']],
        lines: (px, py, { L, R }) => `<line class="median" x1="${L}" x2="${R}" y1="${py(median)}" y2="${py(median)}"/><text class="note" x="${px(Date.UTC(2025, 9, 31))}" y="${py(median)}" dy="-8" text-anchor="middle">${num(median)}</text>`,
        dots: list.map(u => ({ x: Date.parse(u.at), y: u.views, cls: leaders.has(u.id) ? 'lead-dot' : '', r: leaders.has(u.id) ? 6 : 4.5, tip: about(u) })),
        notes: best.slice(0, 1).map(b => ({ x: Date.parse(b.publishedUtc), y: b.views, text: plain(named(b.id)), dx: -11, end: true })),
      })}
      <p class="quiet">The dashed line marks the median. On this log scale, the gap from 100 to 1,000 is the same as from 1,000 to 10,000. Views are lifetime totals at the snapshot date. In 3D, bright cards represent Shorts at or above the median.</p>
      ${clips('Every Short, oldest first', inOrder(list))}
    </section>
    <section data-glass="group-0" data-late="160">
      <div class="row"><h2>Month by month</h2>${legend([['c-short', 'Shorts'], ['c-lead', 'Best clip of the month']])}</div>
      <div class="three">
        ${columns('Uploads', r.months.map(m => ({ label: month(m.month)[0], tip: `${month(m.month)}: ${m.uploads} Shorts`, parts: [{ cls: 'c-short', value: m.uploads }] })), { mark: [busy] })}
        ${columns('Views', r.months.map(m => ({ label: month(m.month)[0], tip: `${month(m.month)}: ${num(m.views)} views, ${num(m.views - m.viewsWithoutTop)} from the best clip`, parts: [{ cls: 'c-short', value: m.viewsWithoutTop }, { cls: 'c-lead', value: m.views - m.viewsWithoutTop }] })), { mark: [peak] })}
        ${columns('Typical views', r.months.map(m => ({ label: month(m.month)[0], tip: `${month(m.month)}: half the Shorts got more than ${num(m.medianViews)} views`, parts: [{ cls: 'c-short', value: m.medianViews }] })), { mark: [high] })}
      </div>
      ${table('Shorts by month', ['2025', 'Shorts', 'Views', 'Best clip', 'Typical'], r.months.map(m => [month(m.month), num(m.uploads), num(m.views), num(m.views - m.viewsWithoutTop), num(m.medianViews)]))}
    </section>
    <section class="half" data-glass="group-1" data-late="230">
      <h2>Shorter did better</h2>
      <ul class="lines wide-name">${sizes.map(([name, x]) => `<li${tip(`${name}: ${x.uploads} Shorts, typically ${num(x.medianViews)} views`)}><span>${name}</span><i style="width:${(x.medianViews / sizes[0][1].medianViews) * 100}%"></i><b>${num(x.medianViews)}</b></li>`).join('')}</ul>
      <p class="quiet">Typical views, ${sizes[0][1].uploads} and ${sizes[1][1].uploads} Shorts. This is a pattern, not a cause.</p>
    </section>
    <section class="half" data-glass="side" data-late="290">
      <h2>Most watched</h2>
      <ol class="top">${best.map(b => `<li><a href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">${esc(plain(named(b.id)))}</a><b>${num(b.views)}</b></li>`).join('')}</ol>
    </section>
    <footer>${next('See who answered', 2)}</footer>
  </div>`
}

/* ---------------------------------------------------------------- 3 comments */

export function comments({ result: r }) {
  const m = r.messages
  const list = r.uploads.filter(u => u.format === 'short')
  const { mostDiscussedShorts: talked, mostViewedShorts: watched } = r.highlights
  const named = id => list.find(u => u.id === id)
  const [loud, quiet] = [named(talked[0].id), named(watched[0].id)]
  const marked = new Set([loud.id, quiet.id])
  const most = talked[0].commentingAccounts
  return `<div class="panels comments">
    <section class="title" data-glass="main"><h1 tabindex="-1">Watched is not discussed</h1>
      <p>“${esc(plain(loud))}” got ${num(loud.views)} views and comments from ${num(loud.accounts)} accounts. “${esc(plain(quiet))}” got ${num(quiet.views)} views and one.</p></section>
    <section data-glass="wide" data-late="90">
      <h2>Accounts commenting, against views</h2>
      ${field({
        name: `${list.length} Shorts by views and by how many accounts commented. The most discussed has ${loud.accounts} accounts and ${num(loud.views)} views. The most watched has ${quiet.accounts} and ${num(quiet.views)} views.`,
        x: log(100, 45000), y: v => v / (most + 1), across: [[100, '100'], [1000, '1k'], [10000, '10k'], [40000, '40k views']], up: [[0, '0'], [5, '5'], [10, '10'], [15, '15']],
        dots: list.map(u => ({ x: u.views, y: u.accounts, cls: marked.has(u.id) ? 'lead-dot' : '', r: marked.has(u.id) ? 7 : 4.5, tip: about(u) })),
        notes: [{ x: loud.views, y: loud.accounts, text: plain(loud) }, { x: quiet.views, y: quiet.accounts, text: plain(quiet), dx: 4, dy: -15, end: true }],
      })}
      <p class="quiet">Each dot is one Short. Higher means more different accounts commented.</p>
      ${clips('Every Short, most accounts first', [...list].sort((a, b) => b.accounts - a.accounts || b.views - a.views))}
    </section>
    <section data-glass="group-0" data-late="160">
      <div class="row"><h2>${num(m.total)} comments, sorted</h2>${legend([['c-short', 'Counted'], ['c-video', 'His own'], ['c-live', 'Repeats']])}</div>
      ${split('Comments', [{ cls: 'c-short', label: 'Counted', value: m.counted }, { cls: 'c-video', label: 'His own replies', value: m.own }, { cls: 'c-live', label: 'Repeats by the same account', value: m.repeats }])}
      ${table('Comments, sorted', ['Kind', 'Comments'], [['Counted', m.counted], ['His own replies', m.own], ['Repeats by the same account', m.repeats]].map(([name, n]) => [name, part(n, m.total)]))}
      <p>Each account counts once per upload, so ${num(m.counted)} stay. He wrote ${num(m.own)} himself, which is a creator answering his audience.</p>
      <p class="quiet">In 3D, the comments set aside float above the rest. The model found ${num(m.kinds.request)} possible requests and left ${num(m.kinds.uncertain)} messages unclassified.</p>
    </section>
    <section data-glass="group-1" data-late="230">
      <h2>Most discussed Shorts</h2>
      <ul class="lines links">${talked.map(t => `<li${tip(about(named(t.id)))}><a href="${esc(t.url)}" target="_blank" rel="noopener noreferrer">${esc(plain(named(t.id)))}</a><i style="width:${(t.commentingAccounts / most) * 100}%"></i><b>${t.commentingAccounts}</b></li>`).join('')}</ul>
      ${clips('Most discussed and most watched Shorts', [...new Set([...talked, ...watched].map(t => t.id))].map(named))}
    </section>
    <footer>${next('Compare two periods', 3)}</footer>
  </div>`
}

/* ---------------------------------------------------------------- 4 change */

export function change({ result: r }) {
  const { prior: a, current: b, changePct: c, commenterOverlap: o, windows } = r.compare
  const span = w => `${day(w.from)} to ${day(w.through)}`
  const rows = [
    ['Uploads', a.uploads, b.uploads, c.uploads], ['Total views', a.views, b.views, c.views], ['Typical views', a.medianViews, b.medianViews, c.medianViews],
    ['Average without the best clip', a.meanViewsWithoutTop, b.meanViewsWithoutTop, c.meanViewsWithoutTop], ['Accounts commenting per Short', a.visibleComments.pairsPerPost, b.visibleComments.pairsPerPost, c.pairsPerPost],
  ]
  const widest = Math.max(...rows.map(x => Math.abs(x[3])))
  const show = n => (n < 10 ? n.toFixed(2) : num(Math.round(n)))
  const strip = windows.map(w => r.uploads.filter(u => u.format === 'short' && u.at.slice(0, 10) >= w.from && u.at.slice(0, 10) <= w.through))
  return `<div class="panels change">
    <section class="title" data-glass="main"><h1 tabindex="-1">Fewer views in total, more on a typical Short</h1>
      <p>His last two active periods, 28 days each. One hit made ${num(a.top.pct)}% of the earlier views. The Short in the middle still got more views than before.</p></section>
    <section data-glass="wide" data-late="90">
      <div class="row"><h2>What moved</h2>${legend([['c-fell', 'Down'], ['c-rose', 'Up']])}</div>
      <ul class="swing">${rows.map(([name, x, y, n]) => `<li${tip(`${name}: ${show(x)} before, ${show(y)} after`)}><span>${name}</span><div class="${n < 0 ? 'fell' : 'rose'}"><i style="width:${(Math.abs(n) / widest) * 50}%"></i></div><b>${signed(n)}</b></li>`).join('')}</ul>
      ${table('Two periods', ['2025', span(windows[0]), span(windows[1])], rows.map(([name, x, y]) => [name, show(x), show(y)]))}
    </section>
    <section data-glass="group-0" data-late="160">
      <h2>Each Short in both periods</h2>
      ${field({
        name: `Views per Short. Typical before: ${num(a.medianViews)}, typical after: ${num(b.medianViews)}.`,
        x: v => v, y: log(300, 40000), across: [[0.25, `${span(windows[0])}, ${a.uploads} Shorts`], [0.75, `${span(windows[1])}, ${b.uploads} Shorts`]], up: [[300, '300'], [1000, '1k'], [10000, '10k'], [40000, '40k']],
        lines: (px, py) => [[a, 0.25, -1], [b, 0.75, 1]].map(([x, at]) => `<line class="median" x1="${px(at - 0.21)}" x2="${px(at + 0.21)}" y1="${py(x.medianViews)}" y2="${py(x.medianViews)}"/>`).join(''),
        dots: strip.flatMap((list, w) => list.map((u, i) => ({ x: 0.25 + w * 0.5 + ((i + 0.5) / list.length - 0.5) * 0.38, y: u.views, tip: about(u) }))),
        notes: [[a, 0.46], [b, 0.96]].map(([x, at]) => ({ x: at, y: x.medianViews, text: num(x.medianViews), dx: 4, dy: -8, end: true })),
      })}
      <p class="quiet">The dashed lines show a typical Short. Older clips had longer to collect views.</p>
      ${strip.map((list, w) => `<h3>${span(windows[w])}</h3>${clips(`Shorts from ${span(windows[w])}`, inOrder(list))}`).join('')}
    </section>
    <section data-glass="group-1" data-late="230">
      <h2>Who came back to comment</h2>
      <div class="gates"><p><b>${o.earlierAccounts - o.accountsInBoth}</b>only before</p><p><b>${o.accountsInBoth}</b>in both</p><p><b>${o.laterAccounts - o.accountsInBoth}</b>only after</p></div>
      <p>In 3D, the three groups have their own gates. The busiest account in the first period commented on ${o.earlierMaxPostsPerAccount} of ${a.uploads} Shorts. In the second, the maximum was ${o.laterMaxPostsPerAccount} of ${b.uploads}.</p>
      <p class="quiet">${r.phase3?.historicalOverlap?.pctOfEarlier == null ? '' : `Of ${num(o.earlierAccounts)} earlier commenting accounts, ${num(o.accountsInBoth)} (${num(r.phase3.historicalOverlap.pctOfEarlier)}%) appeared in both groups of 2025 Shorts. `}Only comments visible at capture count here. Returning viewers are unknown.</p>
    </section>
    <footer>${next('Plan the next test', 4)}</footer>
  </div>`
}

/* ---------------------------------------------------------------- 5 test */

/** What he can change, each with the number behind it. The release dates say when, never why. */
function improvements(r) {
  const g = r.genreTrends
  const { before, after, date: rollout } = g.events.find(e => e.date === g.primaryDate)
  const rows = [
    [num(r.channel.daysSinceLastUpload), 'days without an upload', 'Start posting again', `The last upload was on ${date(r.channel.mostRecentPublicationUtc)}. Two Shorts a week are enough for the test below.`],
    [`${num(Math.round(before.belowPct))}% → ${num(Math.round(after.belowPct))}%`, 'of Shorts under 1,000 views', 'Do not change plans because of AI', `YouTube started adding AI video to Shorts on ${date(rollout)}. In the 28 days before, ${before.below} of ${before.uploads} Shorts stayed under 1,000 views. In the 28 days after, ${after.below} of ${after.uploads}. We cannot tell what caused the change.`],
    [`+${num(r.compare.changePct.meanViewsWithoutTop)}%`, 'views per Short, without the hits', 'Do not judge a month by one hit', `One clip made ${num(g.forum.before.top.sharePct)}% of the views in the first of his last two active periods. Without the best clip of each, views per Short went up. That is normal: the middle result of ${g.peerPanel.eligible} other Fortnite channels was +${num(g.peerPanel.trimmedMeanChangePct)}%.`],
    ['7', 'days after each upload', 'Check YouTube Studio', 'For similar clips, write down the engaged views, the times shown in the feed and how many people chose to watch. Only he can see these.'],
  ]
  return `<section class="improve" data-glass="side">
    <h1 tabindex="-1">What he can improve</h1>
    <ol>${rows.map(([figure, unit, title, why]) => `<li><p class="figure"><b>${figure}</b><span>${unit}</span></p><div><h2>${title}</h2><p>${why}</p></div></li>`).join('')}</ol>
    <p>Below are two more ideas to test: asking viewers a question, and more keyboard ASMR.</p>
    <a class="text" href="/reports/notOcto-trends.pdf" target="_blank" rel="noopener">Open the report on AI and Fortnite Shorts</a>
  </section>`
}

export function test({ result: r }, who) {
  const { asmr, other, asmrMedianAfterRemovingBest: rest } = r.highlights.regularVideoComparison
  return `<div class="panels brief test">
    ${improvements(r)}
    <article class="paper" data-glass="main" data-tone="paper">
      <header><b>FAITH ENGINE</b><span>Real public data, ${date(r.asOf)}</span></header>
      <h1 tabindex="-1">Ask one clear question</h1>
      <p>${esc(who.name)}, ${esc(who.role)}. An idea to test, not a forecast.</p>
      <section class="do"><h2>Do this next</h2><p>Post two similar Shorts a week for eight weeks. One asks “${esc(r.test.example)}” The other asks nothing.</p></section>
      <h2>Eight weeks, sixteen Shorts</h2>
      <ol class="weeks">${Array.from({ length: 8 }, (_, i) => `<li><span>${i + 1}</span>${(i % 2 ? ['plain', 'ask'] : ['ask', 'plain']).map(k => `<i class="${k}">${k === 'ask' ? '?' : ''}</i>`).join('')}</li>`).join('')}</ol>
      <p class="tones"><span><i class="ask"></i>With the question</span><span><i class="plain"></i>Without. The order swaps every week.</span></p>
      <div class="cols">
        <section><h2>After seven days, compare</h2><ul><li>How many different accounts commented</li><li>Views on each Short</li><li>How many weeks the question won</li></ul></section>
        <section><h2>Keep in mind</h2><ul><li>Same topic, length and posting time.</li><li>Check that one loyal fan does not decide it.</li><li>The clip with comments from 17 accounts was called “Use this sound”. One clip proves nothing yet.</li></ul></section>
      </div>
      <section class="second"><h2>Second idea: more keyboard ASMR</h2>
        <ul class="lines wide-name">${[['ASMR videos', asmr], ['Other videos', other]].map(([name, x]) => `<li${tip(`${name}: ${x.uploads} videos, typically ${num(x.medianViews)} views`)}><span>${name}</span><i style="width:${(x.medianViews / asmr.medianViews) * 100}%"></i><b>${num(x.medianViews)}</b></li>`).join('')}</ul>
        <p>Typical views of ${asmr.uploads} and ${other.uploads} long videos. Without the best one, ASMR still gets ${num(rest)}.</p></section>
      <footer>Read from public pages of <a href="${esc(r.channel.url)}" target="_blank" rel="noopener noreferrer">${esc(r.channel.handle)}</a> on ${date(r.asOf)}. Views are lifetime totals. No Studio data, no commenter names.</footer>
    </article>
    <footer><a class="plain-button" href="/reports/notOcto.pdf" target="_blank" rel="noopener">Open the full report</a>${button('Print or save PDF' + arrow, 'print')}</footer>
  </div>`
}

/* ---------------------------------------------------------------- sources */

export const source = r => `${button('Close', 'close', { kind: 'plain-button' })}<h2 id="info-title">Where this comes from</h2>
  <p>The public pages of <a href="${esc(r.channel.url)}" target="_blank" rel="noopener noreferrer">${esc(r.channel.handle)}</a>, read without signing in on ${date(r.asOf)}. The channel is shown with its owner’s permission.</p>
  <p>The views of the ${num(r.channel.publicUploads)} uploads add up to the total the channel shows. Several comments by one account on the same upload count once. Names and messages were not kept.</p>
  <h3>Why there is no trend</h3>
  <p>We need five posts in each of two recent months, and exact times for the comments. The months ${r.index.windows.map(w => `${day(w.from)} to ${day(w.through)}`).join(' and ')} 2026 had no uploads.</p>
  <p><a href="/reports/notOcto.pdf" target="_blank" rel="noopener">Open the full report (PDF)</a></p>`
