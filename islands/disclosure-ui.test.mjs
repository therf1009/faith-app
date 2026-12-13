import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { localReport } from './analysis.mjs'
import { local, series, setup } from './fixtures.mjs'
import { dialogue, submission, workspace } from './public/workspace.js'

const example = name => readFile(new URL(`./public/${name}.json`, import.meta.url), 'utf8')
const now = Date.UTC(2027, 0, 1)
const five = row => Array(5).fill(row)
const plain = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const series1 = { id: 'one', platform: 'YouTube', handle: '@mira', format: 'Shorts', distribution: 'organic', genres: ['Design'] }
const home = result => ({ revision: 3, listed: false, profile: { name: 'Mira', craft: 'Printmaker' }, career: 'Mira', consentedAt: now, primary: 'one', accounts: [{ ...series1, source: 'local', fictional: true, result }], samples: [], providers: [], islandChoice: 0, islandOptions: [] })
const report = (prior, current, disclosures, controls) => localReport({ complete: true, fictional: true, start: '2026-10-10', prior, current, disclosures }, now, controls)
const panel = result => plain(workspace({ home: home(result) }).match(/<section class="[^"]*disclosed">[\s\S]*?<\/section>/)?.[0] ?? '')
/** Stands in for a browser form with a chosen file. */
async function send(raw, h) {
  const before = globalThis.FormData
  globalThis.FormData = class { constructor() { return new Map([['replies', new File([raw], 'private name.json')], ['complete', 'on']]) } }
  try { return await submission({ dataset: { space: 'local' } }, h, h.accounts[0]) } finally { globalThis.FormData = before }
}
async function creator(t) {
  const app = await local(t, { now: () => now })
  const mira = app.visitor()
  await mira.register('mira')
  await mira.home({ ...setup, revision: 0 })
  return { mira, first: (await mira.home({ ...series, revision: 1 })).data }
}

test('a file without marked replies keeps its request and makes no claim', async t => {
  const { mira, first } = await creator(t)
  const body = await send(await example('reply-example'), first)
  assert.ok(!('disclosures' in body))
  const { data } = await mira.home(body)
  assert.equal(data.accounts[0].result.score, 125)
  assert.doesNotMatch(plain(workspace({ home: data })), /AI-assisted/)
})

test('the second example keeps 125 and shows 100 beside it, also after a reload', async t => {
  const { mira, first } = await creator(t)
  const raw = await example('reply-disclosure-example')
  const body = await send(raw, first)
  assert.deepEqual(Object.keys(body.disclosures), ['prior', 'current'])
  const sent = JSON.stringify(body)
  for (const p of JSON.parse(raw).posts) for (const r of p.replies) for (const value of [r.id, r.user, r.text, r.time]) assert.ok(!sent.includes(value), value)
  assert.ok(!sent.includes('private name'))
  assert.equal((await mira.home(body)).status, 200)
  const { data } = await mira.send('/api/workspace')
  const page = plain(workspace({ home: data }))
  assert.match(page, /Fictional reply file FAITH index 125/)
  assert.match(page, /Index 100 · 0% in reviewed responses per post\. The main index stays 125 under your usual filters/)
  assert.match(page, /Direction changes · \+25% with them, 0% without/)
  assert.match(page, /With a marked reply 0 5 No longer counted 0 5 Still counted 20 20 Still counted per post 4 4/)
  assert.doesNotMatch(page, /AI-generated|written by AI|AI percentage|undefined|NaN/)
})

test('marked and removed are separate, because an account may have another reply or be set aside already', () => {
  // Two accounts per post have a marked reply. One of them also wrote an ordinary one.
  const text = panel(report(five([6, 0, 0, 0, 0]), five([6, 0, 0, 0, 0]), { prior: five([2, 5, 0, 0, 0, 0]), current: five([0, 6, 0, 0, 0, 0]) }))
  assert.match(text, /With a marked reply 10 0 No longer counted 5 0 Still counted 25 30/)
})

test('marked replies that were set aside before change nothing, and the page does not say they were counted', () => {
  // One automatic reply on each post carries the mark.
  const result = report(five([4, 1, 0, 0, 0]), five([5, 1, 0, 0, 0]), { prior: five([1, 4, 0, 0, 0, 0]), current: five([1, 5, 0, 0, 0, 0]) })
  const text = panel(result)
  assert.match(text, /With a marked reply 5 5 No longer counted 0 0 Still counted 20 25/)
  assert.match(text, /Index 125 · \+25% [\s\S]*main index stays 125 under your usual filters/)
  assert.doesNotMatch(text, /includes these|Direction changes/)
})

test('a comparison that depends on one post says so', () => {
  const result = report(five([6, 0, 0, 0, 0]), five([6, 0, 0, 0, 0]), { prior: five([0, 6, 0, 0, 0, 0]), current: [[1, 5, 0, 0, 0, 0], ...Array(4).fill([0, 6, 0, 0, 0, 0])] })
  assert.equal(result.disclosureCheck.fragile, true)
  assert.match(panel(result), /Without these replies, the comparison depends on one post/)
})

test('a missing baseline gives its reason, and a true zero stays a zero', () => {
  const gone = report(five([4, 0, 0, 0, 0]), five([5, 0, 0, 0, 0]), { prior: five([4, 0, 0, 0, 0, 0]), current: five([0, 5, 0, 0, 0, 0]) })
  assert.equal(gone.disclosureCheck.score, null)
  const text = panel(gone)
  assert.ok(text.includes('Index unavailable · ' + gone.disclosureCheck.reason) && gone.disclosureCheck.reason)
  assert.match(text, /The main index stays 125/)
  assert.doesNotMatch(text, /Direction changes/)
  const zero = report(five([4, 0, 0, 0, 0]), five([5, 0, 0, 0, 0]), { prior: five([0, 4, 0, 0, 0, 0]), current: five([5, 0, 0, 0, 0, 0]) })
  assert.match(panel(zero), /Index 0 · −100%/)
})

test('a changed rule is used for the alternative too', () => {
  const input = [five([4, 0, 0, 2, 0]), five([5, 0, 0, 2, 0]), { prior: five([0, 4, 0, 0, 2, 0]), current: five([1, 4, 0, 0, 2, 0]) }]
  assert.match(panel(report(...input)), /Still counted 30 30/)
  const preview = report(...input, { decisions: { prompt: 'exclude' } })
  const page = plain(workspace({ home: home(report(...input)), preview }))
  assert.match(page, /· Preview FAITH index 125/)
  assert.match(page, /Still counted 20 20/)
})

test('the form says when to mark a reply and offers both examples', () => {
  const html = dialogue(home(null), { ...series1, source: 'empty' }, 'activity')
  assert.match(html, /href="\/reply-example\.json" download/)
  assert.match(html, /href="\/reply-disclosure-example\.json" download/)
  assert.match(plain(html), /Do not guess from the style/)
})
