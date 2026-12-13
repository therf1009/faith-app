import assert from 'node:assert/strict'
import test from 'node:test'
import { identity } from './design.mjs'
import { readFileSync } from 'node:fs'
import { series, setup } from './fixtures.mjs'
import * as collab from './public/collab.js'
import * as studio from './public/studio.js'
import { dialogue, workspace } from './public/workspace.js'

const plain = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const clone = data => structuredClone(data)

/** The examples of docs/coordination/PHASE-3.md. */
const art = {
  name: 'Art', prior: { posts: 5, views: 1000, viewers: 500, responses: 100, responders: 80, supporters: 20, aiAdded: null, aiLost: null },
  current: { posts: 5, views: 1500, viewers: 600, responses: 125, responders: 100, supporters: 30, aiAdded: 120, aiLost: 40, basis: 'experiment' },
  returning: 60, returningViewers: 200, viewerLoyalty: 40, index: 125, growth: 25, loyalty: 75,
  viewGrowth: 50, trend: 'rising', potential: 67.8, scout: 64.4, diagnosis: { added: 120, lost: 40, net: 80, adjusted: 1420 }, notes: [],
}
const nothing = {
  name: 'Music', prior: { posts: 2, views: null, viewers: null, responses: null, responders: null, supporters: null, aiAdded: null, aiLost: null },
  current: { posts: 5, views: 0, viewers: null, responses: 0, responders: 0, supporters: null, aiAdded: null, aiLost: null },
  returning: null, returningViewers: null, viewerLoyalty: null, index: null, growth: null, loyalty: null,
  viewGrowth: null, trend: 'unknown', potential: null, scout: null, diagnosis: null, notes: ['The earlier period has too few posts.'],
}
const data = {
  revision: 4, kind: 'artist', interests: ['Printmaking'], collab: false, primary: 'one', source: 'example', fictional: true, start: '2026-08-01',
  report: { leader: 'Art', topics: [art, nothing] }, job: null,
}
const job = { state: 'queued', requestedAt: 1797070000000, completedAt: null, unread: false, island: null, path: [], fictional: true }
const jo = { id: 'member-1', name: 'Jo', kind: 'creator' }
const link = { id: 'link-1', version: 3, partner: jo, topic: 'Music', unit: 'signups', state: 'pending', incoming: true, messages: [], mine: null, theirs: null }
const links = (...partnerships) => ({ available: true, fictional: false, matches: [{ ...jo, topic: 'Music', common: ['Piano'] }], partnerships })

const account = { ...series, id: 'one', result: null, source: 'empty', sample: null }
const home = { ...identity({ ...setup, member_id: 'sample' }, [account]), revision: 4, profile: setup, primary: 'one', listed: true, accounts: [account], samples: [], providers: [], consentedAt: Date.now(), islandUnread: false }
const open = (tool, changes = {}, more = {}) => ({ home, tool, tools: { ...studio.blank(), data: { ...clone(data), ...changes }, ...more } })

test('a measured topic shows its units, and an owner estimate is never presented as a finding', () => {
  const page = plain(studio.page(open('topics')))
  assert.match(page, /Fictional example/)
  assert.match(page, /\+50% Rising · first-week views per post/)
  assert.match(page, /Earlier 200 views Current 300 views/)
  assert.match(page, /Index 125 · \+25%/)
  assert.match(page, /75% of accounts that responded did so again 60 of 80 accounts/)
  assert.match(page, /40% of viewers watched again 200 of 500 viewers/)
  assert.match(page, /Views added by AI activity \+120 Views lost to AI activity −40 Net effect \+80 Views without this effect 1,420/)
  assert.match(page, /From an experiment you ran\. These are your own estimates/)
  assert.match(page, /do not predict a booking, a sale or a placement/)
})

test('a small positive rate and an index near 100 stay distinct from zero and no change', () => {
  const s = open('topics')
  const t = studio.chosen(s)
  Object.assign(t.current, { posts: 100, views: 1 })
  Object.assign(t, { index: 99.99, growth: -0.01 })
  assert.match(plain(studio.page(s)), /Current &lt;0.1 views/)
  assert.match(plain(studio.page(s)), /Index &lt;100 · −&lt;0.1%/)
  Object.assign(t, { index: 100.01, growth: 0.01 })
  assert.match(plain(studio.page(s)), /Index &gt;100 · \+&lt;0.1%/)
})

