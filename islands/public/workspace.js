import { localActivity } from './local-activity.js'
import { entry, overview } from './studio.js'
import { esc, num, many, button, arrow } from './views.js'

const pct = n => n == null ? 'Unavailable' : (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n)) + '%'
const chip = (title, action, kind = 'chip') => button(title, action, { kind })
const link = (title, action) => chip(title, action, 'plain-button')
const field = (name, title, max, value = '', placeholder = '', extra = 'required') => `<div class="field-row">
  <label for="own-${name}">${title}</label>
  <input id="own-${name}" name="${name}" maxlength="${max}" placeholder="${esc(placeholder)}" value="${esc(value)}" ${extra}>
</div>`
const check = (name, title) => `<label class="check"><input type="checkbox" name="${name}" required><span>${title}</span></label>`
const submit = (label, key = '') => `<p class="problem" role="alert"></p><button class="main" type="submit"${key && ` data-key="${key}"`}>${label}${arrow}</button>`
const pane = (title, content) => `<div class="space-dialog">
  ${link('Close','close')}<h2 id="info-title">${title}</h2>${content}
</div>`
const who = p => [p.platform, p.handle, p.format, p.distribution].map(esc).join(' · ')
const source = (home, p) => {
  if (p.source === 'sample') return 'Fictional example · ' + (home.samples.find(s => s.id === p.sample)?.name ?? p.sample)
  if (p.source === 'local') return p.fictional ? 'Fictional reply file' : 'Counts from your reply file'
  return { empty: 'No activity yet', summary: 'Your own counts', fictional: 'Fictional file' }[p.source]
}

function setupForm(profile) {
  return `<form class="space-form" data-space="setup">
    ${field('name', 'Display name', 48, profile?.name, 'Your name or studio')}
    ${field('craft', 'Your craft', 64, profile?.craft, 'Illustrator, baker, DJ…')}
    ${field('goal', 'Your goal (optional)', 180, profile?.goal, 'Host a workshop', '')}
    ${check('consent','I allow FAITH to store my profile and analyse the activity I add on this server. I can withdraw permission and erase it in My space.')}
    ${submit(profile ? 'Save profile' : 'Create my island')}
  </form>`
}

function providers(rows) {
  return `<aside class="space-panel sources lens">
    <h2>Platform access</h2>
    <ul>${rows.map(p => `<li><b>${esc(p.platform)}</b><span>${p.configured ? 'Configured · offline' : 'Offline'}</span></li>`).join('')}</ul>
    <p class="quiet">Settings are checked locally. No connection is active and no account data is fetched.</p>
  </aside>`
}

function start(home) {
  return `<div class="private-home opening">
    <div class="space-lead">
      <h1 class="pitch" tabindex="-1"><span>Your work.</span><span>Your island.</span></h1>
      <p class="intro-text">Group your accounts, see how responses change and decide what to try next. Your analysis stays private.</p>
      <a class="chip" href="#list">Browse creators instead</a>
      ${providers(home.providers)}
    </div>
    <section class="space-panel lens">
      <h2>Creator setup</h2>
      <p>Start with your craft. Your island is private until you choose to list it.</p>
      ${setupForm(null)}
      <div class="unlocks"><b>This also opens your creator tools.</b> See which topics grow and who comes back, prepare an island and find partners. Nothing is analysed until you add your activity.</div>
    </section>
  </div>`
}

function addAccount(home) {
  return pane('Add an account', `<form class="space-form" data-space="add">
    <p>Each account, format and distribution gets its own comparison. No sign-in or connection to a platform is required.</p>
    <div class="pair-fields">
      ${field('platform','Platform',32,'','YouTube','list="platforms" required')}
      <datalist id="platforms">${home.providers.map(p => `<option value="${esc(p.platform)}"></option>`).join('')}</datalist>
      ${field('handle','Account handle',64,'','@studio')}
      ${field('format','Format',32,'','Shorts, Reels, posts…')}
      <div class="field-row"><label for="distribution">Distribution</label><select name="distribution" id="distribution"><option value="organic">Organic</option><option value="paid">Paid</option></select></div>
    </div>
    ${field('genres','Genres, separated by commas',270,'','Illustration, printmaking')}
    ${home.listed ? '<p>Your listed profile will show the platform and genres. Your handle stays private.</p>' : ''}
    ${submit('Add account')}
  </form>`)
}

