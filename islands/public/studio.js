import * as collab from './collab.js'
import { reduceTopics } from './topic-activity.js'
import { arrow, button, esc, many, num } from './views.js'

/**
 * Creator tools: topics, the prepared island, Collab and settings, all private to the owner.
 * Markup and request bodies only. Every figure comes from /api/studio, see PHASE-3.md. A value
 * that is null is unknown, and is never written as zero.
 */

export const SECTIONS = { topics: 'Topics', island: 'Island', collab: 'Collab', settings: 'Settings' }
export const blank = () => ({ data: null, collab: null, error: null, busy: false, topic: null, typed: {} })
const KINDS = { creator: ['Creator', 'You publish your own work.'], artist: ['Artist', 'Adds a private Scout score, when there is enough evidence.'], brand: ['Brand', 'You look for creators to work with. No audience data is needed.'] }

const signed = (n, unit = '') => n == null ? 'Unknown' : (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n)) + unit
// A small change is not the same as none, so it is never rounded to 0% or to 100%.
const pct = n => n && Math.abs(n) < 0.05 ? (n > 0 ? '+' : '−') + '&lt;0.1%' : signed(n, '%')
const rate = n => n > 0 && n < 0.05 ? '&lt;0.1%' : n < 100 && n >= 99.95 ? '&gt;99.9%' : num(n) + '%'
const count = n => (n == null ? 'Unknown' : num(n))
const average = n => n > 0 && n < 0.05 ? '&lt;0.1' : num(n)
const indexLabel = n => n !== 100 && num(n) === '100' ? (n > 100 ? '&gt;100' : '&lt;100') : average(n)
const per = p => (p.views == null || !p.posts ? null : p.views / p.posts)
const chip = (label, action, kind = 'chip', off = false) => button(label, 'tools:' + action, { kind, off })
const problem = '<p class="problem" role="alert"></p>'
const day = (start, plus) => new Date(Date.parse(start) + plus * 86400000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const panel = (title, body, cls = '') => `<section class="space-panel lens ${cls}"><h2>${title}</h2>${body}</section>`

/** The way in from My space, beside the owner's name. A finished island comes first. */
export function entry(s) {
  const ready = s.home.islandUnread
  return `${ready ? '<p class="ready-note"><i aria-hidden="true"></i>Your prepared island is ready.</p>' : ''}
    <a class="${s.home.accounts.length ? 'main' : 'chip'}" href="#studio${ready ? '/island' : ''}" data-key="open-tools">${ready ? 'See my prepared island' : 'Open creator tools'}${s.home.accounts.length ? arrow : ''}</a>`
}

const ABOUT = {
  topics: 'Which topics grow, who comes back, a diagnosis of your views and a Potential score.',
  island: 'Prepare an island from your craft and your topics.',
  collab: 'Find a partner, write to each other and compare the results.',
  settings: 'Creator, artist or brand. Artists also get a private Scout score.',
}
/** What is inside, with a link to each part. It names the tools and never shows a result. */
export const overview = () => `<nav class="space-panel lens tools-entry" aria-labelledby="tools-title">
    <h2 id="tools-title">Creator tools</h2>
    <ul>${Object.entries(SECTIONS).map(([id, name]) => `<li><a href="#studio${id === 'topics' ? '' : '/' + id}" data-key="to-${id}"><b>${name}</b><span>${ABOUT[id]}</span></a></li>`).join('')}</ul>
  </nav>`

/* ---------------------------------------------------------------- topics */

const SOURCES = { example: 'Fictional example', import: 'Your topic file', series: 'From your saved activity' }
const label = d => (d.fictional && d.source !== 'example' ? 'Fictional · ' : '') + (SOURCES[d.source] ?? esc(d.source))
const TRENDS = { rising: 'Rising', falling: 'Falling', steady: 'Steady', unknown: 'Too early to say' }
const trend = t => TRENDS[t.trend ?? 'unknown'] ?? t.trend

/** Earlier and current on one scale. Both values stand beside their bar. */
function bars(title, a, b, unit) {
  if (a == null && b == null) return ''
  const top = Math.max(1, a ?? 0, b ?? 0)
  return `<div class="response-bars tool-bars"><b>${title}</b>${[['Earlier', a], ['Current', b]].map(([name, n]) => `<div>${name}<span>${n == null ? 'Unknown' : `${average(n)} ${unit}`}</span></div>
    <div class="rate-track" aria-hidden="true">${n == null ? '' : `<b style="width:${(100 * n) / top}%"></b>`}</div>`).join('')}</div>`
}

const cameBack = (title, share, some, all, what) => `<div class="came-back"><p>${share == null ? `<b>Unknown</b> how many ${title}` : `<b>${rate(share)}</b> of ${title}`}</p>
  ${share == null ? '' : `<div class="share-track" aria-hidden="true"><i style="width:${Math.min(100, Math.max(0, share))}%"></i></div>`}
  <p class="quiet">${some == null || all == null ? `The number of ${what} was not supplied.` : `${num(some)} of ${num(all)} ${what} from the earlier period.`}</p></div>`

const BASIS = { experiment: 'From an experiment you ran', platform: 'From platform data you supplied' }
function diagnosis(t) {
  const d = t.diagnosis
  const known = d && (d.added != null || d.lost != null)
  if (!known) return panel('AI and your views', `<p><b>Unknown</b></p>
    <p class="quiet">No estimate was supplied. FAITH does not guess it from style, repeated wording or sudden jumps. Unknown does not mean zero.</p>`)
  const row = (name, n, text = signed(n)) => `<div><dt>${name}</dt><dd>${text}</dd></div>`
  const lost = d.lost == null ? 'Unknown' : d.lost ? '−' + num(d.lost) : '0'
  // Test groups show how two groups differ, not which views came from AI.
  const c = t.comparison
  if (c) return panel('Your AI test', `<dl class="tool-list">
      ${row('Where the AI group had more views', d.added)}${row('Where the AI group had fewer views', d.lost, lost)}
      ${row('Difference', d.net)}${row('Views if the AI group had matched the other', null, count(d.adjusted))}</dl>
    <p class="quiet">${num(c.segments)} ${c.segments === 1 ? 'comparison' : 'comparisons'} of two equal groups, with ${num(c.coveredViews)} of ${num(t.current.views)} views. ${c.sensitive ? 'Leaving one out changes the direction, so this does not settle it. ' : ''}You supplied these numbers. They do not show which single views came from AI.</p>`)
  return panel('AI and your views', `<dl class="tool-list">
      ${row('Views added by AI activity', d.added)}${row('Views lost to AI activity', d.lost, lost)}
      ${row('Net effect', d.net)}${row('Views without this effect', null, count(d.adjusted))}</dl>
    <p class="quiet">${BASIS[t.current.basis] ?? 'Basis not stated'}. These are your own estimates for the current period. FAITH has not verified them.</p>`)
}

const ROWS = { posts: 'Posts', views: 'First-week views', viewers: 'Viewers', responses: 'Responses', responders: 'Accounts that responded', supporters: 'Accounts that gave support' }
const counts = t => `<details><summary>All counts</summary><table><thead><tr><th scope="col">In each post’s first week</th><th scope="col">Earlier</th><th scope="col">Current</th></tr></thead><tbody>
  ${Object.entries(ROWS).map(([key, name]) => `<tr><th scope="row">${name}</th><td>${count(t.prior[key])}</td><td>${count(t.current[key])}</td></tr>`).join('')}</tbody></table>
  <p class="quiet">A response is one account on one post. Support is a documented action, such as buying a ticket.</p></details>`

const gauge = (name, n, text) => `<div class="gauge"><h3>${name}</h3><p><b>${n == null ? '—' : num(n)}</b>${n == null ? '' : '<span>of 100</span>'}</p>
  ${n == null ? '' : `<div class="share-track" aria-hidden="true"><i style="width:${Math.min(100, Math.max(0, n))}%"></i></div>`}<p class="quiet">${text}</p></div>`

function detail(t, d) {
  const [before, now] = [per(t.prior), per(t.current)]
  return `<div class="topic-detail">
    <section class="space-panel space-score">
      <p class="source-label">${label(d)}</p>
      <h2 tabindex="-1" id="topic-title">${esc(t.name)}</h2>
      ${t.viewGrowth == null ? '<p class="topic-lead">Too early to compare</p>' : `<b class="space-number">${pct(t.viewGrowth)}</b>`}
      <p><b>${esc(trend(t))}</b> · first-week views per post</p>
      ${bars('Views per post', before, now, 'views')}
    </section>
    ${panel('Responses per post', t.index == null ? '<p><b>Not enough history to compare.</b></p>' : `<p><b>Index ${indexLabel(t.index)}</b> · ${pct(t.growth)}. The earlier rate is 100.</p>
      ${bars('Responses per post', t.prior.responses == null || !t.prior.posts ? null : t.prior.responses / t.prior.posts, t.current.responses == null || !t.current.posts ? null : t.current.responses / t.current.posts, 'responses')}`)}
    ${panel('Who came back', cameBack('accounts that responded did so again', t.loyalty, t.returning, t.prior.responders, 'accounts') + cameBack('viewers watched again', t.viewerLoyalty, t.returningViewers, t.prior.viewers, 'viewers')
      + '<p class="quiet">These are two separate counts. One cannot be worked out from the other.</p>')}
    ${diagnosis(t)}
    <section class="space-panel lens span"><h2>Worth exploring</h2><div class="gauges">
      ${gauge('Potential', t.potential, t.potential == null ? 'Not enough evidence yet.' : `Combines accounts that came back${t.viewerLoyalty != null && t.prior.viewers >= 20 ? ', viewers who came back' : ''} and the change in responses.`)}
      ${d.kind === 'artist' ? gauge('Scout', t.scout, t.scout == null ? 'Needs more history and evidence of support.' : 'Mostly accounts that came back, then support and growth. Only you can see it.') : ''}</div>
      <p class="quiet">These scores are exploratory. They do not predict a booking, a sale or a placement.</p>
      ${t.notes?.length ? `<ul class="file-rules">${t.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
      ${counts(t)}
    </section>
  </div>`
}

/** The chosen topic, or else the one whose views per post grew the most. */
export const chosen = s => {
  const { topics = [], leader } = s.tools.data.report ?? {}
  return topics.find(t => t.name === s.tools.topic) ?? topics.find(t => t.name === leader) ?? topics[0]
}

function topics(s) {
  const { data: d, busy } = s.tools
  const list = d.report?.topics ?? []
  if (!d.primary) return `<section class="space-panel lens blank-space"><h2>Add an account first</h2><p>Topics belong to one account and format. Add it in My space, then come back.</p><a class="chip" href="#me">Open My space</a></section>`
  const own = ['example', 'import'].includes(d.source)
  const bar = `<div class="space-line">${chip(own ? 'Replace topics' : 'Add topics', 'dialog:evidence', list.length ? 'chip' : 'main', busy)}${own ? chip('Clear topics', 'dialog:clear', 'plain-button', busy) : ''}</div>`
  if (!list.length) return `<section class="space-panel lens blank-space"><h2>Which of your topics is growing?</h2>
    <p>Compare two periods of 28 days, topic by topic. Try a fictional example, or add the totals for your own topics.</p>${bar}</section>`
  const t = chosen(s)
  const top = Math.max(1, ...list.map(x => per(x.current) ?? 0))
  return `<div class="channel-layout tool-layout">
    <section class="space-panel lens topic-list"><h2>Your topics</h2>
      <p class="quiet">${day(d.start, 0)} to ${day(d.start, 27)}, then ${day(d.start, 28)} to ${day(d.start, 55)}</p>
      <div role="group" aria-label="Topics">${list.map((x, i) => `<button type="button" class="account-tab" data-do="tools:topic:${i}" data-key="topic-${i}" aria-pressed="${x === t}">
        <b>${esc(x.name)}${x.name === d.report.leader && list.length > 1 ? '<em>Fastest growing</em>' : ''}</b><span>${esc(trend(x))}${x.viewGrowth == null ? '' : ' · ' + pct(x.viewGrowth)}</span>
        <i class="topic-size" aria-hidden="true" style="width:${(100 * (per(x.current) ?? 0)) / top}%"></i></button>`).join('')}</div>
      ${list.length > 1 ? '<p class="quiet">The bars show current views per post.</p>' : ''}${bar}
    </section>
    ${detail(t, d)}
  </div>`
}

/* ---------------------------------------------------------------- island */

const STATES = {
  queued: ['Waiting to start', 'Your request is saved. You can leave this page and come back.'],
  preparing: ['Preparing your island', 'You can leave this page and come back.'],
  cancelled: ['Preparation cancelled', 'You still have your instant island.'],
  failed: ['Preparation did not finish', 'You still have your instant island. You can try again.'],
}
export const waiting = job => ['queued', 'preparing'].includes(job?.state)
/** The design on the turntable of this page. */
export const design = s => (s.tools.data?.job?.state === 'ready' && s.tools.data.job.island) || s.home.island

function island(s, portrait) {
  const { data: d, busy } = s.tools
  const job = d.job
  const ready = job?.state === 'ready' && job.island
  const [title, text] = ready ? ['Your island is ready', `It follows your craft, your genres and the topic that grew the most, if there is one.${s.home.listed ? ' Members see this design too.' : ''}`]
    : STATES[job?.state] ?? ['Prepare your island', `This is your instant island. The prepared one also looks at the topic that grew the most.${s.home.listed ? ' Members will see it when it is ready.' : ''}`]
  return `<section class="space-panel hero-space lens">
    <div class="space-cap">
      <p class="space-tag">${ready ? 'Prepared design' : 'Current island'}${job?.fictional ? ' · fictional data' : ''}</p>
      <h2 class="cap-title">${title}</h2>
      ${waiting(job) ? `<p class="working" role="status"><i></i><i></i><i></i><span class="sr">In progress</span></p>` : ''}
      <p>${text}</p>
      ${ready && job.path?.length ? `<div><h3>How it was chosen</h3><ol class="genre-path">${job.path.map(p => `<li>${esc(p)}</li>`).join('')}</ol></div>` : ''}
      <div class="space-line">${waiting(job) ? chip('Cancel', 'send:cancel', 'chip', busy)
        : ready ? (job.unread ? chip('Got it', 'send:dismiss', 'chip', busy) : '')
          : chip((job ? 'Try again' : 'Prepare my island') + arrow, 'send:prepare', 'main', busy)}
        <a class="plain-button" href="#me">Change look in My space</a></div>
      ${ready ? '<p class="quiet">If you change your profile, accounts, look or topics, you get an instant island again and can prepare a new one.</p>' : ''}
      <p class="quiet">This runs on this server from fixed design rules. No outside service sees your profile.</p>
    </div>
    ${portrait}
  </section>`
}

/* ---------------------------------------------------------------- settings */

const typed = (s, key, values) => ({ ...values, ...s.tools.typed[key] })

function settings(s) {
  const { data: d } = s.tools
  const { home } = s
  const f = typed(s, 'settings', { kind: d.kind, interests: d.interests.join(', '), collab: d.collab })
  return `<section class="space-panel lens tool-settings"><h2>About you</h2>
    <form class="space-form" data-tools="settings" data-typed="settings">
      <fieldset class="kinds"><legend>I use FAITH as</legend>${Object.entries(KINDS).map(([id, [name, text]]) => `<label><input type="radio" name="kind" value="${id}" data-key="kind-${id}"${f.kind === id ? ' checked' : ''}${d.collab ? ' disabled' : ''}><span><b>${name}</b>${text}</span></label>`).join('')}</fieldset>
      ${d.collab ? '<p class="quiet">To change this, or your primary account, turn off Collab first.</p>' : ''}
      <div class="field-row"><label for="interests">Interests, separated by commas</label>
        <input id="interests" name="interests" data-key="interests" maxlength="280" autocomplete="off" value="${esc(f.interests)}" placeholder="Printmaking, jazz, street food" aria-describedby="interests-note"></div>
      <p class="quiet" id="interests-note">Up to eight. A match sees only the interests you both have. A brand can also be matched by them.</p>
      <div class="collab-choice"><label class="check"><input type="checkbox" name="collab" data-key="collab"${f.collab ? ' checked' : ''}${home.listed || d.collab ? '' : ' disabled'} aria-describedby="collab-note"><span>Match me with other listed members</span></label>
        <div id="collab-note" class="quiet">${home.listed || d.collab
          ? '<p>FAITH uses your topic results to order matches. Others see your name, whether you are a creator, artist or brand, the shared topic and your common interests. They never see your results.</p>'
          : '<p>Only listed members can be matched. List your island in <a href="#me">My space</a> first.</p>'}</div></div>
      ${problem}<button class="main" type="submit" data-key="save-settings">Save settings${arrow}</button>
    </form></section>`
}

/* ---------------------------------------------------------------- page */

/** Results and topics belong to the primary account, so it can be changed here. */
function account(s) {
  const { accounts, primary } = s.home
  const name = a => [a.platform, a.handle, a.format, a.distribution].map(esc).join(' · ')
  if (!accounts.length) return ''
  // Matches rest on this account, so it stays the same while Collab is on.
  if (accounts.length === 1 || s.tools.data?.collab) return `<p class="tool-account">${name(accounts.find(a => a.id === primary) ?? accounts[0])}</p>`
  return `<form class="tool-account" data-tools="primary"><label for="tool-primary">Primary account</label>
    <select id="tool-primary" name="id" data-key="tool-primary">${accounts.map(a => `<option value="${esc(a.id)}"${a.id === primary ? ' selected' : ''}>${name(a)}</option>`).join('')}</select>
    <button type="submit" class="chip" data-key="use-primary">Use</button></form>`
}

export function page(s, portrait = '') {
  const { data, error } = s.tools
  if (!s.home.profile) return `<div class="private-home"><section class="space-panel lens blank-space"><h1 tabindex="-1">Creator tools</h1><p>Set up your profile in My space first. It asks for your permission to process what you add.</p><a class="main" href="#me">Open My space${arrow}</a></section></div>`
  const unread = data?.job?.unread
  const asks = collab.open(s.tools.collab)
  const note = { island: unread && 'ready', collab: asks && many(asks, 'new invitation') }
  const head = `<header class="space-panel lens tool-head">
    <div class="space-line"><h1 tabindex="-1">Creator tools<span class="sr">, ${SECTIONS[s.tool]}</span></h1>${account(s)}</div>
    <nav class="tool-menu" aria-label="Creator tools"><ul>${Object.entries(SECTIONS).map(([id, name]) => `<li><a href="#studio${id === 'topics' ? '' : '/' + id}" data-key="tool-${id}"${s.tool === id ? ' aria-current="page"' : ''}>${name}${note[id] ? `<i aria-hidden="true"></i><span class="sr">, ${note[id]}</span>` : ''}</a></li>`).join('')}</ul></nav>
  </header>`
  const alert = error ? `<section class="space-panel lens tool-error" role="alert"><p>${esc(error)}</p>${chip('Load again', 'refresh')}</section>` : ''
  if (!data) return `<div class="private-home creator-tools">${head}${alert || '<section class="space-panel lens"><p role="status">Opening your tools…</p></section>'}</div>`
  const notice = unread && s.tool !== 'island' ? `<section class="space-panel lens ready-line"><p class="ready-note" role="status"><i aria-hidden="true"></i>Your prepared island is ready.</p><div class="space-line"><a class="chip" href="#studio/island">See it</a>${chip('Dismiss', 'send:dismiss', 'plain-button', s.tools.busy)}</div></section>` : ''
  const body = { topics, island: () => island(s, portrait), collab: collab.view, settings }[s.tool](s)
  return `<div class="private-home creator-tools">${head}${alert}${notice}${body}</div>`
}

/* ---------------------------------------------------------------- dialogs */

export const pane = (title, content) => `<div class="space-dialog">${button('Close', 'close', { kind: 'plain-button' })}<h2 id="info-title">${title}</h2>${content}</div>`
export const ask = (action, text, label, more = '') => `<form class="space-form" data-tools="${action}">${more}<p>${text}</p>${problem}<button class="main" type="submit">${label}</button>${button('Cancel', 'close', { kind: 'plain-button' })}</form>`

export function dialog(s, name, id) {
  const own = ['example', 'import'].includes(s.tools.data.source)
  const replaces = own ? '<p class="replace-warning">This replaces the topics you have now.</p>' : ''
  if (name === 'clear') return pane('Clear topics?', ask('clear', 'Your topic totals and their results are deleted. The activity in My space stays.', 'Clear topics'))
  if (name === 'stop') return pane('Stop Collab?', ask('stop', 'Your matches, conversations and partnership reviews are deleted for you and for the other side. This cannot be undone.', 'Stop and delete'))
  if (name === 'evidence') return pane('Add topics', `${replaces}<div class="activity-options">
    <details open><summary>Try a fictional example</summary>${ask('example', 'See how topics, loyalty and diagnosis work. The figures are invented and are always marked as fictional.', 'Use the example')}</details>
    <details><summary>Use my own file</summary><form class="space-form" data-tools="import">
      <p>Choose one of two kinds of file. Your browser checks it first, and only totals per topic are sent.</p>
      <ul class="file-rules"><li><b>Totals.</b> The numbers for each topic, already added up. Leave a number as null if you do not know it. <a href="/api/studio/example" download="faith-topics-example.json">Download the totals template</a></li>
        <li><b>Posts and replies.</b> Your browser adds them up, and the posts, the text and the labels stay on this device. <a href="/topic-example.json" download="faith-posts-example.json">Download the posts template</a></li></ul>
      <p class="quiet">Both need two periods of 28 days, one after the other, with one topic for each post and its first seven days. Up to 2 MiB, without names or handles.</p>
      <input type="file" name="evidence" accept=".json,application/json" aria-label="Topic file" required>
      <label class="check"><input type="checkbox" name="complete" required><span>I may use these totals, and they cover every post and its first seven days.</span></label>
      ${problem}<button class="main" type="submit">Add my topics</button></form></details></div>`)
  return collab.dialog(s, name, id)
}

/* ---------------------------------------------------------------- requests */

const amount = n => n === null || (Number.isSafeInteger(n) && n >= 0 && n <= 1e12)
const flag = v => typeof v === 'boolean'
const list = v => Array.isArray(v) && v.length > 0 && v.length <= 8
const part = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v)
const title = v => typeof v === 'string' && v.normalize('NFKC').trim().replace(/ +/g, ' ').length <= 48 && !/[\p{C}<>]/u.test(v)
const date = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v)
const basis = v => [null, 'platform', 'experiment'].includes(v)
const TOP = { start: date, fictional: flag, topics: list }
const TOPIC = { name: title, prior: part, current: part, returning: amount, returningViewers: amount }
const PERIOD = { posts: amount, views: amount, viewers: amount, responses: amount, responders: amount, supporters: amount, aiAdded: amount, aiLost: amount, basis, split: part }
const SPLIT = { randomized: flag, disjoint: flag, segments: list }
const SEGMENT = { slotsPerArm: amount, withAI: amount, control: amount }
const OPTIONAL = ['returningViewers', 'basis', 'split']
/**
 * Posts and replies are added up here, in the browser. Totals stay on this device too, unless every
 * field is in the template and holds the kind of value it should. Anything else may be private text.
 */
export function evidence(text, reduce = reduceTopics) {
  let data
  try { data = JSON.parse(text) } catch { throw new Error('This file is not valid JSON. Nothing was sent.') }
  const check = (value, fields) => {
    if (!part(value)) throw new Error('This file does not follow the template. Nothing was sent.')
    const other = Object.keys(value).find(k => !Object.hasOwn(fields, k))
    if (other !== undefined) throw new Error(`The template has no field called “${other.slice(0, 40)}”. Nothing was sent.`)
    for (const [key, fits] of Object.entries(fields)) {
      if (!Object.hasOwn(value, key) ? !OPTIONAL.includes(key) : !fits(value[key])) throw new Error(`Check “${key}” against the template. Nothing was sent.`)
    }
  }
  if (Array.isArray(data?.posts)) data = reduce(data)
  check(data, TOP)
  for (const topic of data.topics) {
    check(topic, TOPIC)
    for (const period of [topic.prior, topic.current]) {
      check(period, PERIOD)
      if (!period.split) continue
      check(period.split, SPLIT)
      for (const segment of period.split.segments) check(segment, SEGMENT)
    }
  }
  return data
}

export function interests(text) {
  const seen = new Map()
  for (const word of text.split(',').map(w => w.trim()).filter(Boolean)) if (!seen.has(word.toLowerCase())) seen.set(word.toLowerCase(), word)
  const list = [...seen.values()]
  if (list.length > 8) throw new Error('Use up to eight interests.')
  if (list.some(w => [...w].length > 32)) throw new Error('Keep each interest to 32 characters.')
  return list
}

const settled = s => ({ kind: s.tools.data.kind, interests: s.tools.data.interests, collab: s.tools.data.collab })
/** What a form sends, and where. The revision is added by app.js. */
export async function submission(form, s) {
  const action = form.dataset.tools
  const input = Object.fromEntries(new FormData(form))
  const studio = body => ({ path: '/api/studio', body })
  if (action === 'primary') return { path: '/api/workspace', body: { action: 'primary', id: input.id } }
  if (action === 'settings' || action === 'stop') {
    const from = action === 'stop' ? s.tools.typed.settings ?? settled(s) : input
    const list = Array.isArray(from.interests) ? from.interests : interests(from.interests)
    return studio({ action: 'settings', kind: from.kind ?? s.tools.data.kind, interests: list, collab: action === 'settings' && Boolean(input.collab) })
  }
  if (['example', 'clear'].includes(action)) return studio({ action })
  if (action === 'import') {
    if (!input.evidence?.size) throw new Error('Choose a file first.')
    if (input.evidence.size > 2097152) throw new Error('Use a file of up to 2 MiB. Nothing was sent.')
    return studio({ action: 'import', complete: Boolean(input.complete), evidence: evidence(await input.evidence.text()) })
  }
  return { path: '/api/collab', body: collab.submission(action, form, input) }
}
