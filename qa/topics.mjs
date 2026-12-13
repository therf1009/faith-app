// Run from a clean checkout with node qa/topics.mjs [--json]. No server,
// database or personal data. These are consistency checks on fictional inputs,
// not measurements of predictive accuracy or evidence of any real AI effect.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { insights, validateEvidence } from '../islands/insights.mjs'
import { reduceTopics } from '../islands/public/topic-activity.js'

const now = Date.parse('2026-12-13T00:00:00Z')
const totals = { cohortCases: 0, splitCases: 0, invalidCases: 0 }
const evidence = topics => ({ start: '2026-08-01', fictional: true, topics })
const run = (topics, artist = true) => insights(validateEvidence(evidence(topics), now), artist)
const one = (topic, artist) => run([topic], artist).topics[0]
const period = { posts: 5, views: 1000, viewers: 200, responses: 40, responders: 40,
  supporters: 8, aiAdded: null, aiLost: null }
const base = { name: 'Concerts', prior: period, current: period, returning: 20 }
const changed = fields => ({ ...base, current: { ...period, ...fields } })
const scores = t => [t.index, t.growth, t.loyalty, t.viewerLoyalty, t.potential, t.scout, t.viewGrowth, t.trend]
const near = (value, target) => assert.ok(Math.abs(value - target) <= 0.0500000001, 'Expected one decimal place of precision')
const invalid = t => {
  assert.throws(() => one(t), e => e.status === 400)
  totals.invalidCases++
}
const bounded = n => assert.ok(Number.isFinite(n) && n >= 0 && n <= 100, 'Expected a score in [0, 100]')

// Anchors for distinct meanings of zero, missing and out-of-scope evidence.
const control = scores(one(base))
assert.deepEqual(control, [100, 0, 50, null, 50, 47.5, 0, 'steady'])
assert.equal(one(base, false).scout, null)
assert.equal(one(changed({ supporters: null })).scout, null)
assert.equal(one(changed({ supporters: 0 })).scout, 42.5)
assert.equal(one(changed({ views: null })).trend, 'unknown')
assert.equal(one(changed({ views: 0, viewers: 0 })).viewGrowth, -100)
assert.equal(one(changed({ posts: 4 })).index, null)
assert.equal(one({ ...base, prior: { ...period, responders: 19 }, returning: 19 }).potential, null)
assert.equal(one({ ...base, returning: null }).loyalty, null)
const none = { posts: 5, responses: 0, responders: 0, supporters: 0, views: 0, viewers: 0 }
const quiet = { ...changed(none), returning: 0, returningViewers: 0 }
assert.deepEqual(scores(one(quiet)), [0, -100, 0, 0, 0, 0, -100, 'falling'])
assert.deepEqual(scores(one({ ...quiet, current: { ...quiet.current, posts: 0 } })),
  [null, null, null, null, null, null, null, 'unknown'])
assert.deepEqual(one(base).diagnosis, { added: null, lost: null, net: null, adjusted: null })
for (const partial of [{ aiAdded: 0 }, { aiLost: 10 }]) {
  const x = one(changed({ ...partial, basis: 'platform' }))
  assert.equal(x.diagnosis.net, null)
  assert.equal(x.diagnosis.adjusted, null)
  assert.deepEqual(scores(x), control)
}
for (const t of [{ ...base, returning: 41 }, { ...base, returningViewers: 201 },
  changed({ responses: 201 }), changed({ supporters: 41 }), changed({ viewers: 1001 }),
  changed({ aiAdded: 0 }), changed({ aiAdded: 1001, basis: 'platform' })]) invalid(t)