const labelKey = handle => handle.trim().normalize('NFKC').toLowerCase().replace(/^@/,'')
const renamed = (before,after) => labelKey(before) !== labelKey(after)
const topics = text => text.split(',').map(g=>g.trim()).filter(Boolean)

/** Reconfirm a rename if its text changes after the owner ticked the box. */
export function editHandle(input) {
  const consent = input.form.elements.namedItem('sameAccount')
  const needed = input.value.trim() && renamed(input.defaultValue,input.value)
  consent.checked = false
  consent.disabled = !needed
  consent.closest('label').hidden = !needed
}

function editAccount(home, account) {
  const context = [account.platform,account.format,account.distribution].map(esc).join(' · ')
  return pane('Edit account', `<form class="space-form" data-space="edit">
    <p><b>${context}</b></p>
    <p>Correct this account and keep its activity. For a different account, platform, format or distribution, choose Add account instead.</p>
    ${field('handle','Account handle',64,account.handle,'@studio','required spellcheck="false" autocapitalize="none"')}
    <label class="check" hidden><input type="checkbox" name="sameAccount" required disabled><span>This is the same account. Its activity belongs with this handle.</span></label>
    ${field('genres','Genres, separated by commas',270,account.genres.join(', '),'Illustration, printmaking')}
    <p class="quiet">${home.listed ? 'Members will see your updated genres. Your handle stays private.' : 'Your profile is private.'} Changing genres can change your island.</p>
    ${submit('Save changes')}
  </form>`)
}

function activity(home, account) {
  const prior = '5/4, 4/4, 5/4, 4/4, 6/4'
  const current = '7/6, 6/6, 6/6, 7/6, 6/6'
  const last = new Date(Date.now() - 63 * 86400000).toISOString().slice(0, 10)
  return pane('Add activity', `<p><b>${who(account)}</b></p>
    ${account.result ? '<p class="replace-warning">Saving new activity replaces the current report for this account.</p>' : ''}
    <div class="activity-options">
      <details open><summary>Try a fictional example</summary>
        <form class="space-form" data-space="sample">
          <p>Explore the filters with a fictional creator’s data. These figures never become your career history.</p>
          <div class="field-row"><label for="sample">Example</label><select name="sample" id="sample">
            ${home.samples.map(p => `<option value="${esc(p.id)}"${p.id === (account.sample ?? 'sorina') ? ' selected' : ''}>${esc(p.name)} · ${esc(p.platform)}</option>`).join('')}
          </select></div>${submit('Run example')}
        </form></details>
      <details><summary>Check my replies on this device</summary>
        <form data-space="local" class="space-form">
          <p>Your browser reads the file and applies the filters. Only the first day and the counts for each post are sent and saved. The reply text, labels and times never leave this device.</p>
          <ul class="file-rules">
            <li>Two consecutive 28-day periods, with every post you published in them, including posts with no replies.</li>
            <li>All replies from each post’s first seven days. The last post needs its seven days too.</li>
            <li>Made-up labels, such as reader-1, in place of names and handles. Use the same label for the same account, and “creator” for your own replies.</li>
          </ul>
          <a class="plain-button" href="/reply-example.json" download="faith-reply-example.json">Download a fictional example</a>
          <p class="quiet">Use it as the template for your own JSON file, up to 2 MiB. Set “fictional” to false for real replies.</p>
          <p class="quiet">Optional: add “disclosedAI”: true to a reply if its author or source said that AI helped to write it. Do not guess from the style. Who wrote the other replies stays unknown.</p>
          <a class="plain-button" href="/reply-disclosure-example.json" download="faith-reply-disclosure-example.json">Download a fictional example with marked replies</a>
          <input type="file" name="replies" accept=".json,application/json" aria-label="Reply file" required>
          ${check('complete','I have permission to use these replies, the file has no names or handles, and the first seven days are complete.')}
          ${submit('Count on this device')}
        </form></details>
      <details><summary>Enter my post counts</summary>
        <form data-space="summary" class="space-form">
          <p>Use two consecutive 28-day periods. For each post, count distinct responding accounts in its first 168 hours. Count one account once per post. Include posts with no replies as 0/0.</p>
          <p>Enter observed/reviewed pairs separated by commas. For example, 5/4 means five accounts replied and four remained after review. Only remove pairs with supported exclusions.</p>
          <div class="field-row"><label for="start-day">First day of earlier period (UTC)</label><input id="start-day" type="date" name="start" min="1970-01-01" max="${last}" required></div>
          ${field('prior','Earlier 28 days',6000,'',prior)}
          ${field('current','Next 28 days',6000,'',current)}
          ${check('complete','I have permission to use these comparable counts and have complete first-week coverage.')}
          ${submit('Calculate my index')}
        </form></details>
      <details><summary>Import a fictional event log</summary>
        <form data-space="import" class="space-form">
          <p>Choose an original JSON file from data/synthetic-creators/datasets or an edited fictional template. Limit 1 MiB. Keep real comments and personal exports out.</p>
          <input type="file" name="scenario" accept=".json,application/json" aria-label="Fictional JSON file" required>
          ${check('fictional','I confirm that every event in this file is fictional.')}
          ${submit('Run file')}
        </form></details>
    </div>`)
}

