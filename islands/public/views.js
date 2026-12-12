import { REGIONS } from './regions.js'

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
export const many = (n, one, more = one + 's') => `${num(n)} ${n === 1 ? one : more}`
const tip = text => ` data-tip="${esc(text)}"`
/** How much the comments on each post changed since the month before. */
export const change = r => (r.score == null ? 'Too early' : pct(r.filteredGrowth))

export const arrow = '<svg class="arrow" width="26" height="18" viewBox="0 0 26 18" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M1 9h22M15 1.5 23 9l-8 7.5"/></svg>'
export const button = (label, action, { key = action, kind = 'main', off = false, more = '' } = {}) =>
  `<button type="button" class="${kind}" data-do="${action}" data-key="${key}"${off ? ' disabled' : ''}${more}>${label}</button>`
/* ---------------------------------------------------------------- frame */

const place = (s, id, label) => `<a href="#${id}" data-key="to-${id}"${s.stage === id ? ' aria-current="page"' : ''}>${label}</a>`
export const bar = s => `
  <a class="sticker" href="${s.user ? '#list' : '#signin'}" aria-label="FAITH Engine, ${s.user ? 'creators' : 'sign in'}">FAITH ENGINE<sup>®</sup></a>
  ${s.user ? `<nav class="places" aria-label="Main">${place(s, 'list', 'Creators')}${place(s, 'map', 'Islands')}</nav>` : ''}
  <p class="sample"><i></i>Fictional data</p>
  ${s.user ? `${button('<span class="roomy">How it works</span><span class="short" aria-hidden="true">?</span>', 'help', { kind: 'plain-button', more: ' aria-label="How it works"' })}
  <div class="account"><span class="email" title="${esc(s.user.email)}">${esc(s.user.email)}</span>${button('Sign out', 'signout', { kind: 'chip', off: s.leaving })}</div>` : ''}`

/** The way back, the five steps, and whatever just happened. */
export function pill(s, who) {
  const alert = s.error ? `<div class="alert" role="alert"><span>${esc(s.error)}</span>${s.retry ? button('Try again', 'retry', { kind: 'chip' }) : ''}</div>` : ''
  if (!who) return alert
  const back = `<a class="back" href="${esc(s.from)}" data-key="back"><span aria-hidden="true">‹</span><span>${s.from === '#list' ? 'Creators' : 'Islands'}</span></a>`
  if (s.stage !== 'inside') return alert + back
  const locked = s.pick === null || !s.reviewed
  return `${alert}${back}<nav class="pill" aria-label="Review steps">
    <ol>${STEPS.map((step, i) => `<li>${button(`<span>${i + 1}</span> <b>${step.label}</b>`, 'step:' + i, {
      kind: 'step', off: i === 4 && locked, more: `${s.step === i ? ' aria-current="step"' : ''} aria-label="${i + 1} ${step.label}"`,
    })}</li>`).join('')}</ol></nav>
    ${s.pending ? '<p class="busy"><i></i><i></i><i></i> Counting again</p>' : s.news ? `<p class="news">${esc(s.news)}</p>` : ''}`
}

export const face = p => `<i class="face" aria-hidden="true">${esc(p.name.split(' ').map(w => w[0]).join('').slice(0, 2))}</i>`
export const regionName = id => REGIONS.find(r => r.id === id)?.name ?? id

export const loading = text => `<p class="loading" role="status">${esc(text)}</p>`
export const failed = text => `<section class="failed"><h1 tabindex="-1">That did not load</h1><p>${esc(text)}</p>${button('Try again', 'retry')}</section>`

/* ---------------------------------------------------------------- sign in */

