import { share } from './kit.js'

/** Markup only. Every figure comes from the last successful analysis. */

export const STEPS = [
  { id: 'performance', label: 'Performance' },
  { id: 'review', label: 'Review' },
  { id: 'market', label: 'Market' },
  { id: 'opportunities', label: 'Options' },
  { id: 'brief', label: 'Brief' },
]

const swaps = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const esc = text => String(text ?? '').replace(/[&<>"']/g, c => swaps[c])
export const num = n => (n == null ? '—' : n.toLocaleString('en-GB', { maximumFractionDigits: 1 }))
const pct = n => (n == null ? 'No data' : `${n > 0 ? '+' : n < 0 ? '−' : ''}${num(Math.abs(Math.round(n)))}%`)
export const day = d => new Date(d + 'T00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const period = s => `${day(s.start)} to ${day(s.end)}`
const many = (n, one, more = one + 's') => `${num(n)} ${n === 1 ? one : more}`
export const index = r => (r.score == null ? 'pending' : num(r.score))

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
    <p class="intro">A creator gets thousands of replies. Some are people, some are noise. FAITH sits down with the creator and works out which is which.</p>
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
      <div><h2>We read</h2><ul><li>${who.posts} posts over two 28-day periods</li><li>Replies in each post’s first seven days</li><li>Totals for views, follows, shares and clicks</li><li>Other people’s posts on similar subjects</li></ul></div>
      <div><h2>We never read</h2><ul><li>The work itself, or what made it</li><li>Private messages</li><li>Who the repliers are</li></ul></div>
    </div>
    ${s.result
      ? button('Go back in' + arrow, 'step:0')
      : button((s.pending ? 'Opening' : 'Step onto the island') + arrow, 'start', { off: s.pending })}
    ${post ? button('Read their post in the feed', 'visit:forum/' + esc(post.id), { kind: 'text' }) : ''}
  </section>`

/* ---------------------------------------------------------------- steps */

export const next = (label, i, off = false) => button(label + arrow, 'step:' + i, { key: 'next', off })

export function performance({ result: r }) {
  const { prior: a, current: b } = r
  const top = Math.max(...a.perPost.concat(b.perPost).map(p => p.observed), 1)
  const chart = (s, name) => `
    <figure><figcaption><b>${name}</b> ${period(s)}</figcaption>
      <div class="bars" style="--n:${s.perPost.length}" role="img" aria-label="${s.filtered} counted and ${s.removed} set aside across ${s.posts} posts">
        ${s.perPost.map((p, i) => `<div style="--i:${i}"><i class="out" style="height:${((p.observed - p.filtered) / top) * 100}%"></i><i class="in" style="height:${(p.filtered / top) * 100}%"><b>${p.filtered}</b></i></div>`).join('')}
      </div></figure>`
  const line = (name, x, y) => `<tr><th scope="row">${name}</th><td>${num(x)}</td><td>${num(y)}</td></tr>`
  const rise = b.rate >= a.rate ? 'up' : 'down'
  return `<div class="panels performance">
    <section class="score" data-glass="main" data-tone="acid">
      ${r.score == null
        ? `<h1 tabindex="-1" class="small">Too early for a score</h1><p>${esc(r.reason)}</p><p>The counts are still right. Nothing was filled in.</p>`
        : `<h1 tabindex="-1" class="sr">Filtered index ${num(r.score)}</h1>
           <p class="number${num(r.score).length > 3 ? ' long' : ''}" data-count="${r.score}" aria-hidden="true">${num(r.score)}</p>
           <p class="lead">${num(b.rate)} real answers per post, ${rise} from ${num(a.rate)}</p>
           <p>Filtered index. The earlier rate is 100.</p>`}
    </section>
    <section class="truth" data-glass="side" data-late="90">
      <h2>What survived the filter</h2>
      <dl><div><dt>Before</dt><dd class="${a.removed || b.removed ? 'raw' : ''}${pct(r.observedGrowth) === pct(r.filteredGrowth) ? ' even' : ''}">${r.score == null ? num(b.observedRate) : pct(r.observedGrowth)}</dd></div><div><dt>After</dt><dd>${r.score == null ? num(b.rate) : pct(r.filteredGrowth)}</dd></div></dl>
      <table><thead><tr><th scope="col">Per post</th><th scope="col">Earlier</th><th scope="col">Latest</th></tr></thead>
        <tbody>${line('Seen', a.observedRate, b.observedRate)}${line('Counted', a.rate, b.rate)}</tbody></table>
      ${r.loyalty.returnRate == null ? '' : `<p><b>${num(r.loyalty.returning)} of ${num(r.loyalty.previous)}</b> earlier accounts came back</p>`}
    </section>
    <section class="posts" data-glass="wide" data-late="170">
      <div class="row"><h2>Answers, post by post</h2><p class="key"><i class="in"></i>Counted <i class="out"></i>Set aside${share(b) > 1 ? ` <span>1 figure on the island is ${share(b)} replies</span>` : ''}</p></div>
      <div class="charts">${chart(a, 'Earlier')}${chart(b, 'Latest')}</div>
      ${r.fragile ? '<p class="warn">One post changes the direction of this result. Treat it with care.</p>' : ''}
    </section>
    <footer>${button('See the calculation', 'formula', { kind: 'plain-button' })}${next(`Meet the ${num(b.removed)} we set aside`, 1)}</footer>
  </div>`
}

const GROUPS = {
  automation: ['Marked as automated', 'The source itself marks these accounts. They always stay out.'],
  promotion: ['Same advert, many accounts', 'One long message, pasted under several posts within ten minutes.'],
  prompt: ['Same words, maybe fans', 'Could be a fan challenge. Shared wording alone proves nothing.'],
}
const seconds = s => (s < 120 ? `${s} seconds` : s < 7200 ? `${Math.round(s / 60)} minutes` : `${Math.round(s / 86400)} days`)

export function review({ result: r, pending }) {
  const { prior: a, current: b, rules, activity } = r
  const touched = rules.promotion !== 'exclude' || rules.prompt !== 'keep'
  return `<div class="panels review">
    <section class="title" data-glass="main">
      <h1 tabindex="-1">Crowd or noise?</h1>
      <div class="live"><p><b>${index(r)}</b> index</p><p><b>${num(a.filtered)}</b> earlier</p><p><b>${num(b.filtered)}</b> latest</p>
      ${button('Restore defaults', 'defaults', { kind: 'chip', off: !touched || pending })}</div>
    </section>
    ${b.groups.map((g, i) => {
      const [name, why] = GROUPS[g.id]
      const before = a.groups[i]
      return `<article class="group ${rules[g.id] === 'exclude' ? 'is-out' : 'is-in'}" data-glass="group-${i}" data-late="${80 + i * 80}" aria-labelledby="g-${g.id}">
        <p class="count">${num(g.count)}</p>
        <div><h2 id="g-${g.id}">${name}</h2>
          ${g.example ? `<blockquote>${esc(g.example)}</blockquote>` : ''}
          <p>${many(g.accounts, 'account')} under ${many(g.posts, 'post')}${g.count ? `, across ${seconds(g.seconds)}` : ''}. ${num(before.count)} in the earlier period.</p>
          <p class="quiet">${why}</p></div>
        ${g.id === 'automation'
          ? '<p class="locked">Always out</p>'
          : `<div class="switch" role="group" aria-label="${name}">${[['keep', 'Keep'], ['exclude', 'Set aside']].map(([v, label]) =>
              button(label, `rule:${g.id}:${v}`, { kind: '', off: pending, more: ` aria-pressed="${rules[g.id] === v}"` })).join('')}</div>`}
      </article>`
    }).join('')}
    <section class="signals" data-glass="wide" data-late="330">
      <h2>Other activity</h2>
      <ul>${activity.map(m => `<li class="${m.flag ? 'flag' : ''}"><span>${esc(m.name)}</span><b>${num(m.current)}${m.key === 'seconds' && m.current != null ? 's' : ''}</b><small>was ${num(m.prior)}${m.flag ? ', unusual' : ''}</small></li>`).join('')}</ul>
      ${activity.some(m => m.flag) ? `<details><summary>Why these look unusual</summary>${activity.filter(m => m.flag).map(m => `<p><b>${esc(m.name)}.</b> ${esc(m.reason)}</p>`).join('')}</details>` : ''}
      <p class="quiet">Totals only. A spike never removes views or changes the index.</p>
    </section>
    <footer>${next('Look outside', 2)}</footer>
  </div>`
}

export function market({ result: r, pending }, who) {
  const [a, b] = [r.prior.market, r.current.market]
  const kinds = [['documented', b.documented, 'Process documented'], ['assisted', b.assisted, 'AI-assisted'], ['unknown', b.unknown, 'Unknown origin'], ['generated', b.generated, 'Disclosed as generated']]
  return `<div class="panels market">
    <section class="title" data-glass="main">
      <h1 tabindex="-1">Outside ${esc(r.topic)}</h1>
      <p>Other people’s posts. ${many(b.publishers, 'publisher')}, ${num(b.posts)} posts, ${num(b.works)} distinct works.</p>
    </section>
    <section class="score" data-glass="side" data-late="80">
      <p class="number mid">${pct(r.marketGrowth)}</p>
      <p class="lead">${num(a.selected)} to ${num(b.selected)} distinct works</p>
      <p>${r.excludeGenerated ? `It is ${pct(r.unfilteredGrowth)} with generated works left in.` : 'Generated works are counted here.'}</p>
    </section>
    <section class="sort" data-glass="group-0" data-late="140">
      <label class="check"><input type="checkbox" id="generated" data-key="generated"${r.excludeGenerated ? ' checked' : ''}${pending ? ' disabled' : ''}><span>Leave out works disclosed as fully generated</span></label>
      <div class="stack" aria-hidden="true">${kinds.map(([k, n]) => `<i class="${k}${k === 'generated' && r.excludeGenerated ? ' off' : ''}" style="flex-grow:${n}"></i>`).join('')}</div>
      <ul class="legend">${kinds.map(([k, n, label]) => `<li><i class="${k}"></i>${label} <b>${num(n)}</b></li>`).join('')}</ul>
      <p class="quiet">Assisted and unknown works always stay in.</p>
    </section>
    <section class="stays" data-glass="group-1" data-late="200"><p>${esc(who.name)}’s index stays</p><p class="number ${r.score == null ? 'none' : 'mid'}">${index(r)}</p></section>
    <section class="requests" data-glass="wide" data-late="260">
      <h2>${num(b.requests)} of ${num(b.allRequests)} accounts asking are in this view</h2>
      <p>People also ask real things under generated posts.</p>
      ${b.reply ? `<details><summary>Open one example</summary><p><b>The publisher says</b> ${esc(b.disclosure)}</p><p><b>Someone asks</b> ${esc(b.reply)}</p></details>` : ''}
    </section>
    <footer>${next('See what to try', 3)}</footer>
  </div>`
}

export function opportunities({ result: r, pick, reviewed, pending }, who) {
  return `<div class="panels opportunities">
    <section class="title" data-glass="main"><h1 tabindex="-1">Pick a door</h1><p>${esc(who.goal)} ${esc(r.advice.caution)}</p></section>
    ${r.options.map((o, i) => `<article class="option${pick === i ? ' picked' : ''}${o.blocked ? ' blocked' : ''}" data-glass="group-${i}" data-late="${80 + i * 80}"${pick === i ? ' data-tone="acid"' : ''} aria-labelledby="o-${i}">
      <p class="kind">${o.blocked ? 'Blocked' : r.suggested === i ? 'Suggested' : 'Also possible'}</p>
      <h2 id="o-${i}">${esc(o.title)}</h2><p>${esc(o.partner)}</p>
      ${o.blocked
        ? `<p>${esc(o.blocked)}</p>`
        : `<p><b>${many(o.own.accounts, 'account')}</b> asked for it under ${many(o.own.posts, 'post')} of yours. ${num(o.external)} asked elsewhere.</p>
           ${o.own.example ? `<blockquote>${esc(o.own.example)}</blockquote>` : ''}
           <p class="quiet"><b>But</b> ${esc(o.caution.charAt(0).toLowerCase() + o.caution.slice(1))}</p>`}
      ${button(o.blocked ? 'Cannot be chosen' : pick === i ? 'Chosen' : 'Choose this', 'pick:' + i, { kind: 'chip', off: Boolean(o.blocked) || pending, more: ` aria-pressed="${pick === i}"` })}
    </article>`).join('')}
    <section class="sign" data-glass="wide" data-late="330">
      <label class="check"><input type="checkbox" id="signed" data-key="signed"${reviewed ? ' checked' : ''}${pick === null || pending ? ' disabled' : ''}><span>We checked the filters, the evidence and this choice together.</span></label>
      ${next('Make the brief', 4, !reviewed || pick === null)}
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
          <li>${many(o.own.accounts, 'account')} asked for it, under ${many(o.own.posts, 'post')}.</li>
          <li>${num(b.rate)} counted answers per post${r.score == null ? '. Too little history for an index.' : `, from ${num(a.rate)}. Filtered index ${num(r.score)}, where 100 is the earlier rate.`}</li>
          ${r.loyalty.returnRate == null ? '' : `<li>${num(r.loyalty.returning)} of ${num(r.loyalty.previous)} earlier accounts came back.</li>`}
          <li>${many(o.external, 'account')} asked in the wider sample${r.excludeGenerated ? ', with generated works left out' : ''}.</li></ul></section>
        <section><h2>Keep in mind</h2><ul><li>${esc(o.caution)}</li><li>${esc(r.advice.caution)}</li><li>An account is not a verified person.</li></ul></section>
      </div>
      <footer>${esc(who.format)}. ${period(a)} and ${period(b)} 2026, first seven days of replies. ${num(b.filtered)} answers counted, ${num(b.removed)} set aside in the latest period. Repeated adverts ${r.rules.promotion === 'keep' ? 'kept' : 'set aside'}, repeated fan wording ${r.rules.prompt === 'keep' ? 'kept' : 'set aside'}.</footer>
    </article>
    <footer>${button('Change the choice', 'step:3', { kind: 'plain-button' })}${button((pending ? 'Checking' : 'Print or save PDF') + arrow, 'print', { off: pending })}</footer>
  </div>`
}

/* ---------------------------------------------------------------- dialogs */

const close = button('Close', 'close', { kind: 'plain-button' })
export const help = () => `${close}<h2 id="info-title">How it works</h2>
  <p>Twenty creators here are invented. Pick one, sit with them, and check together which replies come from real interest.</p>
  <p>The island in the middle is real: the YouTube channel notOcto, shown with permission and read only from public pages. It is never mixed with the invented ones.</p>
  <p>FAITH compares creators only with their own past. Each account counts once per post, and criticism counts too. The rules can be wrong, so you can overrule them.</p>
  <p>Nothing is sent to anyone. Leaving an island clears what you decided there. A photo you add stays in this browser. Use your own, or one you may use.</p>
  <h3>Pictures</h3>
  <p>The islands are cut from works in the Cleveland Museum of Art, all released as CC0. The full list is in the README.</p>`

export function formula(r) {
  const row = (s, name) => `<tr><th scope="row">${name}<small>${period(s)}</small></th><td>${s.posts}</td><td>${num(s.observed)}</td><td>${num(s.removed)}</td><td>${num(s.filtered)}</td><td>${num(s.rate)}</td></tr>`
  return `${close}<h2 id="info-title">The calculation</h2>
    <p class="sum">${r.score == null ? esc(r.reason) : `100 × ${num(r.current.rate)} ÷ ${num(r.prior.rate)} = <b>${num(r.score)}</b>`}</p>
    <div class="scroll" tabindex="0" role="region" aria-label="Counts for both periods"><table><thead><tr><th scope="col">2026</th><th scope="col">Posts</th><th scope="col">Seen</th><th scope="col">Out</th><th scope="col">Counted</th><th scope="col">Per post</th></tr></thead><tbody>${row(r.prior, 'Earlier')}${row(r.current, 'Latest')}</tbody></table></div>
    <p>Two periods of 28 days, first seven days of each post. A score needs five posts in both periods and 20 counted answers in the earlier one.</p>
    <h3>Every step, from the engine</h3>
    ${r.debug.map(d => `<details><summary>${esc(d.name)}</summary><ol>${d.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></details>`).join('')}`
}