export function dialogue(home, account, action) {
  if (action === 'setup') return pane('Your profile', (home.listed ? '<p>Members can see your name and craft. Your goal stays private.</p>' : '') + setupForm(home.profile))
  if (action === 'add') return addAccount(home)
  if (action === 'edit') return editAccount(home, account)
  if (action === 'activity') return activity(home, account)
  const [title, body, label] = {
    revoke: ['Withdraw permission?', 'This erases your profile, island, accounts, activity, topics, follows, Forum posts, likes and reviews on this server. Collab conversations and partnership reviews are deleted for the other side too. You keep your sign-in. Private backups are separate.', 'Withdraw and erase'],
    remove: ['Remove account?', 'Remove this series and its report from your workspace. Other accounts stay in place.', 'Remove account'],
    clear: ['Clear activity?', 'Delete the saved input and calculation for this series. The account stays in place.', 'Clear activity'],
    visibility: home.listed
      ? ['Leave the directory?', 'Your card, incoming follows and shared posts and reviews will be removed. Collab turns off, and its conversations and partnership reviews are deleted for both sides. Private activity stays in My space.', 'Unlist my profile']
      : ['List my island?', 'Signed-in members will see your display name, craft, platforms, genres and island. These update when you edit them. Your goal, handles, activity and scores stay private.', 'List my island'],
  }[action]
  return pane(title, `<form class="space-form" data-space="${action}">
    ${['remove','clear'].includes(action) ? `<p><b>${who(account)}</b></p>` : ''}
    <p>${body}</p>${submit(label)}${link('Cancel','close')}</form>`)
}

function table(r) {
  const row = (title, key) => `<tr><th scope="row">${title}</th><td>${num(r.prior[key])}</td><td>${num(r.current[key])}</td></tr>`
  return `<table><thead><tr><th>Responses</th><th>Earlier</th><th>Current</th></tr></thead><tbody>
    ${row('Posts','posts')}${row('Observed','observed')}${row('Set aside','removed')}${row('Counted','filtered')}
    ${row('Counted per post','rate')}</tbody></table>`
}

function rates(r) {
  const max = Math.max(1, r.prior.observedRate, r.current.observedRate)
  return `<div class="response-bars"><b>Responses per post</b>${[r.prior, r.current].map((s, i) =>
    `<div>${i ? 'Current' : 'Earlier'}<span>${num(s.rate)} of ${num(s.observedRate)}</span></div>
    <div class="rate-track" aria-hidden="true"><i style="width:${100 * s.observedRate / max}%"></i><b style="width:${100 * s.rate / max}%"></b></div>`).join('')}
    <small>Counted / observed · same scale</small></div>`
}

