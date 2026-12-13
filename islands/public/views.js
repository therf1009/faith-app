import { share } from './basics.js'
import { article, defs, glass, line, stamp } from './forum.js'
import { REGIONS } from './regions.js'

/** Markup only. Every figure comes from the last successful analysis. */

export const STEPS = [
  { id: 'performance', label: 'Overview' },
  { id: 'review', label: 'Filters' },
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
/** How much the responses on each post changed since the month before. */
export const change = r => (r.score == null ? 'Too early' : pct(r.filteredGrowth))

export const arrow = '<svg class="arrow" width="26" height="18" viewBox="0 0 26 18" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M1 9h22M15 1.5 23 9l-8 7.5"/></svg>'
export const button = (label, action, { key = action, kind = 'main', off = false, more = '' } = {}) =>
  `<button type="button" class="${kind}" data-do="${action}" data-key="${esc(key)}"${off ? ' disabled' : ''}${more}>${label}</button>`
/* ---------------------------------------------------------------- frame */

const magnifier = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15.5 15.5 6 6"/></svg>'

/** Says whether what is on screen is invented or real. The map and the list show both. */
function origin(s) {
  if (s.temporary) return ['', 'Demo', ' · temporary']
  if (s.stage === 'me' || s.stage === 'studio') return ['', 'Private', ' space']
  if (s.stage === 'members') return ['', 'Members', '']
  if (!s.people) return ['', 'Offline', '']
  if (s.stage === 'feed') return s.people.some(p => p.real) ? ['', 'Mixed', ' · 1 real channel'] : ['', 'Demo feed', '']
  const who = s.people?.find(p => p.id === (s.stage === 'map' ? s.look.id : s.id))
  if (who?.real) return ['true', 'Real', ' data']
  return !who && s.people.some(p => p.real) ? ['', 'Mixed', ' · 1 real channel'] : ['', 'Fictional', ' data']
}

export function bar(s) {
  const [tone, kind, rest] = origin(s)
  return `<a class="sticker" href="${s.user ? '#feed' : '#signin'}" aria-label="FAITH Engine, ${s.user ? 'feed' : 'sign in'}">FAITH ENGINE<sup>®</sup></a>
  <p class="sample ${tone}"><i></i><span>${kind}<span class="roomy">${rest}</span></span></p>
  ${s.user ? `${button('How it works', 'help', { kind: 'plain-button how' })}
  <button type="button" class="me" popovertarget="menu" data-key="me" aria-label="Your account"><i class="face" aria-hidden="true">${esc(s.user.email[0])}</i></button>
  <div id="menu" class="lens" popover>
    <p class="email" title="${esc(s.user.email)}">${esc(s.user.email)}</p>
    <a href="#me">My space</a>
    <a href="#studio">Creator tools</a>
    <a href="#members">Member islands</a>
    <a href="#intro">What FAITH does</a>
    ${button('How it works', 'help', { key: 'help-menu', kind: 'item' })}
    ${button('Sign out', 'signout', { kind: 'item', off: s.leaving })}
  </div>` : ''}`
}

const place = (s, id, label) => `<li><a class="step" href="#${id}" data-key="to-${id}"${(s.stage === id || (s.stage === 'members' && id === 'list') || (s.stage === 'studio' && id === 'me')) ? ' aria-current="page"' : ''}>${label}</a></li>`

/** The menu, or the five steps of an analysis. The page slides under it, so lens.js makes its glass. */
export function pill(s, who, steps = STEPS) {
  if (!s.user) return ''
  const alert = s.error ? `<div class="toast alert" role="alert"><span>${esc(s.error)}</span>${s.retry ? button('Try again', 'retry', { kind: 'chip' }) : ''}</div>` : ''
  if (s.stage !== 'inside') return `<nav class="pill places lens" aria-label="Main"><ol>${place(s, 'me', 'My space')}${place(s, 'feed', 'Feed')}${place(s, 'list', 'Creators')}${place(s, 'map', 'Islands')}</ol>${button(magnifier, 'seek', { kind: 'round', more: ' aria-label="Search" aria-keyshortcuts="/"' })}</nav>${alert}`
  const locked = !who.real && (s.pick === null || !s.reviewed)
  return `<nav class="pill steps lens" aria-label="Review steps"><a class="round back" href="#${esc(who.id)}" data-key="back" aria-label="Back to ${esc(who.name)}">‹</a>
    <ol>${steps.map((step, i) => `<li>${button(`<span>${i + 1}</span> <b>${step.label}</b>`, 'step:' + i, {
      kind: 'step', off: i === 4 && locked, more: `${s.step === i ? ' aria-current="step"' : ''} aria-label="${i + 1} ${step.label}"`,
    })}</li>`).join('')}</ol></nav>
    ${alert || (s.pending ? '<p class="toast busy"><i></i><i></i><i></i> Counting again</p>' : s.news ? `<p class="toast news">${esc(s.news)}</p>` : '')}`
}

const initials = p => esc(p.name.split(' ').map(w => w[0]).join('').slice(0, 2))
/** The creator's photo, or their initials until there is one. */
export const face = (s, p) => s.photos?.[p.id]
  ? `<img class="face" src="${esc(s.photos[p.id])}" alt="">`
  : `<i class="face" aria-hidden="true">${initials(p)}</i>`
/** In lists the island stands in for a missing photo. */
const avatar = (s, p) => (s.photos?.[p.id] ? face(s, p) : stamp(p))
const badge = p => (p.real ? '<em class="badge">Real channel</em>' : '')
export const regionName = id => REGIONS.find(r => r.id === id)?.name ?? id

export const loading = text => `<p class="loading" role="status">${esc(text)}</p>`
export const failed = text => `<section class="failed" data-glass="failed"><h1 tabindex="-1">That did not load</h1><p>${esc(text)}</p>${button('Try again', 'retry')}</section>`

/* ---------------------------------------------------------------- sign in */

const promise = `<h1 class="pitch"><span>The feed is full.</span> <span>Who’s really here?</span></h1>
    <p class="intro-text">See how your audience responds, what changes when you filter repeated replies, and which ideas are worth a try.</p>`

/** One form for both. Errors are written into it later, so nothing typed is ever lost. */
export function sign({ stage, registration, notice, temporary }) {
  const fresh = stage === 'create'
  return `<div class="welcome">
  <section class="promise" aria-label="What FAITH does">${promise.replaceAll('h1', 'p')}</section>
  <section class="sign-in lens">
    <h1 tabindex="-1">${fresh ? 'Create account' : 'Sign in'}</h1>
    ${temporary ? '<p>Temporary demo. Use invented details only. This account disappears when the demo stops.</p>' :
      fresh ? '<p>The account is kept in this app’s own data folder. A lost password cannot be recovered.</p>' : ''}
    <form id="auth" method="post" action="/api/auth/${fresh ? 'register' : 'login'}" novalidate>
      <p id="auth-error" class="problem" role="alert">${esc(notice ?? '')}</p>
      ${fresh ? `<fieldset class="role-choice"><legend>How will you use FAITH?</legend>
        <label><input type="radio" name="role" value="explorer" checked>Explore creators</label>
        <label><input type="radio" name="role" value="creator">I’m a creator</label>
      </fieldset>` : ''}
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
      <button type="submit" class="main" data-key="submit"><span>${fresh ? 'Create account' : 'Sign in'}</span></button>
    </form>
    ${fresh ? '<p>Already have an account? <a href="#signin">Sign in</a></p>' : registration ? '<p>New here? <a href="#create">Create account</a></p>' : ''}
  </section></div>`
}
/** The server has the last word, see auth.mjs. */
export const PASSWORD_MIN = 12

/* ---------------------------------------------------------------- intro */

/** The wall of posts. It moves once the 3D code is there, and is a picture until then. */
export const intro = () => `<section class="home">${promise.replace('<h1', '<h1 tabindex="-1"')}
    <div class="go"><a class="main" href="#map">Meet the creators${arrow}</a><a class="chip" href="#feed">Open the feed</a><a class="chip" href="#list">Browse the list</a></div>
  </section>`

/* ---------------------------------------------------------------- directory */

const select = (id, label, value, options, all) => `<div class="field-row"><label for="f-${id}">${label}</label>
  <select id="f-${id}" name="${id}" data-key="f-${esc(id)}">${all ? `<option value="">${all}</option>` : ''}${options.map(o => `<option value="${esc(o.value)}"${o.value === value ? ' selected' : ''}>${esc(o.label)}${o.count ? ` (${o.count})` : ''}</option>`).join('')}</select></div>`
const amount = (id, label, value) => `<div class="field-row"><label for="f-${id}">${label}</label>
  <input id="f-${id}" name="${id}" data-key="f-${esc(id)}" type="text" inputmode="numeric" autocomplete="off" value="${esc(value)}" aria-describedby="range-error"></div>`

export function list({ filters: f, choices, more }) {
  const named = choices.region.map(o => ({ ...o, label: regionName(o.value) }))
  return `<section class="directory">
    <form id="filters" data-glass="filters" data-round="26" role="search" aria-label="Find creators">
      <div class="field-row"><label for="query">Search</label>
        <input id="query" name="query" data-key="query" type="search" autocomplete="off" spellcheck="false" placeholder="Name, craft, city or goal" value="${esc(f.query)}"></div>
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
      <header class="tools" data-glass="tools" data-round="26">
        <div class="heading"><h1 tabindex="-1">Creators</h1><p id="count" role="status"></p><a class="member-link" href="#members">Member islands ${arrow}</a></div>
        ${select('sort', 'Sort by', f.sort, [{ value: 'name', label: 'Name' }, { value: 'most', label: 'Most followers' }, { value: 'fewest', label: 'Fewest followers' }])}
        <div id="active"></div>
      </header>
      <ul id="found" class="people"></ul>
    </div>
  </section>`
}

/** What is switched on, each with a way to switch it off. */
export const active = items => items.length
  ? items.map(([key, label]) => button(`${esc(label)} <span aria-hidden="true">×</span>`, 'drop:' + key, { kind: 'filter', more: ` aria-label="Remove filter: ${esc(label)}"` })).join('') + button('Clear all', 'clear', { kind: 'plain-button' })
  : ''

/** Each creator is a piece of glass in the colour of their island, like their posts. */
export const found = (s, people) => people.length
  ? people.map(p => `<li><a class="person" href="#${esc(p.id)}" data-key="row-${esc(p.id)}" ${glass(p.id, 'row-' + p.id)}>
      ${avatar(s, p)}<span class="name"><b>${esc(p.name)}</b><span>${esc(p.role)}</span></span>${badge(p)}
      <span class="where">${esc([p.platform, p.city].filter(Boolean).join(', '))} · ${num(p.followers)} ${p.real ? 'subscribers' : 'followers'}</span>
      <span class="asks">${esc(p.goal)}</span></a></li>`).join('')
  : `<li class="nobody" data-glass="nobody" data-round="26"><b>No creator matches this.</b><span>Try a craft such as baker, or remove a filter.</span>${button('Clear all', 'clear', { key: 'clear-empty', kind: 'chip' })}</li>`

/* ---------------------------------------------------------------- islands */

/** What stands here until the map is ready, or instead of it. The map itself is in map-views.js. */
export const islands = status => status === 'none'
  ? `<section class="failed" data-glass="failed"><h1 tabindex="-1">Map unavailable</h1><p>This map needs WebGL. Member islands and the creator list still work here.</p><a class="chip" href="#members">Member islands</a><a class="chip" href="#list">Open Creators</a></section>`
  : status === 'failed'
    ? `<section class="failed" data-glass="failed"><h1 tabindex="-1">The islands did not load</h1><p>Try again. Every creator and analysis is also in the list.</p>${button('Try again', 'unfold')}<a class="chip" href="#members">Member islands</a><a class="chip" href="#list">Open Creators</a></section>`
    : loading('Loading the islands')

/* ---------------------------------------------------------------- profile */

const list2 = (title, items) => `<div><h2>${title}</h2><ul>${items.map(t => `<li>${t}</li>`).join('')}</ul></div>`
const date = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

/** Panels of glass beside the island: who this is and what you can do, then one panel per subject. */
export function profile(s, who) {
  const post = s.feed?.posts.find(p => p.by === who.id)
  const photo = s.photos?.[who.id]
  const others = (s.people ?? []).filter(p => p.region === who.region && p.id !== who.id)
  const peers = others.length ? others : (s.feed?.people ?? []).map(id => s.people.find(p => p.id === id))
  const from = s.from?.startsWith('#map') ? 'Islands' : s.from === '#list' ? 'Creators' : 'Feed'
  return `<article class="panels profile">
    <section class="door" data-glass="door" style="--long:${Math.max(...who.name.split(/\s+/).map(w => w.length))}">
      <a class="crumb" href="${esc(s.from ?? '#feed')}" data-key="back">${from}</a>
      <div class="portrait">${face(s, who)}
        <div class="photo"><label><input id="photo" data-key="photo" type="file" accept="image/jpeg,image/png,image/webp"><span>${photo ? 'Change photo' : 'Add a photo'}</span></label>${photo ? button('Remove', 'unphoto', { kind: 'text' }) : ''}</div>${badge(who)}</div>
      <h1 class="${who.real ? 'as-is' : ''}" tabindex="-1">${esc(who.name)}</h1>
      <p class="role">${esc(who.role)}</p>
      <p class="facts"><b>${esc(who.series)}</b><span>${esc([who.platform, who.city].filter(Boolean).join(', '))}</span><span>${num(who.followers)} ${who.real ? 'subscribers' : 'followers'}</span></p>
      <div class="go">${button((s.pending ? 'Opening' : s.result ? 'Continue analysis' : who.real ? 'Open the report' : 'View analysis') + arrow, 'start', { off: s.pending })}
        ${who.region ? `<a class="chip" href="#map/${esc(who.region)}/${esc(who.id)}" data-key="island">View island</a>` : ''}
        ${who.url ? `<a class="chip" href="${esc(who.url)}" target="_blank" rel="noopener noreferrer">Watch on YouTube</a>` : ''}</div>
    </section>
    <section data-glass="about" data-late="90"><h2>About</h2><p>${esc(who.background)}${who.real ? ' A real channel, shown with permission.' : ''}</p>
      ${who.real ? '' : `<h2>The question</h2><p>${esc(who.goal)}</p><p class="quiet">This creator is invented, so their permission to read the posts is simulated.</p>`}</section>
    ${who.real ? `<section data-glass="papers" data-late="130"><h2>Reports</h2><ul class="papers">
        <li><a href="/reports/notOcto.pdf" target="_blank" rel="noopener"><b>The full channel report</b><span>PDF</span></a></li>
        <li><a href="/reports/notOcto-trends.pdf" target="_blank" rel="noopener"><b>AI and Fortnite Shorts</b><span>PDF</span></a></li></ul></section>` : ''}
    <section class="${peers.length ? 'half' : ''}" data-glass="details" data-late="170"><h2>Details</h2><dl>
      <div><dt>Series</dt><dd>${esc(who.series)}</dd></div>
      ${who.age ? `<div><dt>Age</dt><dd>${num(who.age)}</dd></div>` : ''}
      ${who.region && !who.real ? `<div><dt>Creative region</dt><dd><a href="#map/${esc(who.region)}">${esc(regionName(who.region))}</a></dd></div>` : ''}
      ${who.episodes ? `<div><dt>Subjects</dt><dd><ul>${who.episodes.map(t => `<li>${esc(t)}</li>`).join('')}</ul></dd></div>` : ''}
      ${who.real ? `<div><dt>Uploads</dt><dd>${num(who.posts)}</dd></div><div><dt>Read on</dt><dd>${date(who.asOf)}</dd></div>` : ''}
    </dl></section>
    ${peers.length ? `<section class="half" data-glass="peers" data-late="210"><h2>${others.length ? `More from ${esc(regionName(who.region))}` : 'People you may know'}</h2><ul>${peers.map(p => line(p, p.name, p.role, 'peer-' + p.id)).join('')}</ul></section>` : ''}
    ${post ? article(s, post)[0] : ''}
    <section class="reads" data-glass="reads" data-lazy>${who.real
      ? list2('We read', [`${num(who.posts)} public uploads`, `Views and lengths as shown on ${date(who.asOf)}`, 'How many accounts commented on each']) + list2('We never read', ['YouTube Studio', 'Who the commenters are', 'Earnings'])
      : list2('We read', [`${who.posts == null ? 'Posts' : many(who.posts, 'post')} from two months`, 'Comments from each post’s first seven days', 'Views, shares, new followers and watch time', 'Other people’s posts on similar subjects']) + list2('We never read', ['The work itself, or what made it', 'Private messages', 'Who the commenters are'])}</section>
  </article>${post ? defs([...new Set([who.id, ...post.reviews.map(r => r.by)])]) : ''}`
}

/* ---------------------------------------------------------------- steps */

export const next = (label, i, off = false) => button(label + arrow, 'step:' + i, { key: 'next', off })

/** 963,810 reads as 964K, the way the apps themselves show it. The exact number is in the tip. */
const brief3 = n => (n == null ? 'No data' : n < 10000 ? num(n) : n < 1e6 ? num(Math.round(n / 1000)) + 'K' : (n / 1e6).toFixed(1) + 'M')
const rise = (a, b) => (a && b != null ? Math.round((100 * (b - a)) / a) : null)
const trend = n => (n == null ? '' : `<em class="${n > 0 ? 'up' : n < 0 ? 'down' : ''}">${n > 0 ? '▲' : n < 0 ? '▼' : ''} ${n ? Math.abs(n) + '%' : 'Same'}</em>`)

/** Why there is no comparison, with the creator's own numbers. */
const early = ({ prior: a, current: b }) => (Math.min(a.posts, b.posts) < 5
  ? `There were only ${many(Math.min(a.posts, b.posts), 'post')} in ${a.posts < b.posts ? 'the month before' : 'this month'}. We compare two months once both have five.`
  : `The month before had only ${many(a.filtered, 'response')}. We need 20 to compare fairly.`)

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
      <div class="bars" style="--n:${s.perPost.length};--avg:${(s.rate / top) * 100}%" role="img" aria-label="${name}: ${many(s.filtered, 'response')} on ${many(s.posts, 'post')}, ${num(Math.round(s.rate))} on average">
        ${s.perPost.map((p, i) => `<div style="--i:${i}"${tip(`Post from ${day(p.date)}\n${many(p.filtered, 'response')}${p.observed > p.filtered ? `\n${num(p.observed - p.filtered)} more set aside by the filters` : ''}`)}><i class="out" style="height:${((p.observed - p.filtered) / top) * 100}%"></i><i class="in" style="height:${(p.filtered / top) * 100}%"><b>${p.filtered}</b></i></div>`).join('')}
        <hr>
      </div><div class="dates" style="--n:${s.perPost.length}" aria-hidden="true">${s.perPost.map(p => `<span>${day(p.date).split(' ')[0]}</span>`).join('')}</div></figure>`
  return `<div class="panels performance">
    <section class="score" data-glass="main" data-tone="acid">
      ${change == null
        ? `<h1 tabindex="-1" class="small">Too early to compare</h1><p>${early(r)}</p>`
        : `<h1 tabindex="-1" class="sr">${pct(change)} responses per post</h1>
           <p class="number share" aria-hidden="true">${pct(change)}</p>
           <p class="lead">${change > 0 ? 'More responses per post' : change < 0 ? 'Fewer responses per post' : 'The same response rate'}</p>
           <p>About ${num(Math.round(b.rate))} per post this month. It was ${num(Math.round(a.rate))} the month before.</p>`}
      ${r.promptSensitivity?.directionChanged ? `<p class="sensitivity">${r.promptSensitivity.alternative === 'exclude' ? 'Setting shared wording aside' : 'Counting shared wording'} gives <b>${pct(r.promptSensitivity.filteredGrowth)}</b> instead. ${button('Review replies', 'step:1', { kind: 'plain-button', key: 'compare-prompts' })}</p>` : ''}
    </section>
    <section class="known" data-glass="side" data-late="90">
      <h2>This month <span>vs the month before</span></h2>
      <ul>${tile('Views', now.views)}${tile('Counted responses', { prior: a.filtered, current: b.filtered }, '', change != null)}${tile('Shares', now.shares)}${tile('New followers', now.follows)}${tile('Watch time', now.seconds, ' s')}${tile('Posts', { prior: a.posts, current: b.posts })}</ul>
      </section>
    <section class="posts" data-glass="wide" data-late="170">
      <div class="row"><h2>Responses per post</h2><p class="key"><i class="in"></i>Counted <i class="out"></i>Set aside${share(b) > 1 ? `<span class="per">In 3D · 1 figure ≈ ${share(b)} responses</span>` : ''}</p></div>
      <div class="charts" style="grid-template-columns:${a.posts}fr ${b.posts}fr">${chart(a, 'Month before', 'before')}${chart(b, 'This month', '')}</div>
      ${r.fragile ? '<p class="warn">Removing one post can change the trend or leave no baseline.</p>' : ''}
      <p class="came">${num(b.observed)} account–post pairs observed · ${num(b.removed)} set aside · ${num(b.filtered)} counted</p>
      ${r.loyalty.returnRate == null ? '' : `<p class="came"><b>${num(r.loyalty.returning)} of ${num(r.loyalty.previous)}</b> earlier commenting accounts returned (${num(r.loyalty.returnRate)}%).</p>`}
      ${!r.phase3 ? '' : r.phase3.potential == null
        ? '<p class="came"><b>Potential unavailable.</b> More response history is needed.</p>'
        : `<p class="came"><b>Potential ${num(r.phase3.potential)}/100</b> · An exploratory score based on returning responders and growth in responses per post.</p>`}
    </section>
    <footer>${button('How we count', 'formula', { kind: 'plain-button' })}${next(b.removed ? `See the ${many(b.removed, 'exclusion')}` : 'Review replies', 1)}</footer>
  </div>`
}

const GROUPS = {
  automation: ['Marked automatic', 'The source marks these replies as automatic. They never count.'],
  promotion: ['Copied adverts', 'The same advert from many accounts, within ten minutes.'],
  prompt: ['Shared wording', 'The same words from many accounts. It could be a fan challenge, so you decide.'],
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
      <h1 tabindex="-1">Which replies count?</h1>
      <div class="live"><p><b>${num(b.filtered)}</b> responses count</p><p><b>${change(r)}</b> ${r.score == null ? 'to compare' : 'per post'}</p>
      ${button('Undo changes', 'defaults', { kind: 'chip', off: !touched || pending })}</div>
    </section>
    ${b.groups.map((g, i) => {
      const [name, why] = GROUPS[g.id]
      const before = a.groups[i]
      return `<article class="group ${rules[g.id] === 'exclude' ? 'is-out' : 'is-in'}" data-glass="group-${i}" data-late="${80 + i * 80}" aria-labelledby="g-${g.id}">
        <p class="count${g.count >= 1000 ? ' long' : g.count >= 100 ? ' triple' : ''}">${num(g.count)}</p>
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
      <h2>${activity.some(m => m.flag) ? 'Something jumped' : activity.every(m => m.ratio == null) ? 'No comparable traffic' : 'No jumps flagged'}</h2>
      <ul>${activity.map(m => `<li class="${m.flag ? 'flag' : ''}"><span>${NAMES[m.key] ?? esc(m.name)}</span><b>${num(m.current)}${m.key === 'seconds' && m.current != null ? 's' : ''}</b><small>was ${num(m.prior)}${m.flag ? ', unusual' : ''}</small></li>`).join('')}</ul>
      ${activity.some(m => m.flag) ? `<details><summary>Why these look unusual</summary>${activity.filter(m => m.flag).map(m => `<p><b>${NAMES[m.key] ?? esc(m.name)}.</b> ${WHY[m.key] ?? esc(m.reason)}</p>`).join('')}</details>` : ''}
      <p class="quiet">A jump here never changes which comments count.</p>
    </section>
    <footer>${next('Compare with others', 2)}</footer>
  </div>`
}

export function market({ result: r, pending }, who) {
  const [a, b] = [r.prior.market, r.current.market]
  const kinds = [['documented', b.documented, 'Shows how it was made'], ['assisted', b.assisted, 'Made with some AI'], ['unknown', b.unknown, 'Unknown origin'], ['generated', b.generated, 'Disclosed as AI-generated']]
  return `<div class="panels market">
    <section class="title" data-glass="main">
      <h1 tabindex="-1">What are others posting?</h1>
      <p>${num(b.posts)} posts this month from ${many(b.publishers, 'other creator')} on the same subject. Reposts count once, which leaves ${num(b.works)}.</p>
    </section>
    <section class="score" data-glass="side" data-late="80">
      <p class="number mid">${pct(r.marketGrowth)}</p>
      <p class="lead">${r.marketGrowth == null ? 'No baseline for posts' : r.marketGrowth > 0 ? 'More posts' : r.marketGrowth < 0 ? 'Fewer posts' : 'As many posts'} on this subject</p>
      <p>${num(b.selected)} this month, ${num(a.selected)} the month before.</p>
      <p>${r.excludeGenerated ? `With disclosed AI works included it is ${pct(r.unfilteredGrowth)}.` : 'Works disclosed as AI-generated are included.'}</p>
    </section>
    <section class="sort" data-glass="group-0" data-late="140">
      <label class="check"><input type="checkbox" id="generated" data-key="generated"${r.excludeGenerated ? ' checked' : ''}${pending ? ' disabled' : ''}><span>Leave out works disclosed as AI-generated</span></label>
      <div class="stack" aria-hidden="true">${kinds.map(([k, n]) => `<i class="${k}${k === 'generated' && r.excludeGenerated ? ' off' : ''}" style="flex-grow:${n}"></i>`).join('')}</div>
      <ul class="legend">${kinds.map(([k, n, label]) => `<li><i class="${k}"></i>${label} <b>${num(n)}</b></li>`).join('')}</ul>
      <p class="quiet">Posts with some AI, or that do not say, always stay in.</p>
    </section>
    <section class="stays" data-glass="group-1" data-late="200"><p>${esc(who.name)}, responses per post</p><p class="number ${r.score == null ? 'none' : 'mid'}">${change(r)}</p><p class="quiet">What others post does not change this.</p></section>
    <section class="requests" data-glass="wide" data-late="260">
      <h2>${many(b.requests, 'account')} asked other creators for something</h2>
      <p>${b.allRequests > b.requests ? `${num(b.allRequests - b.requests)} more asked under works disclosed as AI-generated.` : 'This includes every post on the subject.'}</p>
      ${b.reply ? `<details><summary>Open one example</summary><p><b>The post says</b> ${esc(b.disclosure)}</p><p><b>A comment asks</b> ${esc(b.reply)}</p></details>` : ''}
    </section>
    <footer>${next('See what to try', 3)}</footer>
  </div>`
}

export function opportunities({ result: r, pick, reviewed, pending }, who) {
  return `<div class="panels opportunities">
    <section class="title" data-glass="main"><h1 tabindex="-1">What to do next?</h1><p>${esc(who.goal)} ${care(r.advice.caution)}</p><p class="quiet">In 3D, each idea has a door on the island.</p></section>
    ${r.options.map((o, i) => `<article class="option${pick === i ? ' picked' : ''}${o.blocked ? ' blocked' : ''}" data-glass="group-${i}" data-late="${80 + i * 80}"${pick === i ? ' data-tone="acid"' : ''} aria-labelledby="o-${i}">
      <p class="kind">${o.blocked ? 'Not possible' : r.suggested === i ? 'Best match' : 'Also possible'}</p>
      <h2 id="o-${i}">${esc(o.title)}</h2><p>${esc(o.partner)}</p>
      ${o.blocked
        ? `<p>${esc(o.blocked)}</p>`
        : `<p><b>${many(o.own.accounts, 'account')}</b> asked for it in your comments, on ${many(o.own.posts, 'post')}. ${num(o.external)} asked other creators.</p>
           ${o.own.example ? `<blockquote>${esc(o.own.example)}</blockquote>` : ''}
           <p class="quiet"><b>But</b> ${esc(o.caution.charAt(0).toLowerCase() + o.caution.slice(1))}</p>`}
      ${button(o.blocked ? 'Cannot be chosen' : pick === i ? 'Chosen' : 'Choose this', 'pick:' + i, { kind: 'chip', off: Boolean(o.blocked) || pending, more: ` aria-pressed="${pick === i}"` })}
    </article>`).join('')}
    <section class="sign" data-glass="wide" data-late="330">
      <label class="check"><input type="checkbox" id="signed" data-key="signed"${reviewed ? ' checked' : ''}${pick === null || pending ? ' disabled' : ''}><span>We checked the filters, the replies and this choice together.${pick === null ? '<small class="review-hint">Choose an available idea to confirm your review.</small>' : ''}</span></label>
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
          <li>${many(o.own.accounts, 'account')} asked for it in the comments, on ${many(o.own.posts, 'post')}.</li>
          <li>About ${num(Math.round(b.rate))} responses on each post${r.score == null ? '. It is too early to compare months.' : `, and ${num(Math.round(a.rate))} the month before (${pct(r.filteredGrowth)}).`}</li>
          ${r.loyalty.returnRate == null ? '' : `<li>${num(r.loyalty.returning)} of ${num(r.loyalty.previous)} accounts that commented the month before came back.</li>`}
          <li>${many(o.external, 'account')} asked other creators for it${r.excludeGenerated ? ', not counting works disclosed as AI-generated' : ''}.</li></ul></section>
        <section><h2>Keep in mind</h2><ul><li>${esc(o.caution)}</li><li>${care(r.advice.caution)}</li><li>One person can have several accounts.</li></ul></section>
      </div>
      <footer>${esc(who.format)}. ${period(a)} and ${period(b)} 2026, comments from each post’s first seven days. This month ${num(b.filtered)} responses counted and ${num(b.removed)} did not. Copied adverts ${r.rules.promotion === 'keep' ? 'counted' : 'left out'}, shared wording ${r.rules.prompt === 'keep' ? 'counted' : 'left out'}.</footer>
    </article>
    <footer>${button('Change the choice', 'step:3', { kind: 'plain-button' })}${button((pending ? 'Checking' : 'Print or save PDF') + arrow, 'print', { off: pending })}</footer>
  </div>`
}

/* ---------------------------------------------------------------- dialogs */

const close = button('Close', 'close', { kind: 'plain-button' })
export const help = (hasReport = true) => `${close}<h2 id="info-title">How it works</h2>
  <p><b>My space</b> keeps each account, format and distribution separate. Your analysis is private. Preview a filter change before saving it. A fictional example never becomes your career history.</p>
  <p>The FAITH index compares reviewed responses per post with your earlier rate. An index of 100 means no change. Each responding account counts once per post in its first seven days. Criticism counts too.</p>
  <p>Source-marked automatic replies stay out. You decide how to treat repeated wording. A file with explicit AI assistance labels gives a second reading. FAITH cannot tell who wrote an unmarked reply.</p>
  <p><b>Creators → Member islands</b> shows up to 12 listed profiles at a time. Filter by platform or genre. Sharing a profile and sharing a post are separate choices.</p>
  <p>The 20 example creators and their replies are fictional. Post text, likes and star reviews in the examples are scripted. Analytical figures come from their event logs.</p>
  ${hasReport ? '<p>notOcto is a separate historical YouTube snapshot, shown with permission. Its first-week response score is unavailable.</p>' : ''}
  <p><b>Islands</b> opens the original 3D map. Scroll, pinch or press + and − to zoom. Drag to look around. The figures are rounded groups. Read the tables for exact counts. Press / to search.</p>
  <p>A review of an example lasts until you leave that creator. A photo you add stays in this browser. Use your own, or one you may use.</p>
  <h3>Pictures</h3>
  <p>Member islands are built from shapes on this device. The original map uses CC0 artworks from the Cleveland Museum of Art. See the art credits in the project files.</p>`

/**
 * The parts of the exploratory Potential score, for the case without viewer counts (see
 * docs/creator-tools.md). The score itself always comes from the server.
 */
export function potentialParts(p) {
  if (p?.potential == null || p.loyalty == null || p.index == null || p.viewerLoyalty != null) return null
  const change = Math.min(100, p.index / 2)
  return { back: p.loyalty, change, total: p.loyalty * 0.7 + change * 0.3 }
}

function potential(p) {
  if (!p) return ''
  const parts = potentialParts(p)
  return `<h3>Potential, the score out of 100</h3>
    ${p.potential == null ? '<p>It needs a comparison of two months and at least 20 accounts that responded in the first one. This creator does not have both yet.</p>'
    : parts ? `<table class="parts"><thead><tr><th scope="col">Part</th><th scope="col">Points</th></tr></thead><tbody>
      <tr><th scope="row">Accounts that came back<small>${num(p.returning)} of ${num(p.prior.responders)} is ${num(parts.back)}%. Each percent gives 0.7 points, up to 70.</small></th><td>${num(parts.back * 0.7)}</td></tr>
      <tr><th scope="row">Change in responses per post<small>The FAITH index is ${num(p.index)}. Each index point gives 0.15 points, up to 30 from an index of 200.</small></th><td>${num(parts.change * 0.3)}</td></tr>
      <tr><th scope="row">Potential<small>Rounded once, from the exact parts.</small></th><td>${num(p.potential)}</td></tr></tbody></table>
    <p>The same rate as the month before gives 15 points. So a creator can have points when nobody came back.</p>` : ''}
    <p>It is an exploratory score. It does not predict sales, bookings or growth, and it does not change the FAITH index.</p>`
}

// The engine calls this step Potential as well. Here that word means the score out of 100.
const STEP_NAMES = { Potential: 'FAITH index' }

export function formula(r) {
  const row = (s, name) => `<tr><th scope="row">${name}<small>${period(s)}</small></th><td>${s.posts}</td><td>${num(s.observed)}</td><td>${num(s.removed)}</td><td>${num(s.filtered)}</td><td>${num(s.rate)}</td></tr>`
  return `${close}<h2 id="info-title">How we count</h2>
    ${r.score == null ? `<p>${early(r)}</p>` : `<p class="sum">${num(r.prior.rate)} → ${num(r.current.rate)} responses per post = <b>${pct(r.filteredGrowth)}</b></p>`}
    <p>We count eligible responses from each post’s first seven days before and after the filters. Each responding account counts once per post.</p>
    <div class="scroll" tabindex="0" role="region" aria-label="Counts for both periods"><table><thead><tr><th scope="col">2026</th><th scope="col">Posts</th><th scope="col">Observed pairs</th><th scope="col">Set aside</th><th scope="col">Counted</th><th scope="col">Per post</th></tr></thead><tbody>${row(r.prior, 'Month before')}${row(r.current, 'This month')}</tbody></table></div>
    <p>A month here is 28 days. We compare two months when both have at least five posts and the first has at least 20 counted responses.${r.score == null ? '' : ` The FAITH index is the same result written another way: the month before is 100, so this month is ${num(r.score)}.`}</p>
    <p>Likes in example posts are scripted and have no effect on the index.</p>
    ${potential(r.phase3)}
    <h3>Every step, for the curious</h3>
    ${r.debug.map(d => `<details><summary>${esc(STEP_NAMES[d.name] ?? d.name)}</summary><ol>${d.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></details>`).join('')}`
}
