import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { localReport } from './analysis.mjs'
import { local, series, setup } from './fixtures.mjs'
import { reduceActivity } from './public/local-activity.js'
import { dialogue, ruling, submission, workspace } from './public/workspace.js'

const raw = await readFile(new URL('./public/reply-example.json', import.meta.url), 'utf8')
const now = Date.UTC(2027, 0, 1)
const counts = (prior, current) => ({ complete: true, fictional: false, start: '2026-10-10', prior, current })
const five = row => Array(5).fill(row)
const plain = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const rows = { id: 'one', platform: 'YouTube', handle: '@mira', format: 'Shorts', distribution: 'organic', genres: ['Design'] }
function state(input, controls, more = {}) {
  const account = { ...rows, source: 'local', fictional: input.fictional, result: localReport(input, now, controls), ...more }
  return { home: { revision: 3, listed: false, profile: { name: 'Mira', craft: 'Printmaker' }, career: 'Mira', consentedAt: now, primary: 'one', accounts: [account], samples: [], providers: [], islandChoice: 0, islandOptions: [] } }
}
/** Stands in for a browser form with these fields. */
async function send(action, fields, home, account) {
  const before = globalThis.FormData
  globalThis.FormData = class { constructor() { return new Map(Object.entries(fields)) } }
  try { return await submission({ dataset: { space: action } }, home, account) } finally { globalThis.FormData = before }
}

test('only counts and the first day leave the form, and only after permission', async () => {
  const { home } = state(counts(five([4, 1, 0, 0, 0]), five([5, 1, 0, 0, 0])))
  const file = new File([raw], 'private name.json')
  await assert.rejects(send('local', { replies: file }, home, rows), /Confirm permission/)
  const body = await send('local', { replies: file, complete: 'on' }, home, rows)
  assert.deepEqual(Object.keys(body).sort(), ['action', 'complete', 'current', 'fictional', 'id', 'prior', 'revision', 'start'])
  const sent = JSON.stringify(body)
  const input = JSON.parse(raw)
  for (const p of input.posts) {
    assert.ok(!sent.includes(p.id) && !sent.includes(p.at))
    for (const r of p.replies) for (const value of [r.id, r.user, r.text, r.time]) assert.ok(!sent.includes(value), value)
  }
  assert.ok(!sent.includes('private name'))
  await assert.rejects(send('local', { replies: new File(['nonsense'], 'a.json'), complete: 'on' }, home, rows), /could not be read as JSON/)
})

test('a local report shows its source, all five groups and no evidence it does not have', () => {
  const input = counts(five([4, 1, 2, 3, 1]), five([5, 1, 0, 2, 1]))
  const s = state(input)
  const page = plain(workspace(s))
  assert.match(page, /Counts from your reply file/)
  assert.match(plain(workspace(state({ ...input, fictional: true }))), /Fictional reply file/)
  for (const [i, name] of ['At least one ordinary reply Counted', 'Only automatic replies Set aside', 'Only repeated ads Set aside', 'Only other shared wording Counted', 'Both kinds of repeats Counted'].entries()) {
    const { prior, current } = s.home.accounts[0].result
    assert.ok(page.includes(`${name} ${prior.buckets[i]} ${current.buckets[i]}`), name)
  }
  assert.doesNotMatch(page, /returned from|External works|Traffic checks|AI-generated|undefined|NaN|null/)
  assert.doesNotMatch(workspace(s), /name="generated"/)
  assert.match(page, /Before you act on this/)
})

test('the other wording rule is shown when it turns the result or removes the baseline', () => {
  const turned = state(counts(five([6, 0, 0, 0, 0]), five([5, 0, 0, 4, 0])))
  assert.match(plain(workspace(turned)), /Direction changes · Setting shared wording aside gives −16\.7%/)
  const empty = counts(five([1, 0, 0, 5, 0]), five([3, 0, 0, 4, 0]))
  assert.match(plain(workspace(state(empty))), /Baseline at risk · Setting shared wording aside leaves too little history/)
  assert.match(plain(workspace(state(empty, { decisions: { prompt: 'exclude' } }))), /Depends on the rule · Keeping shared wording gives/)
})

test('saving takes the rules of the preview, not the state of the checkboxes', async () => {
  const input = counts(five([4, 1, 2, 3, 1]), five([5, 1, 0, 2, 1]))
  const s = state(input)
  const chosen = await send('review', { prompt: 'on' }, s.home, s.home.accounts[0])
  assert.deepEqual(chosen, { revision: 3, id: 'one', decisions: { promotion: 'keep', prompt: 'exclude' } })
  s.preview = localReport(input, now, { decisions: chosen.decisions })
  assert.match(workspace(s), /data-do="space:keep"/)
  assert.deepEqual(ruling(s), { action: 'rules', ...chosen })
  s.preview = localReport(input, now)
  assert.doesNotMatch(workspace(s), /data-do="space:keep"/)
  // A fictional event log also has a setting for the market.
  const log = { ...s, preview: { ...s.preview, excludeGenerated: false }, home: { ...s.home, accounts: [{ ...s.home.accounts[0], source: 'sample' }] } }
  assert.equal(ruling(log).excludeGenerated, false)
})

test('the example gives 125 and its saved rules are still there after a reload', async t => {
  const app = await local(t, { now: () => now })
  const mira = app.visitor()
  await mira.register('mira')
  await mira.home({ ...setup, revision: 0 })
  let home = (await mira.home({ ...series, revision: 1 })).data
  const body = await send('local', { replies: new File([raw], 'a.json'), complete: 'on' }, home, home.accounts[0])
  home = (await mira.home(body)).data
  assert.equal(home.accounts[0].result.score, 125)
  assert.match(plain(workspace({ home })), /Fictional reply file FAITH index 125/)
  const decisions = { promotion: 'keep', prompt: 'exclude' }
  const preview = (await mira.send('/api/workspace/review', { revision: home.revision, id: home.accounts[0].id, decisions })).data
  const saved = await mira.home(ruling({ home, preview }))
  assert.equal(saved.status, 200)
  const again = (await mira.send('/api/workspace')).data
  assert.deepEqual(again.accounts[0].result.rules, { automation: 'exclude', ...decisions })
  assert.equal(reduceActivity(JSON.parse(raw), now).start, '2026-10-10')
})

test('the form explains what is needed before a file is chosen', () => {
  const { home } = state(counts(five([4, 1, 0, 0, 0]), five([5, 1, 0, 0, 0])))
  const html = dialogue(home, home.accounts[0], 'activity')
  assert.match(html, /href="\/reply-example\.json" download/)
  assert.match(plain(html), /never leave this device/)
  assert.match(html, /data-space="local"[\s\S]*name="complete" required/)
})