// Hold everything except overlap fixed, then sweep support coverage. Scaling
// reach cannot turn a viral example into one with a more loyal audience.
for (const n of [20, 33, 80]) for (const posts of [5, 11]) for (const perFan of [1, 2, 5]) {
  const prior = { ...period, responders: n, responses: 2 * n, supporters: n }
  for (const returningViewers of [null, 0, 100, 200]) {
    const earlier = new Map()
    for (const supporters of [0, Math.floor(n / 2), n]) {
      const current = { ...prior, posts, responses: perFan * n, supporters }
      let last
      for (let returning = 0; returning <= n; returning++) {
        const input = { ...base, prior, current, returning, returningViewers }
        const t = one(input)
        totals.cohortCases++
        bounded(t.potential)
        bounded(t.scout)
        assert.equal(t.loyalty, 100 * returning / n)
        assert.equal(t.viewerLoyalty, returningViewers === null ? null : returningViewers / 2)
        assert.ok(Math.abs(t.index - 100 - t.growth) < 1e-8)
        if (last) {
          assert.ok(t.potential > last.potential && t.scout > last.scout, 'Higher overlap must help both scores')
          assert.equal(t.index, last.index)
        }
        if (earlier.has(returning)) {
          const lessSupport = earlier.get(returning)
          assert.ok(t.scout > lessSupport.scout, 'More documented support must help Scout here')
          assert.equal(t.potential, lessSupport.potential)
        }
        earlier.set(returning, t)
        last = t
      }
    }
  }
}
let lastViewer
for (const returningViewers of [0, 40, 100, 160, 200]) {
  const x = one({ ...base, returningViewers })
  if (lastViewer) assert.ok(x.potential > lastViewer.potential)
  assert.equal(x.scout, control[5])
  lastViewer = x
}
const full = { ...period, supporters: 40 }
const highest = one({ ...base, prior: full, current: { ...full, responses: 80 }, returning: 40, returningViewers: 200 })
assert.deepEqual([highest.potential, highest.scout], [100, 100])
const surge = one({ ...changed({ views: 1e12, responders: 10000, responses: 30000 }), returning: 0 })
const loyal = one({ ...base, returning: 40 })
assert.ok(loyal.scout > surge.scout && loyal.potential > surge.potential)
const scaled = changed({ posts: 10, responses: 80, views: 2000 })
assert.deepEqual(scores(one(scaled)), control)
const rising = { ...changed({ views: 2000 }), name: 'Dance' }
const faster = { ...changed({ views: 3000 }), name: 'Music' }
const ordered = run([base, rising, faster]), reversed = run([faster, rising, base])
assert.equal(ordered.leader, 'Music')
assert.equal(reversed.leader, ordered.leader)
assert.deepEqual(reversed.topics.toReversed(), ordered.topics)
assert.equal(run([faster, { ...faster, name: 'Tie' }]).leader, null)

// Enumerate all binary count outcomes for two independent, equal-arm
// comparisons with one to three slots per arm. Pool totals to check the net
// and replace only tested views with two copies of the control count.
const arms = []
for (let slotsPerArm = 1; slotsPerArm <= 3; slotsPerArm++)
  for (let withAI = 0; withAI <= slotsPerArm; withAI++)
    for (let control = 0; control <= slotsPerArm; control++) arms.push({ slotsPerArm, withAI, control })