test('missing values are unknown and never zero, and a real zero stays a zero', () => {
  const s = open('topics', {}, { topic: 'Music' })
  const page = plain(studio.page(s))
  assert.equal(studio.chosen(s).name, 'Music')
  assert.match(page, /Too early to compare/)
  assert.match(page, /Not enough history to compare/)
  assert.match(page, /Unknown does not mean zero/)
  assert.match(page, /The number of accounts was not supplied/)
  assert.match(page, /First-week views Unknown 0 /)
  assert.match(page, /The earlier period has too few posts/)
  assert.doesNotMatch(page, /NaN|undefined|null|Infinity|Views added by AI/)
  const partial = open('topics')
  Object.assign(partial.tools.data.report.topics[0], { diagnosis: { added: 0, lost: null, net: null, adjusted: null } })
  assert.match(plain(studio.page(partial)), /Views added by AI activity 0 Views lost to AI activity Unknown Net effect Unknown Views without this effect Unknown/)
})

test('Scout is for artists only', () => {
  assert.match(plain(studio.page(open('topics'))), /Scout 64\.4/)
  for (const kind of ['creator', 'brand']) assert.doesNotMatch(plain(studio.page(open('topics', { kind }))), /Scout/)
})

test('every state of the preparation is named, without a time or a made-up progress', () => {
  const at = changes => open('island', { job: { ...job, ...changes } })
  assert.match(studio.page(open('island')), /tools:send:prepare/)
  for (const state of ['queued', 'preparing']) {
    const s = at({ state })
    assert.ok(studio.waiting(s.tools.data.job))
    assert.match(studio.page(s), /tools:send:cancel/)
    assert.equal(studio.design(s), home.island)
    assert.doesNotMatch(plain(studio.page(s)), /\d+ ?%|minutes?|hours?|seconds?/)
  }
  for (const state of ['failed', 'cancelled']) {
    assert.ok(!studio.waiting({ state }))
    assert.match(studio.page(at({ state })), /Try again/)
  }
  const ready = at({ state: 'ready', unread: true, island: home.islandOptions[1], path: ['Printmaking', '<b>Studio</b>'] })
  assert.equal(studio.design(ready), home.islandOptions[1])
  assert.match(studio.page(ready), /tools:send:dismiss/)
  assert.match(studio.page(ready), /&lt;b&gt;Studio/)
  assert.match(studio.page({ ...ready, tool: 'topics' }), /Your prepared island is ready/)
})

test('My space has one entry, which says when an island is ready, and warns about Collab', () => {
  const s = { home, trying: null }
  assert.equal(workspace(s).match(/data-key="open-tools"/g).length, 1)
  assert.doesNotMatch(workspace(s), /prepared island is ready/)
  assert.match(workspace({ ...s, home: { ...home, islandUnread: true } }), /prepared island is ready[\s\S]*href="#studio\/island"/)
  const page = workspace(s)
  assert.ok(page.indexOf('data-key="open-tools"') < page.indexOf('My accounts'), 'the way in comes before the accounts')
  for (const [id, place] of [['topics', '#studio'], ['island', '#studio/island'], ['collab', '#studio/collab'], ['settings', '#studio/settings']]) assert.ok(page.includes(`href="${place}" data-key="to-${id}"`))
  // It names the tools. A score or a result would be a claim without evidence here.
  assert.doesNotMatch(plain(page.slice(page.indexOf('tools-entry'), page.indexOf('My accounts'))), /\d/)
  const fresh = workspace({ ...s, home: { ...home, profile: null } })
  assert.match(fresh, /opens your creator tools/)
  assert.doesNotMatch(fresh, /open-tools/)
  for (const action of ['visibility', 'revoke']) assert.match(dialogue(home, account, action), /Collab[\s\S]*(both sides|other side too)/)
})