/** One form for both. Errors are written into it later, so nothing typed is ever lost. */
export function sign({ stage, registration, notice }) {
  const fresh = stage === 'create'
  return `<section class="sign-in">
    <h1 tabindex="-1">${fresh ? 'Create account' : 'Sign in'}</h1>
    <p>${fresh ? 'The account is kept in this app’s own data folder. A lost password cannot be recovered.' : 'See which comments under a creator’s posts come from people, and which are spam.'}</p>
    <form id="auth" method="post" action="/api/auth/${fresh ? 'register' : 'login'}" novalidate>
      <p id="auth-error" class="problem" role="alert">${esc(notice ?? '')}</p>
      <div class="field-row">
        <label for="email">Email</label>
        <input id="email" name="email" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" required aria-describedby="email-error">
        <p id="email-error" class="problem"></p>
      </div>
      <div class="field-row">
        <label for="password">Password</label>
        <div class="with-button"><input id="password" name="password" type="password" autocomplete="${fresh ? 'new-password' : 'current-password'}" autocapitalize="none" spellcheck="false" required aria-describedby="${fresh ? 'password-hint ' : ''}password-error">
          <button type="button" data-do="peek" data-key="peek" aria-label="Show password" aria-pressed="false">Show</button></div>
        ${fresh ? `<p id="password-hint" class="quiet">At least ${PASSWORD_MIN} characters. A few unrelated words work well.</p>` : ''}
        <p id="password-error" class="problem"></p>
      </div>
      <button type="submit" class="main" data-key="submit"><span>${fresh ? 'Create account' : 'Sign in'}</span>${arrow}</button>
    </form>
    ${fresh ? '<p>Already have an account? <a href="#signin">Sign in</a></p>' : registration ? '<p>New here? <a href="#create">Create account</a></p>' : ''}
  </section>`
}
/** The server has the last word, see auth.mjs. */
export const PASSWORD_MIN = 12

/* ---------------------------------------------------------------- directory */

const select = (id, label, value, options, all) => `<div class="field-row"><label for="f-${id}">${label}</label>
  <select id="f-${id}" name="${id}" data-key="f-${id}">${all ? `<option value="">${all}</option>` : ''}${options.map(o => `<option value="${esc(o.value)}"${o.value === value ? ' selected' : ''}>${esc(o.label)}${o.count ? ` (${o.count})` : ''}</option>`).join('')}</select></div>`
const amount = (id, label, value) => `<div class="field-row"><label for="f-${id}">${label}</label>
  <input id="f-${id}" name="${id}" data-key="f-${id}" type="text" inputmode="numeric" autocomplete="off" value="${esc(value)}" aria-describedby="range-error"></div>`

export function list({ filters: f, choices, more }) {
  const named = choices.region.map(o => ({ ...o, label: regionName(o.value) }))
  return `<section class="directory">
    <header>
      <h1 tabindex="-1">Creators</h1>
      <p id="count" role="status"></p>
    </header>
    <form id="filters" role="search" aria-label="Find creators">
      <div class="field-row"><label for="query">Search</label>
        <input id="query" name="query" data-key="query" type="search" autocomplete="off" spellcheck="false" placeholder="Name, craft, city or goal" value="${esc(f.query)}" aria-keyshortcuts="/"></div>
      <button type="button" class="chip more-button" data-do="more" data-key="more" aria-expanded="${more}" aria-controls="more">Filters</button>
      <div id="more" class="${more ? 'open' : ''}">
        ${select('platform', 'Platform', f.platform, choices.platform, 'All platforms')}
        ${select('region', 'Creative region', f.region, named, 'All regions')}
        ${select('city', 'City', f.city, choices.city, 'All cities')}
        <fieldset aria-describedby="range-error"><legend>Followers</legend>${amount('min', 'From', f.min)}${amount('max', 'To', f.max)}</fieldset>
        <p id="range-error" class="problem" role="alert"></p>
        <fieldset class="defaults"><legend>Default analysis</legend>
          <p class="quiet">Results with the standard settings. What you change in a review is not saved here.</p>
          ${select('quality', 'Review category', f.quality, choices.quality, 'All categories')}
          <label class="check"><input type="checkbox" name="traffic" data-key="f-traffic"${f.traffic ? ' checked' : ''}><span>Traffic needs review (${choices.traffic})</span></label>
        </fieldset>
      </div>
    </form>
    <div class="results">
      <div class="tools"><div id="active"></div>${select('sort', 'Sort by', f.sort, [{ value: 'name', label: 'Name' }, { value: 'most', label: 'Most followers' }, { value: 'fewest', label: 'Fewest followers' }])}</div>
      <ul id="found" class="rows"></ul>
    </div>
  </section>`
}

/** What is switched on, each with a way to switch it off. */
export const active = items => items.length
  ? items.map(([key, label]) => button(`${esc(label)} <span aria-hidden="true">×</span>`, 'drop:' + key, { kind: 'filter', more: ` aria-label="Remove filter: ${esc(label)}"` })).join('') + button('Clear all', 'clear', { kind: 'plain-button' })
  : ''