const split = segments => changed({ basis: 'experiment', split: { randomized: true, disjoint: true, segments } })
const sum = (rows, key) => rows.reduce((n, r) => n + r[key], 0)
const direction = rows => Math.sign(sum(rows, 'withAI') - sum(rows, 'control'))
function verify(segments) {
  const t = one(split(segments))
  const { added, lost, net, adjusted } = t.diagnosis
  const tested = sum(segments, 'withAI'), reference = sum(segments, 'control')
  const shared = segments.reduce((n, s) => n + Math.min(s.withAI, s.control), 0)
  const sensitive = segments.length === 1 ? null :
    segments.some((_, i) => direction(segments.filter((_, j) => i !== j)) !== direction(segments))
  assert.equal(added, tested - shared)
  assert.equal(lost, reference - shared)
  assert.equal(net, tested - reference)
  assert.equal(adjusted, (period.views - tested - reference) + 2 * reference)
  assert.deepEqual(t.comparison, { segments: segments.length, coveredViews: tested + reference, sensitive })
  assert.deepEqual(scores(t), control)
  assert.deepEqual(scores(one(changed({ aiAdded: added, aiLost: lost, basis: 'platform' }))), control)
  totals.splitCases++
}
for (const a of arms) {
  verify([a])
  for (const b of arms) verify([a, b])
}
verify(arms.slice(-8))
verify([{ slotsPerArm: 1000, withAI: 500, control: 500 }])
for (const rows of [[], Array(9).fill(arms[0]), [{ slotsPerArm: 1, withAI: 2, control: 0 }],
  [{ slotsPerArm: 1000, withAI: 501, control: 500 }]]) invalid(split(rows))

const single = split([arms[0]]).current
for (const flag of ['randomized', 'disjoint']) invalid(changed({ ...single, split: { ...single.split, [flag]: false } }))
invalid(changed({ ...single, aiAdded: 1 }))

// Independently tally the bundled file. All its replies are short, eligible,
// non-promotional examples with explicit support flags. Assert that premise
// before using simple set cardinalities as the reference for this fixture.
const file = JSON.parse(readFileSync(new URL('../islands/public/topic-example.json', import.meta.url)))
assert.equal(file.fictional, true)
const reduced = reduceTopics(file, now)
const cutoff = Date.parse(file.start) + 28 * 86400000
function tally(posts) {
  const ids = new Set(), support = new Set()
  let responses = 0
  for (const p of posts) {
    const seen = new Set()
    for (const r of p.replies) {
      const age = Date.parse(r.time) - Date.parse(p.at)
      assert.ok(age >= 0 && age < 7 * 86400000 && r.user !== 'creator' && !r.bot)
      assert.ok(r.text.match(/\p{L}+/gu).length < 8 && typeof r.supportive === 'boolean')
      ids.add(r.user)
      seen.add(r.user)
      if (r.supportive) support.add(r.user)
    }
    responses += seen.size
  }
  return { ids, counts: { posts: posts.length, views: sum(posts, 'views'), viewers: null,
    responses, responders: ids.size, supporters: support.size, aiAdded: null, aiLost: null } }
}
const topics = Array.from(new Set(file.posts.map(p => p.topic)), name => {
  const posts = file.posts.filter(p => p.topic === name)
  const a = tally(posts.filter(p => Date.parse(p.at) < cutoff))
  const b = tally(posts.filter(p => Date.parse(p.at) >= cutoff))
  const returning = a.ids.size + b.ids.size - new Set([...a.ids, ...b.ids]).size
  return { name, prior: a.counts, current: b.counts, returning, returningViewers: null }
})
assert.deepEqual(reduced, { start: file.start, fictional: true, topics })
const report = insights(validateEvidence(reduced, now), true)
assert.deepEqual(report.topics.map(t => [t.name, t.index, t.loyalty, t.viewGrowth]), [
  ['Art', 125, 75, 50], ['Music', 100, 30, -20],
])
assert.equal(report.leader, 'Art')
// For Art, 15 of 20 responders returned. The lower support count is ten.
// Its 125 index gives a potential of 71.25 and Scout of 70.625 before rounding.
near(report.topics[0].potential, 71.25)
near(report.topics[0].scout, 70.625)
const fixture = report.topics.map(({ name, index, loyalty, viewGrowth, potential, scout }) =>
  ({ name, index, loyalty, viewGrowth, potential, scout }))
const scope = 'Synthetic consistency checks only. These cannot establish AI causation or predict future fan support.'
if (process.argv.includes('--json')) console.log(JSON.stringify({ totals, fixture, scope }, null, 2))
else {
  console.table(fixture)
  console.log(totals)
  console.log(scope)
}