test('settings need a listed island for Collab, and fix the kind while it is on', () => {
  assert.doesNotMatch(studio.page(open('settings')), /name="collab"[^>]* disabled/)
  const hidden = open('settings')
  hidden.home = { ...home, listed: false }
  assert.match(studio.page(hidden), /name="collab"[^>]* disabled/)
  const on = studio.page(open('settings', { collab: true }))
  assert.equal(on.match(/name="kind"[^>]* disabled/g).length, 3)
  assert.match(on, /turn off Collab first/)
  assert.match(studio.dialog(open('settings', { collab: true }), 'stop'), /for you and for the other side/)
  const typed = open('settings', {}, { typed: { settings: { interests: 'Jazz, <i>' } } })
  assert.match(studio.page(typed), /value="Jazz, &lt;i&gt;"/)
})

test('interests are trimmed, unique and limited', () => {
  assert.deepEqual(studio.interests(' Jazz, jazz ,Piano,, '), ['Jazz', 'Piano'])
  assert.deepEqual(studio.interests(''), [])
  assert.throws(() => studio.interests('a,b,c,d,e,f,g,h,i'), /eight/)
  assert.throws(() => studio.interests('x'.repeat(33)), /32/)
})

test('only totals leave the browser, whichever file was chosen', () => {
  const topic = { name: 'Art', prior: art.prior, current: art.current, returning: 60, returningViewers: 200 }
  const totals = { start: '2026-08-01', fictional: true, topics: [topic] }
  assert.deepEqual(studio.evidence(JSON.stringify(totals)), totals)
  assert.throws(() => studio.evidence('{'), /not valid JSON/)
  assert.throws(() => studio.evidence(JSON.stringify({ ...totals, replies: [] })), /“replies”[\s\S]*Nothing was sent/)
  assert.throws(() => studio.evidence(JSON.stringify({ ...totals, topics: [{ ...topic, email: 'a@example.test' }] })), /“email”/)
  assert.throws(() => studio.evidence('[]'), /Nothing was sent/)
  const example = studio.evidence(readFileSync(new URL('./public/topic-example.json', import.meta.url), 'utf8'))
  assert.ok(example.topics.length)
  assert.doesNotMatch(JSON.stringify(example), /listener-|enjoyed|clip-/)
  const raw = { posts: [{ id: 'one', replies: [{ user: 'reader-1', text: 'private words' }] }] }
  const sent = studio.evidence(JSON.stringify(raw), given => {
    assert.deepEqual(given, raw)
    return totals
  })
  assert.doesNotMatch(JSON.stringify(sent), /private words|reader-1/)
  assert.throws(() => studio.evidence(JSON.stringify(raw), () => ({ ...totals, posts: raw.posts })), /Nothing was sent/)
})

test('a tiny change is never written as none, and Potential names what it uses', () => {
  const s = open('topics')
  const show = change => {
    s.tools.data.report.topics = [{ ...clone(art), ...change }]
    return plain(studio.page(s))
  }
  const up = show({ viewGrowth: 0.01, growth: -0.02, loyalty: 0.02, viewerLoyalty: 99.98 })
  assert.match(up, /Rising · \+&lt;0\.1%/)
  assert.match(up, /−&lt;0\.1%/)
  assert.match(up, /&lt;0\.1% of accounts/)
  assert.match(up, /&gt;99\.9% of viewers/)
  assert.doesNotMatch(up, /[+−]0%|\b0% of|\b100% of/)
  assert.match(show({ viewGrowth: 0, trend: 'steady', loyalty: 0, viewerLoyalty: 100 }), /Steady · 0%[\s\S]*\b0% of accounts[\s\S]*\b100% of viewers/)
  assert.match(show({}), /came back, viewers who came back and the change/)
  assert.match(show({ viewerLoyalty: null }), /Combines accounts that came back and the change/)
})