const toggles = (inputs, note) => `<form class="space-form" data-space="review">
      ${inputs.map(([name,title,checked]) => `<label class="check"><input type="checkbox" name="${name}"${checked ? ' checked' : ''}><span>${title}</span></label>`).join('')}
      <p class="quiet">${note}</p>
      ${submit('Preview changes','preview-rules')}
    </form>`

/** Five groups that never overlap, so each account is counted once on each post. */
function reviewCounts(r) {
  const ads = r.rules.promotion === 'keep', wording = r.rules.prompt === 'keep'
  const groups = [
    ['At least one ordinary reply', true], ['Only automatic replies', false], ['Only repeated ads', ads],
    ['Only other shared wording', wording], ['Both kinds of repeats', ads || wording],
  ]
  return `<section class="space-panel lens">
    <h2>Review the filters</h2>
    ${toggles([['promotion','Set aside repeated ads',!ads], ['prompt','Set aside other repeated wording',!wording]],
      'Replies that your file marks as automatic are always set aside. Repeated wording may be a fan campaign. Changes apply to both periods.')}
  </section>
  <section class="space-panel lens">
    <h2>What the rules found</h2>
    <table class="buckets"><thead><tr><th scope="col">Accounts on a post, with</th><th scope="col">Earlier</th><th scope="col">Current</th></tr></thead><tbody>
      ${groups.map(([title, counted], i) => `<tr><th scope="row">${title}<small>${counted ? 'Counted' : 'Set aside'}</small></th><td>${num(r.prior.buckets[i])}</td><td>${num(r.current.buckets[i])}</td></tr>`).join('')}
    </tbody></table>
    <p class="quiet">An account with several replies on one post is in one row only. Repetition does not show who or what wrote a reply.</p>
  </section>`
}

/**
 * The same comparison without the replies that the file marks. The index above stays the result,
 * and a file without marks says nothing here.
 */
function disclosed(r) {
  const d = r.disclosureCheck
  if (!d) return ''
  const row = (title, key) => `<tr><th scope="row">${title}</th><td>${num(d.prior[key])}</td><td>${num(d.current[key])}</td></tr>`
  const result = d.score == null ? `<p><b>Index unavailable</b> · ${esc(d.reason)}</p>`
    : `<p><b>Index ${num(d.score)}</b> · ${pct(d.filteredGrowth)} in reviewed responses per post.</p>`
  return `<section class="space-panel lens span disclosed">
    <h2>Without replies marked as AI-assisted</h2>
    <div>${result}
      <p>${r.score == null ? 'The main index is unavailable, so there is nothing to compare this with.' : `The main index stays ${num(r.score)} under your usual filters.`}</p>
      ${d.directionChanged ? `<p><b>Direction changes</b> · ${pct(r.filteredGrowth)} with them, ${pct(d.filteredGrowth)} without.</p>` : ''}
      ${d.fragile ? '<p>Without these replies, the comparison depends on one post.</p>' : ''}
      <p class="quiet">Only replies that your file marks are set aside. Who wrote the others is unknown, so this is not the share of AI replies.</p></div>
    <table><thead><tr><th scope="col">Accounts on a post</th><th scope="col">Earlier</th><th scope="col">Current</th></tr></thead><tbody>
      ${row('With a marked reply','marked')}${row('No longer counted','removed')}${row('Still counted','filtered')}${row('Still counted per post','rate')}
    </tbody></table>
  </section>`
}

/** What counts alone can support, and what to measure next. */
const guide = (p, r) => `<section class="space-panel lens span">
    <h2>Before you act on this</h2>
    <p>${esc(r.guidance.caution)}</p>
    <p><b>Next</b> · ${esc(r.guidance.next)}</p>
    <p class="quiet">${p.source === 'summary'
      ? 'These are self-reported counts. They cannot establish automated replies, returning accounts, traffic anomalies or market demand.'
      : 'These counts cannot show returning accounts, unusual traffic or market demand.'}</p>
  </section>`

