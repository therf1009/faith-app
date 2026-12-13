import { ask, pane } from './studio.js'
import { arrow, button, esc, num } from './views.js'

/**
 * Collab: members who both chose to be matched, and what they write to each other. Nobody can
 * write before the other side has accepted. Markup and request bodies only, see PHASE-3.md.
 */

const UNITS = { signups: 'Sign-ups', responses: 'Responses', attendees: 'Attendees', sales: 'Sales' }
const KINDS = { creator: 'Creator', artist: 'Artist', brand: 'Brand' }
/** The server keeps this many messages for each pair. */
const LIMIT = 50
const unit = id => UNITS[id] ?? id
const kind = id => KINDS[id] ?? id
const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n))
const act = (label, what, link, style = 'chip', off = false) => button(label, `tools:${what}:${link.id}`, { kind: style, off, more: ` aria-label="${esc(label)}, ${esc(link.partner?.name ?? link.name)}"` })
const when = at => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Invitations that wait for an answer from this side. */
export const open = data => data?.partnerships.filter(p => p.state === 'pending' && p.incoming).length ?? 0

const STATES = {
  pending: p => (p.incoming ? ['Invitation for you', `${p.partner.name} would like to work with you. You can write to each other after you accept.`]
    : ['Invitation sent', `You can write to each other after ${p.partner.name} accepts.`]),
  active: () => ['Working together', 'Only the two of you can read this.'],
  review: p => ['Comparing results', p.mine ? `Your comparison is saved. ${p.partner.name} still has to send theirs.` : `${p.partner.name} has sent a comparison. Send yours to decide together.`],
  renewed: () => ['Renewed', 'You both chose to continue.'],
  ended: p => ['Ended', !p.mine || !p.theirs ? 'This partnership is closed.' : p.mine.decision === 'renew' && p.theirs.decision === 'renew' ? 'You both chose to continue, and it was ended later.' : 'You did not both choose to continue.'],
}
const talking = p => ['active', 'review', 'renewed'].includes(p.state)

const result = (who, r, p) => `<div class="outcome"><h4>${who}</h4>${!r ? '<p class="quiet">Nothing yet</p>'
  : `<p><b>${signed(r.change)}</b> ${esc(unit(p.unit).toLowerCase())}</p><p class="quiet">${num(r.before)} before, ${num(r.after)} after</p><p>${r.decision === 'renew' ? 'Wants to continue' : 'Wants to finish'}</p>`}</div>`

function partnership(s, p) {
  const { busy, typed } = s.tools
  const [title, text] = (STATES[p.state] ?? (() => [p.state, '']))(p)
  const id = esc(p.id)
  return `<li class="space-panel lens link is-${esc(p.state)}" aria-labelledby="link-${id}">
    <div class="space-line"><h3 id="link-${id}" tabindex="-1">${esc(p.partner.name)}</h3><span class="space-tag">${esc(title)}</span></div>
    <p class="quiet">${esc(kind(p.partner.kind))} · ${esc(p.topic)} · measured in ${esc(unit(p.unit).toLowerCase())}</p>
    ${text ? `<p>${esc(text)}</p>` : ''}
    ${p.messages?.length ? `<ol class="messages" aria-label="Messages with ${esc(p.partner.name)}">${p.messages.map(m => `<li class="${m.mine ? 'mine' : ''}"><p><b class="sr">${m.mine ? 'You' : esc(p.partner.name)}: </b>${esc(m.text)}</p><time datetime="${new Date(m.at).toISOString()}">${when(m.at)}</time></li>`).join('')}</ol>` : ''}
    ${talking(p) && p.messages.length >= LIMIT ? '<p class="quiet">This conversation has reached its limit of 50 messages.</p>' : talking(p) ? `<form class="message-form" data-tools="message" data-link="${id}" data-version="${p.version}" data-typed="message-${id}">
      <label class="sr" for="m-${id}">Message to ${esc(p.partner.name)}</label>
      <textarea id="m-${id}" name="text" rows="1" maxlength="280" required data-key="m-${id}" placeholder="Write a message">${esc(typed['message-' + p.id]?.text)}</textarea>
      <button type="submit" class="chip" data-key="sendm-${id}">Send</button><p class="problem" role="alert"></p></form>` : ''}
    ${p.mine || p.theirs ? `<div class="outcomes">${result('Your comparison', p.mine, p)}${result(esc(p.partner.name), p.theirs, p)}</div>${p.outlook ? `<p>${esc(p.outlook)}</p>` : ''}<p class="quiet">Each side reports its own numbers. FAITH has not checked them.</p>` : ''}
    <div class="space-line">${p.state === 'pending' && p.incoming ? act('Accept', 'link:accept', p, 'chip', busy) : ''}${['active', 'review'].includes(p.state) && !p.mine ? act('Compare results', 'dialog:review', p, 'chip', busy) : ''}
      ${p.state === 'ended' ? '' : act(p.state !== 'pending' ? 'End partnership' : p.incoming ? 'Decline' : 'Cancel invitation', 'dialog:end', p, 'plain-button', busy)}</div>
  </li>`
}

