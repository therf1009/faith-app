import { share } from './kit.js'

/** Markup only. Every figure comes from the last successful analysis. */

export const STEPS = [
  { id: 'performance', label: 'Overview' },
  { id: 'review', label: 'Spam' },
  { id: 'market', label: 'Others' },
  { id: 'opportunities', label: 'Ideas' },
  { id: 'brief', label: 'Plan' },
]

const swaps = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const esc = text => String(text ?? '').replace(/[&<>"']/g, c => swaps[c])
export const num = n => (n == null ? '—' : n.toLocaleString('en-GB', { maximumFractionDigits: 1 }))
const pct = n => (n == null ? 'No data' : `${n > 0 ? '+' : n < 0 ? '−' : ''}${num(Math.abs(Math.round(n)))}%`)
export const day = d => new Date(d + 'T00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const period = s => `${day(s.start)} to ${day(s.end)}`
const many = (n, one, more = one + 's') => `${num(n)} ${n === 1 ? one : more}`
const tip = text => ` data-tip="${esc(text)}"`
/** How much the comments on each post changed since the month before. */
export const change = r => (r.score == null ? 'Too early' : pct(r.filteredGrowth))

export const arrow = '<svg class="arrow" width="26" height="18" viewBox="0 0 26 18" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M1 9h22M15 1.5 23 9l-8 7.5"/></svg>'
export const button = (label, action, { key = action, kind = 'main', off = false, more = '' } = {}) =>
  `<button type="button" class="${kind}" data-do="${action}" data-key="${key}"${off ? ' disabled' : ''}${more}>${label}</button>`
const burst = '<svg class="burst" viewBox="0 0 48 48" stroke="currentColor" stroke-width="7" aria-hidden="true"><path d="M24 0v48M0 24h48M7 7l34 34M41 7 7 41"/></svg>'

/* ---------------------------------------------------------------- frame */

const out = s => ['map', 'home', 'list', 'forum'].includes(s.stage)
const magnifier = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15.5 15.5 6 6"/></svg>'
/** Says whether what is on screen is invented or real. The map and the list show both. */
function origin(s, who) {
  if (out(s)) {
    if (s.stage === 'map' && s.look.level) return s.people.find(p => p.id === s.look.id)?.real ? ['true', 'Real', ' data'] : ['', 'Fictional', ' data']
    return s.stage === 'forum' || s.stage === 'home' ? ['', 'Fictional', ' data'] : ['', 'Fictional', ', 1 real channel']
  }
  return who?.real ? ['true', 'Real', ' data'] : ['', 'Fictional', ' data']
}
export const bar = (s, who, [tone, kind, rest] = origin(s, who)) => `
  <a class="sticker" href="#" aria-label="FAITH Engine, home">FAITH ENGINE<sup>®</sup></a>
  <p class="sample ${tone}"><i></i><span>${kind}<span class="roomy">${rest}</span></span>${who && out(s) === false ? `<span class="who">${esc(who.name)}</span>` : ''}</p>
  ${out(s)
    ? button('<i class="short" aria-hidden="true">?</i><span class="roomy">How it works</span>', 'help', { kind: 'plain-button', more: ' aria-label="How it works"' })
    : button('Leave', 'leave', { kind: 'plain-button', more: ' aria-label="Leave this creator"' })}`

export function pill(s, who, steps = STEPS) {
  if (s.error) return `<div class="pill alert" data-glass="pill" data-fixed data-round="30" role="alert"><span>${esc(s.error)}</span>${button('Retry', 'retry', { kind: 'chip' })}</div>`
  if (s.stage === 'map' || s.stage === 'list' || s.stage === 'forum') {
    const side = (id, label) => `<li>${button(label, id, { kind: 'step', more: s.stage === id ? ' aria-current="page"' : '' })}</li>`
    // Posts slide under the menu, so on the feed its glass is made by lens.js instead of the scene.
    const glass = s.stage === 'forum' ? 'class="pill lens"' : 'class="pill" data-glass="pill" data-fixed data-round="30"'
    return `<nav ${glass} aria-label="Main"><ol>${side('forum', 'Feed')}${side('map', 'People')}${s.stage === 'forum' ? '' : side('list', 'List')}</ol>${button(magnifier, 'seek', { kind: 'round find', more: ' aria-label="Search" aria-keyshortcuts="/"' })}</nav>`
  }
  if (s.stage !== 'inside') return ''
  const locked = !who.real && (s.pick === null || !s.reviewed)
  return `<nav class="pill" data-glass="pill" data-fixed data-round="30" aria-label="Review steps">
    ${s.pending ? '<span class="busy" role="status"><i></i><i></i><i></i> Counting again</span>' : s.news ? `<span class="news">${esc(s.news)}</span>` : ''}
    <ol${s.pending || s.news ? ' class="folded"' : ''}>${steps.map((step, i) => `<li>${button(`<span>${i + 1}</span> <b>${step.label}</b>`, 'step:' + i, {
      kind: 'step', off: i === 4 && locked, more: `${s.step === i ? ' aria-current="step"' : ''} aria-label="${i + 1} ${step.label}"`,
    })}</li>`).join('')}</ol></nav>`
}

/** The creator's photo, or their initials until there is one. */
export const face = (s, p) => s.photos[p.id]
  ? `<img class="face" src="${esc(s.photos[p.id])}" alt="">`
  : `<i class="face" aria-hidden="true">${esc(p.name.split(' ').map(w => w[0]).join('').slice(0, 2))}</i>`

/* ---------------------------------------------------------------- home */

export const home = s => `
  <section class="home">
    <h1 class="pitch" tabindex="-1"><span>The feed is full.</span> <span>Who’s really here?</span></h1>
    <p class="intro">A creator gets thousands of comments. Some are from people, some are spam. FAITH sits down with the creator and works out which is which.</p>
    <div class="go">${button('Meet the creators' + arrow, 'map')}${button('Open the feed', 'forum', { kind: 'plain-button' })}${button('Browse the list', 'list', { kind: 'plain-button' })}</div>
  </section>`

/* ---------------------------------------------------------------- map */

const members = (s, region) => s.people.filter(p => p.region === region.id)

/** Three depths, as on a paper map: the sea with its regions, one region, one island. */
export function map(s) {
  const { level, region: at, id } = s.look
  const region = s.regions.find(r => r.id === at)
  const who = s.people.find(p => p.id === id)
  const home = r => (r.home ? `map/${r.id}/${r.home}` : 'map/' + r.id)
  const back = (label, where) => button(label, 'visit:' + where, { kind: 'crumb' })
  return `
  <div class="field" data-field></div>
  <div class="trail">
    ${level ? `<p>${back('All regions', 'map')}${level === 2 && !region.home ? back(esc(region.name), 'map/' + region.id) : ''}</p>` : ''}
    <h1 class="pitch${who?.real ? ' as-is' : ''}" tabindex="-1"><span>${level === 0 ? 'Pick a region' : level === 1 ? esc(region.name) : esc(who.name)}</span></h1>
  </div>
  ${level === 0 ? `<ul aria-label="Regions">${s.regions.map((r, i) => `
    <li><button type="button" class="zone${r.home ? ' real' : ''}" data-zone="${r.id}" data-glass="zone-${r.id}" data-tone="smoke" data-round="26" data-late="${s.seen ? i * 50 : 1500 + i * 200}" data-do="visit:${home(r)}" data-key="zone-${r.id}">
      <b>${esc(r.name)}</b><span>${esc(r.note)}</span><em>${r.home ? 'Real channel' : many(members(s, r).length, 'creator')}</em></button></li>`).join('')}</ul>` : ''}
  ${level === 1 ? `<ul aria-label="Creators in ${esc(region.name)}">${members(s, region).map((p, i) => `
    <li><button type="button" class="tag" data-tag="${esc(p.id)}" data-glass="tag-${esc(p.id)}" data-tone="smoke" data-round="24" data-late="${160 + i * 60}" data-do="visit:map/${region.id}/${esc(p.id)}" data-key="tag-${esc(p.id)}">
      ${face(s, p)}<b>${esc(p.name)}</b><span>${esc(p.role)}</span></button></li>`).join('')}</ul>` : ''}
  ${level === 2 ? `<section class="card" data-card="${esc(who.id)}" data-glass="card" data-round="28" data-late="180">
      ${face(s, who)}<p class="role">${esc(who.role)}</p>
      ${button('Open' + arrow, 'visit:' + esc(who.id), { more: ` aria-label="Open ${esc(who.name)}"` })}
    </section>` : ''}
  <div class="zoom" data-solid data-glass="zoom" data-fixed data-round="25" data-tone="smoke" role="group" aria-label="Zoom, depth ${level + 1} of 3">
    ${button('−', 'zoom:out', { kind: 'round', off: level === 0, more: ' aria-label="Zoom out"' })}
    <span aria-hidden="true">${[0, 1, 2].map(i => `<i${i === level ? ' class="on"' : ''}></i>`).join('')}</span>
    ${button('+', 'zoom:in', { kind: 'round', off: level === 2, more: ' aria-label="Zoom in"' })}
  </div>`
}

/* ---------------------------------------------------------------- list */

export const list = s => `
  <section class="list" data-glass="list" data-fixed data-round="30">
    <header>
      <h1 tabindex="-1">Creators</h1>
      <label class="sr" for="query">Search by name, role or goal</label>
      <input id="query" data-key="query" type="search" autocomplete="off" placeholder="Name, role or goal" value="${esc(s.query)}">
      <div class="chips" role="group" aria-label="Region">
        ${[{ id: '', name: 'All' }, ...s.regions].map(r => button(`${esc(r.name)} <small>${r.id ? members(s, r).length : s.people.length}</small>`, 'only:' + r.id, { kind: 'filter', more: ` aria-pressed="${s.only === r.id}"` })).join('')}
      </div>
    </header>
    <ul id="found" class="rows"></ul>
  </section>`

export const found = (s, people) => people.length
  ? people.map(p => `<li><button type="button" data-do="visit:${esc(p.id)}" data-key="row-${esc(p.id)}">
      ${face(s, p)}<span class="name"><b>${esc(p.name)}</b><span>${esc(p.role)}</span></span><span class="asks">${esc(p.goal)}</span>${arrow}</button></li>`).join('')
  : '<li class="nobody">Nobody matches that. Try a craft, such as baker.</li>'

/* ---------------------------------------------------------------- door */

export const door = (s, who, post = s.feed?.posts.find(p => p.by === who.id)) => `
  <section class="door" data-glass="main">
    <div class="id">${face(s, who)}<div>
      <p class="role">${esc(who.role)}</p>
      <div class="photo"><label><input id="photo" data-key="photo" type="file" accept="image/jpeg,image/png,image/webp"><span>${s.photos[who.id] ? 'Change photo' : 'Add a photo'}</span></label>${s.photos[who.id] ? button('Remove', 'unphoto', { kind: 'text' }) : ''}</div>
    </div></div>
    <h1 tabindex="-1" style="--long:${Math.max(...who.name.split(/[ -]/).map(w => w.length))}">${esc(who.name)}</h1>
    <p class="series"><b>${esc(who.series)}</b> ${esc(who.platform)}, ${esc(who.city)}. ${num(who.followers)} followers.</p>
    <p class="about">${esc(who.background)}</p>
    <div class="reads">
      <div><h2>We read</h2><ul><li>${who.posts} posts from two months</li><li>Comments from each post’s first seven days</li><li>Views, shares, new followers and watch time</li><li>Other people’s posts on similar subjects</li></ul></div>
      <div><h2>We never read</h2><ul><li>The work itself, or what made it</li><li>Private messages</li><li>Who the commenters are</li></ul></div>
    </div>
    ${s.result
      ? button('Go back in' + arrow, 'step:0')
      : button((s.pending ? 'Opening' : 'Step onto the island') + arrow, 'start', { off: s.pending })}
    ${post ? button('Read their post in the feed', 'visit:forum/' + esc(post.id), { kind: 'text' }) : ''}
  </section>`

/* ---------------------------------------------------------------- steps */

export const next = (label, i, off = false) => button(label + arrow, 'step:' + i, { key: 'next', off })

/** 963,810 reads as 964K, the way the apps themselves show it. The exact number is in the tip. */
const brief3 = n => (n == null ? 'No data' : n < 10000 ? num(n) : n < 1e6 ? num(Math.round(n / 1000)) + 'K' : (n / 1e6).toFixed(1) + 'M')
const rise = (a, b) => (a && b != null ? Math.round((100 * (b - a)) / a) : null)
const trend = n => (n == null ? '' : `<em class="${n > 0 ? 'up' : n < 0 ? 'down' : ''}">${n > 0 ? '▲' : n < 0 ? '▼' : ''} ${n ? Math.abs(n) + '%' : 'Same'}</em>`)

/** Why there is no comparison, with the creator's own numbers. */
const early = ({ prior: a, current: b }) => (Math.min(a.posts, b.posts) < 5
  ? `There were only ${many(Math.min(a.posts, b.posts), 'post')} in ${a.posts < b.posts ? 'the month before' : 'this month'}. We compare two months once both have five.`
  : `The month before had only ${many(a.filtered, 'comment')}. We need 20 to compare fairly.`)

/** One headline, the numbers everyone knows, and the comments under each post. */
export function performance({ result: r }) {
  const { prior: a, current: b } = r
  const now = Object.fromEntries(r.activity.map(m => [m.key, m]))
  const top = Math.max(...a.perPost.concat(b.perPost).map(p => p.observed), 1)
  const change = r.score == null ? null : Math.round(r.filteredGrowth)
  const tile = (name, m, unit = '', compare = true) => `<li${tip(`${name}\nThis month: ${m.current == null ? 'no data' : num(m.current) + unit}\nMonth before: ${m.prior == null ? 'no data' : num(m.prior) + unit}`)}>
    <span>${name}</span><b>${brief3(m.current)}${m.current == null ? '' : unit}</b>${compare ? trend(rise(m.prior, m.current)) : ''}${m.flag ? '<small>Unusual jump</small>' : ''}</li>`
  const chart = (s, name, cls) => `
    <figure class="${cls}"><figcaption><b>${name}</b> <span>${period(s)}</span><span class="avg">Average <b>${num(Math.round(s.rate))}</b></span></figcaption>
      <div class="bars" style="--n:${s.perPost.length};--avg:${(s.rate / top) * 100}%" role="img" aria-label="${name}: ${many(s.filtered, 'comment')} on ${many(s.posts, 'post')}, ${num(Math.round(s.rate))} on average">
        ${s.perPost.map((p, i) => `<div style="--i:${i}"${tip(`Post from ${day(p.date)}\n${many(p.filtered, 'comment')}${p.observed > p.filtered ? `\n${num(p.observed - p.filtered)} more left out as spam` : ''}`)}><i class="out" style="height:${((p.observed - p.filtered) / top) * 100}%"></i><i class="in" style="height:${(p.filtered / top) * 100}%"><b>${p.filtered}</b></i></div>`).join('')}
        <hr>
      </div><div class="dates" style="--n:${s.perPost.length}" aria-hidden="true">${s.perPost.map(p => `<span>${day(p.date).split(' ')[0]}</span>`).join('')}</div></figure>`
  return `<div class="panels performance">
    <section class="score" data-glass="main" data-tone="acid">
      ${change == null
        ? `<h1 tabindex="-1" class="small">Too early to compare</h1><p>${early(r)}</p>`
        : `<h1 tabindex="-1" class="sr">${pct(change)} comments per post</h1>
           <p class="number share" aria-hidden="true">${pct(change)}</p>
           <p class="lead">${change > 0 ? 'More comments on each post' : change < 0 ? 'Fewer comments on each post' : 'As many comments on each post'}</p>
           <p>About ${num(Math.round(b.rate))} per post this month. It was ${num(Math.round(a.rate))} the month before.</p>`}
    </section>
    <section class="known" data-glass="side" data-late="90">
      <h2>This month <span>vs the month before</span></h2>
      <ul>${tile('Views', now.views)}${tile('Total comments', { prior: a.filtered, current: b.filtered }, '', change != null)}${tile('Shares', now.shares)}${tile('New followers', now.follows)}${tile('Watch time', now.seconds, ' s')}${tile('Posts', { prior: a.posts, current: b.posts })}</ul>
      </section>
    <section class="posts" data-glass="wide" data-late="170">
      <div class="row"><h2>Comments on each post</h2><p class="key"><i class="in"></i>Comments <i class="out"></i>Spam${share(b) > 1 ? `<span class="per">1 figure on the island is ${share(b)} comments</span>` : ''}</p></div>
      <div class="charts" style="grid-template-columns:${a.posts}fr ${b.posts}fr">${chart(a, 'Month before', 'before')}${chart(b, 'This month', '')}</div>
      ${r.fragile ? `<p class="warn">${change ? 'One post decides this result. Without it, the trend would turn around.' : 'The two months are very close. One post could tip it either way.'}</p>` : ''}
      ${r.loyalty.returnRate == null ? '' : `<p class="came">${r.loyalty.returning ? `<b>${many(r.loyalty.returning, 'person', 'people')}</b> came back to comment again, out of ${num(r.loyalty.previous)} the month before.` : `None of the ${num(r.loyalty.previous)} people who commented the month before came back.`}</p>`}
    </section>
    <footer>${button('How we count', 'formula', { kind: 'plain-button' })}${next(b.removed ? `See the ${many(b.removed, 'spam comment')}` : 'Check for spam', 1)}</footer>
  </div>`
}

const GROUPS = {
  automation: ['Bots', 'The platform marks these accounts as automatic. They never count.'],
  promotion: ['Copied adverts', 'The same advert from many accounts, within ten minutes.'],
  prompt: ['Copied by fans?', 'The same words from many accounts. It could be a fan challenge, so you decide.'],
}
const NAMES = { views: 'Views', seconds: 'Watch time', follows: 'New followers', shares: 'Shares', clicks: 'Link clicks', actions: 'Sign-ups' }
/** The engine's reasons and cautions, in everyday words. */
const WHY = {
  views: 'Views doubled, but people watched for a much shorter time. Check for paid or outside traffic.',
  follows: 'At least three times as many new followers. Check for giveaways or a mention somewhere.',
  shares: 'At least three times as many shares. Check who reposted it.',
  clicks: 'At least three times as many clicks, but few sign-ups. Check where the link leads.',
}
const CARE = {
  'A request does not guarantee a sale.': 'Asking for it is not the same as buying it.',
  'One post changes the direction of growth. Collect another period first.': 'One post decides the result, so wait another month to be sure.',
  'Check the flagged traffic before treating reach as demand.': 'Check the unusual jump first. More views do not always mean more interest.',
  'Audience and market trends differ. Check direct interest before committing.': 'Your comments and the topic are moving in opposite directions. Ask your audience first.',
  'Gather a comparable baseline before projecting growth.': 'It is too early to see a trend. Wait another month.',
}
const care = text => esc(CARE[text] ?? text)

export function review({ result: r, pending }) {
  const { prior: a, current: b, rules, activity } = r
  const touched = rules.promotion !== 'exclude' || rules.prompt !== 'keep'
  return `<div class="panels review">
    <section class="title" data-glass="main">
      <h1 tabindex="-1">Which comments are spam?</h1>
      <div class="live"><p><b>${num(b.filtered)}</b> comments count</p><p><b>${change(r)}</b> ${r.score == null ? 'to compare' : 'per post'}</p>
      ${button('Undo changes', 'defaults', { kind: 'chip', off: !touched || pending })}</div>
    </section>
    ${b.groups.map((g, i) => {
      const [name, why] = GROUPS[g.id]
      const before = a.groups[i]
      return `<article class="group ${rules[g.id] === 'exclude' ? 'is-out' : 'is-in'}" data-glass="group-${i}" data-late="${80 + i * 80}" aria-labelledby="g-${g.id}">
        <p class="count">${num(g.count)}</p>
        <div><h2 id="g-${g.id}">${name}</h2>
          ${g.example ? `<blockquote>${esc(g.example)}</blockquote>` : ''}
          <p>${g.count ? `From ${many(g.accounts, 'account')} on ${many(g.posts, 'post')}.` : 'None this month.'} ${before.count ? num(before.count) : 'None'} the month before.</p>
          <p class="quiet">${why}</p></div>
        ${g.id === 'automation'
          ? '<p class="locked">Never counted</p>'
          : `<div class="switch" role="group" aria-label="${name}">${[['keep', 'Count'], ['exclude', 'Leave out']].map(([v, label]) =>
              button(label, `rule:${g.id}:${v}`, { kind: '', off: pending, more: ` aria-pressed="${rules[g.id] === v}"` })).join('')}</div>`}
      </article>`
    }).join('')}
    <section class="signals" data-glass="wide" data-late="330">
      <h2>${activity.some(m => m.flag) ? 'Something jumped' : 'No unusual jumps'}</h2>
      <ul>${activity.map(m => `<li class="${m.flag ? 'flag' : ''}"><span>${NAMES[m.key] ?? esc(m.name)}</span><b>${num(m.current)}${m.key === 'seconds' && m.current != null ? 's' : ''}</b><small>was ${num(m.prior)}${m.flag ? ', unusual' : ''}</small></li>`).join('')}</ul>
      ${activity.some(m => m.flag) ? `<details><summary>Why these look unusual</summary>${activity.filter(m => m.flag).map(m => `<p><b>${NAMES[m.key] ?? esc(m.name)}.</b> ${WHY[m.key] ?? esc(m.reason)}</p>`).join('')}</details>` : ''}
      <p class="quiet">A jump here never changes which comments count.</p>
    </section>
    <footer>${next('Compare with others', 2)}</footer>
  </div>`
}

export function market({ result: r, pending }, who) {
  const [a, b] = [r.prior.market, r.current.market]
  const kinds = [['documented', b.documented, 'Shows how it was made'], ['assisted', b.assisted, 'Made with some AI'], ['unknown', b.unknown, 'Does not say'], ['generated', b.generated, 'Made entirely by AI']]
  return `<div class="panels market">
    <section class="title" data-glass="main">
      <h1 tabindex="-1">What are others posting?</h1>
      <p>${num(b.posts)} posts this month from ${many(b.publishers, 'other creator')} on the same subject. Reposts count once, which leaves ${num(b.works)}.</p>
    </section>
    <section class="score" data-glass="side" data-late="80">
      <p class="number mid">${pct(r.marketGrowth)}</p>
      <p class="lead">${r.marketGrowth > 0 ? 'More posts' : r.marketGrowth < 0 ? 'Fewer posts' : 'As many posts'} on this subject</p>
      <p>${num(b.selected)} this month, ${num(a.selected)} the month before.</p>
      <p>${r.excludeGenerated ? `With AI posts included it is ${pct(r.unfilteredGrowth)}.` : 'Posts made entirely by AI are included.'}</p>
    </section>
    <section class="sort" data-glass="group-0" data-late="140">
      <label class="check"><input type="checkbox" id="generated" data-key="generated"${r.excludeGenerated ? ' checked' : ''}${pending ? ' disabled' : ''}><span>Leave out posts made entirely by AI</span></label>
      <div class="stack" aria-hidden="true">${kinds.map(([k, n]) => `<i class="${k}${k === 'generated' && r.excludeGenerated ? ' off' : ''}" style="flex-grow:${n}"></i>`).join('')}</div>
      <ul class="legend">${kinds.map(([k, n, label]) => `<li><i class="${k}"></i>${label} <b>${num(n)}</b></li>`).join('')}</ul>
      <p class="quiet">Posts with some AI, or that do not say, always stay in.</p>
    </section>
    <section class="stays" data-glass="group-1" data-late="200"><p>${esc(who.name)}, comments per post</p><p class="number ${r.score == null ? 'none' : 'mid'}">${change(r)}</p><p class="quiet">What others post does not change this.</p></section>
    <section class="requests" data-glass="wide" data-late="260">
      <h2>${many(b.requests, 'person', 'people')} asked other creators for something</h2>
      <p>${b.allRequests > b.requests ? `${num(b.allRequests - b.requests)} more asked under posts made entirely by AI.` : 'This includes every post on the subject.'}</p>
      ${b.reply ? `<details><summary>Open one example</summary><p><b>The post says</b> ${esc(b.disclosure)}</p><p><b>A comment asks</b> ${esc(b.reply)}</p></details>` : ''}
    </section>
    <footer>${next('See what to try', 3)}</footer>
  </div>`
}

export function opportunities({ result: r, pick, reviewed, pending }, who) {
  return `<div class="panels opportunities">
    <section class="title" data-glass="main"><h1 tabindex="-1">What to do next?</h1><p>${esc(who.goal)} ${care(r.advice.caution)}</p><p class="quiet">Each idea is a door on the island.</p></section>
    ${r.options.map((o, i) => `<article class="option${pick === i ? ' picked' : ''}${o.blocked ? ' blocked' : ''}" data-glass="group-${i}" data-late="${80 + i * 80}"${pick === i ? ' data-tone="acid"' : ''} aria-labelledby="o-${i}">
      <p class="kind">${o.blocked ? 'Not possible' : r.suggested === i ? 'Best match' : 'Also possible'}</p>
      <h2 id="o-${i}">${esc(o.title)}</h2><p>${esc(o.partner)}</p>
      ${o.blocked
        ? `<p>${esc(o.blocked)}</p>`
        : `<p><b>${many(o.own.accounts, 'person', 'people')}</b> asked for it in your comments, on ${many(o.own.posts, 'post')}. ${num(o.external)} asked other creators.</p>
           ${o.own.example ? `<blockquote>${esc(o.own.example)}</blockquote>` : ''}
           <p class="quiet"><b>But</b> ${esc(o.caution.charAt(0).toLowerCase() + o.caution.slice(1))}</p>`}
      ${button(o.blocked ? 'Cannot be chosen' : pick === i ? 'Chosen' : 'Choose this', 'pick:' + i, { kind: 'chip', off: Boolean(o.blocked) || pending, more: ` aria-pressed="${pick === i}"` })}
    </article>`).join('')}
    <section class="sign" data-glass="wide" data-late="330">
      <label class="check"><input type="checkbox" id="signed" data-key="signed"${reviewed ? ' checked' : ''}${pick === null || pending ? ' disabled' : ''}><span>We checked the spam, the comments and this choice together.</span></label>
      ${next('Make the plan', 4, !reviewed || pick === null)}
    </section>
  </div>`
}

export function brief({ result: r, pick, pending }, who) {
  const o = r.options[pick]
  const { prior: a, current: b } = r
  return `<div class="panels brief">
    <article class="paper" data-glass="main" data-tone="paper">
      <header><b>FAITH ENGINE</b><span>Fictional sample data</span></header>
      <h1 tabindex="-1">${esc(o.title)}</h1>
      <p>${esc(who.name)}, ${esc(who.role.toLowerCase())}. ${esc(o.partner)}.</p>
      <section class="do"><h2>Do this next</h2><p>${esc(o.action)}</p></section>
      <div class="cols">
        <section><h2>What we saw</h2><ul>
          <li>${many(o.own.accounts, 'person', 'people')} asked for it in the comments, on ${many(o.own.posts, 'post')}.</li>
          <li>About ${num(Math.round(b.rate))} comments on each post${r.score == null ? '. It is too early to compare months.' : `, and ${num(Math.round(a.rate))} the month before (${pct(r.filteredGrowth)}).`}</li>
          ${r.loyalty.returnRate == null ? '' : `<li>${num(r.loyalty.returning)} of ${num(r.loyalty.previous)} people who commented the month before came back.</li>`}
          <li>${many(o.external, 'person', 'people')} asked other creators for it${r.excludeGenerated ? ', not counting posts made entirely by AI' : ''}.</li></ul></section>
        <section><h2>Keep in mind</h2><ul><li>${esc(o.caution)}</li><li>${care(r.advice.caution)}</li><li>One person can have several accounts.</li></ul></section>
      </div>
      <footer>${esc(who.format)}. ${period(a)} and ${period(b)} 2026, comments from each post’s first seven days. This month ${num(b.filtered)} comments counted and ${num(b.removed)} did not. Copied adverts ${r.rules.promotion === 'keep' ? 'counted' : 'left out'}, comments copied by fans ${r.rules.prompt === 'keep' ? 'counted' : 'left out'}.</footer>
    </article>
    <footer>${button('Change the choice', 'step:3', { kind: 'plain-button' })}${button((pending ? 'Checking' : 'Print or save PDF') + arrow, 'print', { off: pending })}</footer>
  </div>`
}

/* ---------------------------------------------------------------- dialogs */

const close = button('Close', 'close', { kind: 'plain-button' })
export const help = () => `${close}<h2 id="info-title">How it works</h2>
  <p>Twenty creators here are invented. Pick one, sit with them, and check together which comments come from real people.</p>
  <p>The island in the middle is real: the YouTube channel notOcto, shown with permission and read only from public pages. It is never mixed with the invented ones.</p>
  <p>FAITH compares creators only with their own past. Several comments by one person on the same post count once, and criticism counts too. The rules can be wrong, so you can overrule them.</p>
  <p>Nothing is sent to anyone. Leaving an island clears what you decided there. A photo you add stays in this browser. Use your own, or one you may use.</p>
  <h3>Pictures</h3>
  <p>The islands are cut from works in the Cleveland Museum of Art, all released as CC0. The full list is in the README.</p>`

export function formula(r) {
  const row = (s, name) => `<tr><th scope="row">${name}<small>${period(s)}</small></th><td>${s.posts}</td><td>${num(s.observed)}</td><td>${num(s.removed)}</td><td>${num(s.filtered)}</td><td>${num(s.rate)}</td></tr>`
  return `${close}<h2 id="info-title">How we count</h2>
    ${r.score == null ? `<p>${early(r)}</p>` : `<p class="sum">${num(r.prior.rate)} → ${num(r.current.rate)} comments per post = <b>${pct(r.filteredGrowth)}</b></p>`}
    <p>A comment counts if it came in a post’s first seven days and is not spam. Several comments by one person on the same post count once.</p>
    <div class="scroll" tabindex="0" role="region" aria-label="Counts for both periods"><table><thead><tr><th scope="col">2026</th><th scope="col">Posts</th><th scope="col">All comments</th><th scope="col">Spam</th><th scope="col">Counted</th><th scope="col">Per post</th></tr></thead><tbody>${row(r.prior, 'Month before')}${row(r.current, 'This month')}</tbody></table></div>
    <p>A month here is 28 days. We compare two months when both have at least five posts and the first has at least 20 comments.${r.score == null ? '' : ` The FAITH index is the same result written another way: the month before is 100, so this month is ${num(r.score)}.`}</p>
    <p>Likes are not in this data, so they are not shown.</p>
    <h3>Every step, for the curious</h3>
    ${r.debug.map(d => `<details><summary>${esc(d.name)}</summary><ol>${d.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></details>`).join('')}`
}