/** How the other choice about shared wording would read, when it matters to the conclusion. */
function otherWording(r) {
  const other = r.promptSensitivity
  if (!other) return ''
  const act = r.rules.prompt === 'keep' ? 'Setting shared wording aside' : 'Keeping shared wording'
  if (other.directionChanged) return `<p><b>Direction changes</b> · ${act} gives ${pct(other.filteredGrowth)}.</p>`
  if (r.score != null && other.score == null) return `<p><b>Baseline at risk</b> · ${act} leaves too little history to compare.</p>`
  if (r.score == null && other.score != null) return `<p><b>Depends on the rule</b> · ${act} gives ${pct(other.filteredGrowth)}.</p>`
  return ''
}

function review(r) {
  const inputs = [
    ['promotion','Set aside repeated ads',r.rules.promotion === 'exclude'],
    ['prompt','Set aside other repeated wording',r.rules.prompt === 'exclude'],
    ['generated','Hide disclosed AI-generated works in the market',r.excludeGenerated],
  ]
  const current = r.current
  const winner = r.suggested == null ? null : r.options[r.suggested]
  return `<section class="space-panel lens">
    <h2>Review the filters</h2>
    ${toggles(inputs, 'Source-marked automation is always set aside. Repeated wording may be a fan campaign. Changes apply to both periods.')}
    <details><summary>What the rules found</summary>
      ${current.groups.map((g,i) => `<p><b>${['Automatic replies','Repeated ads','Other shared wording'][i]}</b> · ${num(g.count)} replies from ${many(g.accounts,'account')} across ${many(g.posts,'post')} in the current period.</p>`).join('')}
      <p>${many(r.loyalty.returning,'account')} returned from ${num(r.loyalty.previous)} in the earlier period.</p>
    </details>
  </section>
  <section class="space-panel lens">
    <h2>Beyond your posts</h2>
    <p><b>External works · ${pct(r.marketGrowth)}</b><br>${num(current.market.selected)} of ${num(current.market.works)} distinct works retained. ${num(current.market.excluded)} disclosed generated works set aside. ${num(current.market.unknown)} have unknown origin. Growth with all works is ${pct(r.unfilteredGrowth)}.</p>
    <details><summary>Traffic checks</summary>${r.activity.map(m => `<p><b>${esc(m.name)}</b> · ${num(m.prior)} → ${num(m.current)} · ${esc(m.reason ?? m.status)}</p>`).join('')}</details>
    <p class="quiet">Traffic and external works carry no weight in your personal index.</p>
    <h2>${esc(winner?.title ?? 'Gather more evidence')}</h2>
    <p>${esc(r.advice.rationale)} ${esc(r.advice.caution)}</p>
    <p><b>Next test</b> · ${esc(r.advice.next)}</p>
  </section>`
}

export function active(s) {
  const { home, selected } = s
  return home.accounts.find(p => p.id === selected) ?? home.accounts.find(p => p.id === home.primary)
}

/** The rules of a preview, when they differ from the saved ones. */
const differs = (preview, saved) => JSON.stringify([preview.rules, preview.excludeGenerated]) !== JSON.stringify([saved.rules, saved.excludeGenerated])

/** Saves the previewed rules, whatever the checkboxes say by now. */
export function ruling(s) {
  const { rules, excludeGenerated } = s.preview
  const account = active(s)
  return {
    action: 'rules', revision: s.home.revision, id: account.id, decisions: { promotion: rules.promotion, prompt: rules.prompt },
    ...(account.source !== 'local' && { excludeGenerated }),
  }
}