export const found = people => people.length
  ? people.map(p => `<li><a href="#${esc(p.id)}" data-key="row-${esc(p.id)}">
      ${face(p)}<span class="name"><b>${esc(p.name)}</b><span>${esc(p.role)}</span></span>
      <span class="where"><span>${esc(p.platform)}, ${esc(p.city)}</span><span>${num(p.followers)} followers</span></span>
      <span class="asks">${esc(p.goal)}</span>${arrow}</a></li>`).join('')
  : `<li class="nobody"><b>No creator matches this.</b><span>Try a craft such as baker, or remove a filter.</span>${button('Clear all', 'clear', { key: 'clear-empty', kind: 'chip' })}</li>`

/* ---------------------------------------------------------------- islands */

/** What stands here until the map is ready, or instead of it. The map itself is in map-views.js. */
export const islands = status => status === 'none'
  ? `<section class="failed"><h1 tabindex="-1">No 3D here</h1><p>The islands need WebGL, and this browser has it switched off. Every creator and analysis is also in the list.</p><a class="chip" href="#list">Open Creators</a></section>`
  : status === 'failed'
    ? `<section class="failed"><h1 tabindex="-1">The islands did not load</h1><p>Try again. Every creator and analysis is also in the list.</p>${button('Try again', 'unfold')}<a class="chip" href="#list">Open Creators</a></section>`
    : loading('Loading the islands')

/* ---------------------------------------------------------------- profile */

export const profile = (s, who) => `
  <section class="profile">
    <header>${face(who)}<div><h1 tabindex="-1">${esc(who.name)}</h1><p class="role">${esc(who.role)}</p></div></header>
    <p class="about">${esc(who.background)}</p>
    <div class="question"><h2>The question</h2><p>${esc(who.goal)}</p>
      ${button((s.pending ? 'Opening' : 'View analysis') + arrow, 'start', { off: s.pending })}
      ${who.region ? `<a class="chip" href="#map/${esc(who.region)}/${esc(who.id)}" data-key="island">View island</a>` : ''}
      <p class="quiet">This creator is invented, so their permission to read the posts is simulated.</p></div>
    <dl>
      <div><dt>Series</dt><dd>${esc(who.series)}</dd></div>
      <div><dt>Platform</dt><dd>${esc(who.platform)}</dd></div>
      <div><dt>City</dt><dd>${esc(who.city)}</dd></div>
      <div><dt>Followers</dt><dd>${num(who.followers)}</dd></div>
      <div><dt>Age</dt><dd>${num(who.age)}</dd></div>
      ${who.region ? `<div><dt>Creative region</dt><dd>${esc(regionName(who.region))}</dd></div>` : ''}
    </dl>
    <div class="reads">
      <div><h2>Subjects</h2><ul>${who.episodes.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>
      <div><h2>We read</h2><ul><li>${who.posts == null ? 'Posts' : many(who.posts, 'post')} from two months</li><li>Comments from each post’s first seven days</li><li>Views, shares, new followers and watch time</li><li>Other people’s posts on similar subjects</li></ul></div>
      <div><h2>We never read</h2><ul><li>The work itself, or what made it</li><li>Private messages</li><li>Who the commenters are</li></ul></div>
    </div>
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
      <div class="row"><h2>Comments on each post</h2><p class="key"><i class="in"></i>Comments <i class="out"></i>Spam</p></div>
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
    <section class="title" data-glass="main"><h1 tabindex="-1">What to do next?</h1><p>${esc(who.goal)} ${care(r.advice.caution)}</p></section>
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
  <p>Every creator here is invented, with invented posts and comments. Pick one, read their profile, and check which comments come from people and which are spam.</p>
  <p>Islands shows the same people on a 3D map. Scroll, pinch or press + and − to move closer, and drag to look around.</p>
  <p>FAITH compares creators only with their own past. Several comments by one person on the same post count once, and criticism counts too. The rules can be wrong, so you can overrule them.</p>
  <p>Nothing is sent to anyone. Your choices in a review last until you leave that creator, reload or sign out. The filters in the directory always describe the standard settings.</p>
  <p>The islands are cut from works in the Cleveland Museum of Art, all released as CC0.</p>`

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