test('a malformed totals file stays on this device, whichever field is wrong', () => {
  const split = { randomized: true, disjoint: true, segments: [{ slotsPerArm: 1000, withAI: 500, control: 380 }] }
  const totals = () => clone({ start: '2026-08-01', fictional: true, topics: [{ name: 'Art', prior: art.prior, current: { ...art.current, aiAdded: null, aiLost: null, split }, returning: 60, returningViewers: null }] })
  assert.deepEqual(studio.evidence(JSON.stringify(totals())), totals())
  const places = [x => x, x => x.topics[0], x => x.topics[0].prior, x => x.topics[0].current, x => x.topics[0].current.split, x => x.topics[0].current.split.segments[0]]
  const hidden = [[{ text: 'private' }], { text: 'private' }, 'private <b>words</b>', -1, 1.5, 1e13]
  for (const place of places) {
    for (const key of Object.keys(place(totals()))) for (const value of hidden) {
      const bad = totals()
      place(bad)[key] = value
      assert.throws(() => studio.evidence(JSON.stringify(bad)), /Nothing was sent/, `${key}: ${JSON.stringify(value)}`)
    }
    for (const key of ['', '__proto__', 'constructor', 'email']) {
      const bad = totals()
      Object.defineProperty(place(bad), key, { value: 'private', enumerable: true })
      assert.throws(() => studio.evidence(JSON.stringify(bad)), /Nothing was sent/, `unknown field "${key}"`)
    }
  }
  for (const topics of [[], Array(9).fill(totals().topics[0])]) assert.throws(() => studio.evidence(JSON.stringify({ ...totals(), topics })), /“topics”/)
  const missing = totals()
  delete missing.topics[0].prior.views
  assert.throws(() => studio.evidence(JSON.stringify(missing)), /“views”/)
})

test('a declared test is shown as a difference between groups, and its template can be imported', () => {
  const split = { randomized: true, disjoint: true, segments: [{ slotsPerArm: 1000, withAI: 500, control: 380 }, { slotsPerArm: 800, withAI: 210, control: 250 }] }
  const topic = { ...clone(art), comparison: { segments: 2, coveredViews: 1340, sensitive: true } }
  Object.assign(topic.current, { aiAdded: null, aiLost: null, split })
  const s = open('topics')
  s.tools.data.report.topics = [topic]
  const page = plain(studio.page(s))
  assert.match(page, /AI group had more views \+120 Where the AI group had fewer views −40 Difference \+80[\s\S]*1,420/)
  assert.match(page, /2 comparisons of two equal groups, with 1,340 of 1,500 views\. Leaving one out changes the direction/)
  assert.doesNotMatch(page, /added by AI|lost to AI/)
  topic.comparison = { segments: 1, coveredViews: 880, sensitive: null }
  assert.doesNotMatch(plain(studio.page(s)), /Leaving one out/)

  const totals = { start: '2026-08-01', fictional: true, topics: [{ name: 'Art', prior: art.prior, current: topic.current, returning: 60 }] }
  assert.deepEqual(studio.evidence(JSON.stringify(totals)), totals)
  split.segments[0].users = ['reader-1']
  assert.throws(() => studio.evidence(JSON.stringify(totals)), /“users”[\s\S]*Nothing was sent/)
})

test('Collab explains how to start, and shows a match with the shared interests only', () => {
  assert.match(studio.page(open('collab')), /Turn on Collab/)
  const s = open('collab', { collab: true }, { collab: links() })
  assert.match(plain(studio.page(s)), /Jo Creator · Music You both like Piano/)
  assert.match(studio.dialog(s, 'invite', jo.id), /data-member="member-1" data-topic="Music"/)
  const none = open('collab', { collab: true }, { collab: { available: true, fictional: true, matches: [], partnerships: [] } })
  assert.match(plain(studio.page(none)), /topic figures here are invented\. What you send is not: the other member really receives[\s\S]*No matches yet/)
  assert.doesNotMatch(plain(studio.page(none)), /your partners/)
})