function performance(home, p, preview) {
  const r = preview ?? p.result
  return `<div class="account-report">
    <section class="space-panel lens">
      <div class="space-line"><h2>${esc(p.handle)}</h2>${p.id === home.primary ? '<span class="space-tag">Primary</span>' : chip('Set as primary','space:primary')}</div>
      <p>${esc(p.platform)} · ${esc(p.format)} · ${esc(p.distribution)} · ${p.genres.map(esc).join(', ')}</p>
      <div class="space-line">${chip(r ? 'Replace activity' : 'Add activity','space:activity','main')}${link('Edit account','space:edit')}${r ? link('Clear activity','space:clear') : ''}${link('Remove account','space:remove')}</div>
    </section>
    ${!r ? `<section class="space-panel lens"><h2>Building your baseline</h2><p>No activity yet. Start with a fictional example or bring your own replies or counts. FAITH needs at least five posts in both periods and 20 counted responses in the first.</p></section>` :
      `<div class="space-grid">
        <section class="space-panel space-score">
          <p class="source-label">${esc(source(home,p))}${preview ? ' · Preview' : ''}</p>
          <h2 tabindex="-1">FAITH index</h2><b class="space-number">${r.score == null ? '—' : num(r.score)}</b>
          <p>${r.reason ? esc(r.reason) : `${pct(r.filteredGrowth)} in reviewed responses per post. The earlier rate is 100.`}</p>
          ${otherWording(r)}
          ${r.fragile ? '<p>One post can change this conclusion.</p>' : ''}
          ${r.prior.posts && r.current.posts ? rates(r) : ''}
          ${preview ? `<div class="preview-choice"><p>${differs(preview, p.result) ? 'Not saved yet. Your saved result has other rules.' : 'These are the rules you already saved.'}</p>
            ${differs(preview, p.result) ? chip('Save these rules','space:keep') : ''}${chip('Restore saved result','space:restore')}</div>` : ''}
        </section>
        <section class="space-panel lens">
          <h2>What changed?</h2>
          <p class="quiet">${r.prior.start} – ${r.prior.end}<br>${r.current.start} – ${r.current.end} · UTC</p>
          ${table(r)}
          <p>Observed growth ${pct(r.observedGrowth)} · reviewed ${pct(r.filteredGrowth)}</p>
          <p class="quiet">A response is one account on one post in its first seven days, however often it replied.</p>
        </section>
        ${p.source === 'summary' ? '' : p.source === 'local' ? reviewCounts(r) + disclosed(r) : review(r)}
        ${r.guidance ? guide(p, r) : ''}
      </div>`}
  </div>`
}

/** The island on the turntable: the one being tried, or the saved one. */
export const shown = s => s.home.islandOptions[s.trying] ?? s.home.island
const lookName = o => o.landform[0].toUpperCase() + o.landform.slice(1) + ' · ' + o.palette

/** One island turns on the page and shows the look that is pressed. Nothing is saved before the last button. */
function looks(s) {
  const { islandOptions, islandChoice, listed } = s.home
  return `<div class="looks" role="group" aria-labelledby="looks-title">
    <h2 id="looks-title">Choose a look</h2>
    <div class="look-options">${islandOptions.map((o, i) => `<button type="button" class="look theme-${esc(o.palette)}" data-do="space:try:${i}" data-key="look-${i}" aria-pressed="${i === s.trying}">
      <i aria-hidden="true"></i><b>${esc(lookName(o))}</b>${i === islandChoice ? '<span>Current</span>' : ''}</button>`).join('')}</div>
    <p class="quiet">${listed ? 'Members will see the look you save.' : 'Only you can see your island until you list it.'} Your accounts and results stay the same.</p>
    <div class="space-line">${button(s.trying === islandChoice ? 'This is your current look' : 'Use this look', 'space:wear', { off: s.trying === islandChoice })}${link('Cancel','space:unlook')}</div>
  </div>`
}

/** The design and nothing else, so that the score and the listing cannot change with it. */
export const wearing = s => ({ action: 'design', revision: s.home.revision, choice: s.trying })