export function view(s) {
  const { data, collab: c, busy } = s.tools
  if (!data.collab) return `<section class="space-panel lens blank-space"><h2>Find somebody to work with</h2>
    <p>Collab matches members who work on the same topic and who both want to be found. Brands can match by their interests. Nobody can write to you until you accept.</p>
    ${s.home.listed ? `<a class="main" href="#studio/settings">Turn on Collab${arrow}</a>` : `<p>List your island first. Then turn on Collab in Settings.</p><a class="main" href="#me">Open My space${arrow}</a>`}</section>`
  if (!c) return '<section class="space-panel lens"><p role="status">Looking for matches…</p></section>'
  const links = [...c.partnerships].sort((a, b) => Number(a.state === 'ended') - Number(b.state === 'ended'))
  return `<div class="collab-page">
    <div class="collab-head"><p>${c.fictional ? '<b>The topic figures here are invented.</b> What you send is not: the other member really receives your invitations, messages and comparisons.' : 'Matches are private. Only the two sides see an invitation.'}</p>${button('Check again', 'tools:refresh', { kind: 'plain-button', off: busy })}</div>
    ${links.length ? `<section aria-labelledby="links-title"><h2 id="links-title" class="collab-title">Partnerships</h2><ul class="partners">${links.map(p => partnership(s, p)).join('')}</ul></section>` : ''}
    <section aria-labelledby="matches-title"><h2 id="matches-title" class="collab-title">Matches</h2>
      ${c.matches.length ? `<ul class="matches">${c.matches.map(m => `<li class="space-panel lens"><h3><a href="#members/${esc(m.id)}" data-key="match-${esc(m.id)}">${esc(m.name)}</a></h3>
        <p>${esc(kind(m.kind))} · ${esc(m.topic)}</p>
        ${m.common.length ? `<div><p class="quiet">You both like</p><ul class="common">${m.common.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
        ${act('Invite', 'dialog:invite', m, 'chip', busy)}</li>`).join('')}</ul>`
        : `<div class="space-panel lens"><p><b>${c.available === false ? 'Matching is not available yet.' : links.length ? 'No new matches.' : 'No matches yet.'}</b></p><p>${data.kind === 'brand' ? 'Add interests that are topics of other members.' : data.report.topics.length ? (links.length ? 'A member appears once, so your partners are not here.' : 'Nobody shares a measured topic with you yet.') + ' Common interests change the order of matches, but do not make one.' : 'Add topics first, because a match needs a measured topic that you both have.'} New matches appear here when you check again.</p><div class="space-line"><a class="chip" href="#studio/settings">Edit interests</a><a class="plain-button" href="#studio">Your topics</a></div></div>`}
    </section></div>`
}

export function dialog(s, name, id) {
  const { matches = [], partnerships = [] } = s.tools.collab ?? {}
  if (name === 'invite') {
    const m = matches.find(x => x.id === id)
    return m && pane(`Invite ${esc(m.name)}`, `<form class="space-form" data-tools="invite" data-member="${esc(m.id)}" data-topic="${esc(m.topic)}">
      <p>${esc(m.name)} will see your name, that you are interested in <b>${esc(m.topic)}</b>, and what you want to measure. You can write to each other after they accept.</p>
      <div class="field-row"><label for="unit">What will you both measure?</label><select id="unit" name="unit">${Object.entries(UNITS).map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}</select></div>
      <p class="problem" role="alert"></p><button class="main" type="submit">Send invitation</button>${button('Cancel', 'close', { kind: 'plain-button' })}</form>`)
  }
  const p = partnerships.find(x => x.id === id)
  if (!p) return null
  const who = esc(p.partner.name)
  if (name === 'review') return pane('Compare results', `<form class="space-form" data-tools="review" data-link="${esc(p.id)}" data-version="${p.version}">
    <p>Count your own ${esc(unit(p.unit).toLowerCase())} in two periods of the same length, before and after you started with ${who}.</p>
    <div class="pair-fields">${[['before', 'Before'], ['after', 'After']].map(([key, label]) => `<div class="field-row"><label for="r-${key}">${label}</label><input id="r-${key}" name="${key}" inputmode="numeric" autocomplete="off" required></div>`).join('')}</div>
    <fieldset class="decision"><legend>What next?</legend><label><input type="radio" name="decision" value="renew" required>Continue</label><label><input type="radio" name="decision" value="finish">Finish</label></fieldset>
    <p>It continues only if you both choose that. ${who} will see these numbers and your choice.</p>
    <label class="check"><input type="checkbox" name="sure" required><span>The numbers are right. I know I cannot change them later.</span></label>
    <p class="problem" role="alert"></p><button class="main" type="submit">Send comparison</button>${button('Cancel', 'close', { kind: 'plain-button' })}</form>`)
  const [title, text, label] = p.state !== 'pending' ? ['End this partnership?', `You and ${who} will not be able to write to each other here any more.`, 'End partnership']
    : p.incoming ? ['Decline this invitation?', `${who} will see that it is closed.`, 'Decline'] : ['Cancel this invitation?', `${who} will not be able to accept it any more.`, 'Cancel invitation']
  return pane(title, ask('end', `${text} While you both stay in Collab, this pair cannot start again.`, label).replace('<form ', `<form data-link="${esc(p.id)}" data-version="${p.version}" `))
}

const amount = text => {
  const typed = String(text).trim()
  // A comma is accepted only between groups of three digits. "1,5" must never become 15.
  const n = /^(\d{1,10}|[1-9]\d{0,2}(,\d{3})+)$/.test(typed) ? Number(typed.replaceAll(',', '')) : NaN
  if (!(n <= 1e9)) throw new Error('Use whole numbers from 0 to 1,000,000,000, for example 1200.')
  return n
}
export function submission(action, form, input) {
  const { member, topic, link: id, version } = form.dataset
  if (action === 'invite') return { action, member, topic, unit: input.unit }
  const body = { action, id, version: Number(version) }
  if (action === 'message') {
    const text = input.text.trim().replace(/\s+/g, ' ')
    if (!text) throw new Error('Write something first.')
    if (/[<>]/.test(text)) throw new Error('Messages cannot contain < or >.')
    return { ...body, text }
  }
  return action === 'review' ? { ...body, before: amount(input.before), after: amount(input.after), decision: input.decision } : body
}