test('both sides see what they can do in each state, and nobody can write before both agree', () => {
  const show = changes => studio.page(open('collab', { collab: true }, { collab: links({ ...link, ...changes }) }))
  const mine = { before: 10, after: 14, change: 4, decision: 'renew' }
  const theirs = { before: 9, after: 6, change: -3, decision: 'finish' }
  const incoming = show({})
  assert.match(incoming, /tools:link:accept:link-1/)
  assert.match(incoming, />Decline</)
  assert.doesNotMatch(incoming, /message-form/)
  assert.equal(collab.open(links(link)), 1)
  const outgoing = show({ incoming: false })
  assert.doesNotMatch(outgoing, /link:accept|message-form/)
  assert.match(outgoing, />Cancel invitation</)
  for (const state of ['active', 'review', 'renewed']) assert.match(show({ state }), /message-form/)
  assert.match(show({ state: 'active' }), /dialog:review/)
  assert.match(plain(show({ state: 'review', theirs })), /Jo has sent a comparison\. Send yours[\s\S]*−3 sign-ups 9 before, 6 after Wants to finish/)
  const waiting = show({ state: 'review', mine })
  assert.match(plain(waiting), /Jo still has to send theirs[\s\S]*\+4 sign-ups/)
  assert.doesNotMatch(waiting, /dialog:review/)
  assert.doesNotMatch(show({ state: 'renewed', mine, theirs: mine }), /dialog:review/)
  assert.doesNotMatch(show({ state: 'active', messages: Array(50).fill({ mine: true, text: 'Hi', at: 1797070000000 }) }), /message-form/)
  const ended = show({ state: 'ended', mine, theirs })
  assert.match(plain(ended), /did not both choose to continue/)
  const both = plain(show({ state: 'ended', mine: { ...mine, decision: 'renew' }, theirs: { ...theirs, decision: 'renew' } }))
  assert.match(both, /You both chose to continue, and it was ended later/)
  assert.doesNotMatch(both, /did not both/)
  assert.match(plain(show({ state: 'ended', mine, theirs: null })), /This partnership is closed/)
  assert.match(plain(show({ state: 'renewed', mine, theirs, outlook: 'Reported sign-ups <b>rose</b>.' })), /Reported sign-ups &lt;b&gt;rose/)
  assert.doesNotMatch(ended, /message-form|dialog:end/)
})

test('text from another member is never markup', () => {
  const bad = '<img src=x onerror=1>'
  const page = studio.page(open('collab', { collab: true }, { collab: {
    available: true, fictional: false, matches: [{ ...jo, name: bad, topic: bad, common: [bad] }],
    partnerships: [{ ...link, state: 'active', topic: bad, partner: { ...jo, name: bad }, messages: [{ mine: false, text: bad, at: 1797070000000 }] }],
  } }))
  assert.doesNotMatch(page, /<img src=x/)
  assert.ok(page.includes('&lt;img src=x'))
})

test('a Collab request carries the version, whole numbers and nothing else', () => {
  const form = { dataset: { link: 'link-1', version: '3' } }
  assert.deepEqual(collab.submission('review', form, { before: '1,000', after: '0', decision: 'finish', sure: 'on' }), { action: 'review', id: 'link-1', version: 3, before: 1000, after: 0, decision: 'finish' })
  assert.deepEqual(collab.submission('message', form, { text: ' Hello ' }), { action: 'message', id: 'link-1', version: 3, text: 'Hello' })
  assert.deepEqual(collab.submission('end', form, {}), { action: 'end', id: 'link-1', version: 3 })
  assert.equal(collab.submission('message', form, { text: 'One\n two' }).text, 'One two')
  assert.throws(() => collab.submission('message', form, { text: '<3' }), /cannot contain/)
  for (const [typed, n] of [['0', 0], [' 12 ', 12], ['1200', 1200], ['1,200,300', 1200300], ['1000000000', 1e9], ['1,000,000,000', 1e9]]) assert.equal(collab.submission('review', form, { before: typed, after: '1', decision: 'renew' }).before, n)
  for (const before of ['', '-1', '+1', '1.5', '1,5', '1 2', '1 200', '1.200', '12,34', '1,2345', '0,123', ',100', '100,', '1,,000', '1e3', '0x10', '１２', 'ten', '1000000001', '1,000,000,001', '10,000,000,000']) assert.throws(() => collab.submission('review', form, { before, after: '1', decision: 'renew' }), /whole numbers/i, before)
})

// `.tools` and `.links` once clashed here, and the page header collapsed on wide screens.
test('the new stylesheets do not restyle classes that belong to other pages', () => {
  const read = name => readFileSync(new URL(`./public/${name}.css`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const starts = css => new Set([...css.matchAll(/(?:^|[,{}])\s*\.([a-z][a-z-]*)/g)].map(m => m[1]))
  const others = ['style', 'map', 'members', 'forum', 'channel', 'workspace'].map(name => starts(read(name)))
  const clashes = ['studio', 'collab'].flatMap(name => [...starts(read(name))]).filter(name => others.some(set => set.has(name)))
  assert.deepEqual(clashes.filter(name => !['space-panel', 'space-score'].includes(name)), [])
})