export function workspace(s, portrait = '') {
  const h = s.home
  if (!h.profile) return start(h)
  const p = active(s)
  const choosing = s.trying != null
  return `<div class="private-home">
    <section class="space-panel hero-space lens">
      <div class="space-cap">
        <p class="space-tag">${h.listed ? 'Listed island · private analysis' : 'Private island'}</p>
        <h1 tabindex="-1">${esc(h.profile.name)}</h1>
        ${choosing ? looks(s) : `<p>${esc(h.career.replace(h.profile.name + ' · ', ''))}</p>
        ${h.profile.goal ? `<p class="quiet">My goal · ${esc(h.profile.goal)}</p>` : ''}
        ${entry(s)}
        <div class="space-line">${chip(h.listed ? 'Unlist island' : 'List my island','space:visibility')}${link('Edit profile','space:setup')}${h.islandOptions.length > 1 ? link('Change look','space:looks') : ''}<a class="plain-button" href="#members">Member islands</a></div>`}
      </div>
      ${portrait}
    </section>
    ${overview()}
    <div class="channel-layout">
      <aside class="my-channels">
        <section class="space-panel lens">
          <h2>My accounts</h2>
          ${h.accounts.map(a => `<button type="button" class="account-tab" data-do="account:${a.id}" data-key="account-${a.id}" aria-pressed="${a.id === p.id}">
            <b>${esc(a.platform)} · ${esc(a.format)}</b><span>${esc(a.handle)} · ${esc(a.distribution)}</span></button>`).join('')}
          ${chip('+ Add account','space:add',p ? 'chip' : 'main')}
        </section>
        ${providers(h.providers)}
        <section class="space-panel lens">
          <h2>Permission</h2>
          <p class="quiet">Local processing allowed since ${new Date(h.consentedAt).toLocaleDateString('en-GB',{dateStyle:'medium'})}.</p>
          ${link('Withdraw permission','space:revoke')}
        </section>
      </aside>
      ${p ? performance(h, p, s.preview) : `<section class="space-panel lens blank-space">
        <h2>Where do you post?</h2>
        <p>Add your first account to start a comparison. Add another for a different platform, format or audience. Each keeps its own baseline.</p>
        ${chip('Add my first account','space:add','main')}
      </section>`}
    </div>
  </div>`
}

function pairs(text) {
  const parts = text.split(',')
  return parts.map(part => {
    const found = part.trim().match(/^(\d+)\s*\/\s*(\d+)$/)
    if (!found) throw new Error('Use observed/reviewed for each post, separated by commas. For example, 5/4, 4/4.')
    return [Number(found[1]), Number(found[2])]
  })
}

export async function submission(form, home, account) {
  const action = form.dataset.space
  const input = Object.fromEntries(new FormData(form))
  const { revision } = home
  if (action === 'review') return {
    revision, id: account.id, decisions: { promotion: input.promotion ? 'exclude' : 'keep', prompt: input.prompt ? 'exclude' : 'keep' },
    ...(account.source !== 'local' && { excludeGenerated: Boolean(input.generated) }),
  }
  const data = { action, revision }
  if (action === 'setup') return { ...data, ...input, consent: Boolean(input.consent) }
  if (action === 'visibility') return { ...data, listed: !home.listed }
  if (action === 'revoke') return { ...data, confirm: true }
  if (action === 'add') return { ...data, ...input, genres: topics(input.genres) }
  data.id = account.id
  if (action === 'edit') {
    const change = renamed(account.handle,input.handle)
    if (change && !input.sameAccount) throw new Error('Confirm this is the same account before saving a different handle.')
    const genres = input.genres === account.genres.join(', ') ? account.genres : topics(input.genres)
    return { ...data, handle:input.handle.trim(), genres, ...(change && {sameAccount:true}) }
  }
  if (action === 'summary') return { ...data, complete: Boolean(input.complete), start: input.start, prior: pairs(input.prior), current: pairs(input.current) }
  if (action === 'local') {
    if (!input.complete) throw new Error('Confirm permission, anonymous labels and complete first weeks.')
    // The file stays here. Only these fields go on, and the last one only if replies are marked.
    const { start, fictional, prior, current, disclosures } = await localActivity(input.replies)
    return { ...data, complete: true, start, fictional, prior, current, ...(disclosures && { disclosures }) }
  }
  if (action === 'sample') data.sample = input.sample
  if (action === 'import') {
    if (!input.fictional || !input.scenario?.size) throw new Error('Choose a fictional event log and confirm its contents.')
    if (input.scenario.size > 1048576) throw new Error('Use a smaller JSON file, up to 1 MiB.')
    try { data.scenario = JSON.parse(await input.scenario.text()) } catch { throw new Error('This file is not valid JSON.') }
  }
  return data
}
