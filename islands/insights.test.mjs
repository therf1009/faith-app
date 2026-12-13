import assert from 'node:assert/strict'
import test from 'node:test'
import { Refusal } from './auth.mjs'
import { insights, validateEvidence } from './insights.mjs'

const closed = Date.parse('2026-12-12T00:00:00Z')
const period = { posts: 5, views: 1000, viewers: 200, responses: 40, responders: 20,
  supporters: 10, aiAdded: null, aiLost: null }
const topic = (name = 'Music', prior = {}, current = {}, extra = {}) => ({
  name, prior: { ...period, ...prior }, current: { ...period, ...current }, returning: 15, ...extra,
})
const input = (...topics) => ({ start: '2026-10-10', fictional: true, topics })
const run = (...topics) => insights(validateEvidence(input(...topics), closed), true)
const one = t => run(t).topics[0]
const invalid = (evidence, at = closed) => assert.throws(() => validateEvidence(evidence, at),
  err => err instanceof Refusal && err.status === 400)

test('topic evidence is a bounded, closed aggregate schema with a full follow-up week', () => {
  const valid = input(topic('  Pian   şi  voce '))
  const evidence = validateEvidence(valid, closed)
  assert.equal(evidence.topics[0].name, 'Pian şi voce')
  assert.equal(evidence.topics[0].returningViewers, null)
  assert.deepEqual(validateEvidence(evidence, closed), evidence)
  valid.topics[0].prior.views = 9
  assert.equal(evidence.topics[0].prior.views, 1000)
  invalid(evidence, closed - 1)
  for (const start of ['2026-02-29', '2026-1-01', '1969-12-31', '2026-10-11', 'bad', 1]) invalid({ ...evidence, start })
  for (const bad of [null, [], {}, input(), { ...evidence, fictional: 1 }, { ...evidence, email: 'private' },
    input({ ...topic(), artist: true }), input(null), input({}), input(topic('ART'), topic('Ａrt ')),
    input(topic('Green tea'), topic(' green   tea ')), input(topic('<tag>')), input(topic(' ')),
    input(topic('a'.repeat(49))), input(topic('A\u202eB')), input(...Array.from({ length: 9 }, (_, i) => topic('A' + i)))]) invalid(bad)
})

test('infeasible totals, unknown fields and cross-period overlaps fail closed', () => {
  for (const bad of [{ responses: '40' }, { supporters: -1 }, { viewers: 2000 }, { responses: 101 }, { responders: 41 },
    { supporters: 21 }, { posts: 257 }, { posts: 0 }, { posts: 4.5 }, { views: NaN }, { viewers: Infinity },
    { views: 1e12 + 1 }, { supporters: undefined }, { responses: null }, { replies: [] }]) {
    invalid(input(topic('Art', bad)))
    invalid(input(topic('Art', {}, bad)))
  }
  for (const extra of [{ returning: 21 }, { returning: -1 }, { returning: 1.5 }, { returningViewers: 201 }]) {
    invalid(input(topic('Art', {}, {}, extra)))
  }
  invalid(input(topic('Art', { viewers: null }, {}, { returningViewers: 0 })))
  invalid(input(topic('Art', {}, { viewers: null }, { returningViewers: 0 })))
  const partial = topic()
  delete partial.prior.aiLost
  invalid(input(partial))
  // Responders and distinct viewers can use different units and availability.
  assert.equal(one(topic('Tiny measured reach', { views: 4, viewers: 2 })).loyalty, 75)
})

test('posting volume and view changes stay separate from the FAITH response index', () => {
  const rising = topic('Live', {}, { posts: 10, views: 3000, responses: 60 })
  const flat = topic('Studio', {}, { posts: 6, views: 1200, responses: 48 })
  const falling = topic('Tour', {}, { posts: 10, views: 1200, responses: 80 })
  const { topics, leader } = run(rising, flat, falling)
  assert.equal(leader, 'Live')
  assert.deepEqual(topics.map(t => [t.index, t.growth, t.viewGrowth, t.trend]), [
    [75, -25, 50, 'rising'], [100, 0, 0, 'steady'], [100, 0, -40, 'falling'],
  ])
  assert.equal(run(falling, flat).leader, null)
  const tie = topic('Sound', {}, { views: 1500 })
  assert.equal(run(rising, tie).leader, null)
  assert.equal(run(tie, rising).leader, null)
  const sparse = topic('One viral post', {}, { views: 1000000, posts: 2 })
  assert.equal(run(sparse, rising).leader, 'Live')
  assert.equal(one(sparse).viewGrowth, null)
  assert.equal(one(topic('Missing', {}, { views: null })).trend, 'unknown')
  assert.equal(one(topic('No baseline', { views: 0, viewers: 0 })).trend, 'unknown')
  assert.equal(one(topic('Zero', {}, { views: 0, viewers: 0 })).viewGrowth, -100)
})

test('potential weights responder overlap first, with optional separately measured viewer overlap', () => {
  const baseline = one(topic())
  assert.equal(baseline.loyalty, 75)
  assert.equal(baseline.viewerLoyalty, null)
  assert.equal(baseline.potential, 67.5)
  assert.equal(baseline.scout, 70)
  const low = one(topic('Known low', {}, {}, { returningViewers: 0 }))
  const high = one(topic('Known high', {}, {}, { returningViewers: 200 }))
  assert.deepEqual([low.viewerLoyalty, low.potential, high.viewerLoyalty, high.potential], [0, 60, 100, 70])
  assert.equal(high.scout, low.scout)
  const tiny = one(topic('Small', { viewers: 2 }, {}, { returningViewers: 1 }))
  assert.equal(tiny.viewerLoyalty, 50)
  assert.equal(tiny.potential, baseline.potential)
  const noReturn = one(topic('Transient', {}, {}, { returning: 0, returningViewers: 200 }))
  assert.equal(noReturn.loyalty, 0)
  assert.equal(noReturn.potential, 25)
})

test('Scout requires artist status and support in both periods, and values loyalty above viral activity', () => {
  const e = validateEvidence(input(topic()), closed)
  for (const actor of [undefined, false, 1, 'true', {}]) assert.equal(insights(e, actor).topics[0].scout, null)
  const fanbase = one(topic('Live', {}, { views: 500 }, { returning: 20 }))
  const viral = one(topic('Viral', {}, { views: 1e12, responders: 1000, responses: 5000 }, { returning: 1 }))
  assert.ok(fanbase.scout > viral.scout && fanbase.potential > viral.potential)
  for (const missing of [topic('A', { supporters: null }), topic('B', {}, { supporters: null })]) {
    const { scout, potential } = one(missing)
    assert.equal(scout, null)
    assert.equal(potential, 67.5)
  }
  assert.equal(one(topic('No support', {}, { supporters: 0 })).scout, 57.5)
  const complete = one(topic('Max', { supporters: 20 }, { supporters: 20, responses: 80 }, { returning: 20 }))
  assert.deepEqual([complete.scout, complete.potential], [100, 100])
})

test('a known decline to zero, missing overlap and insufficient cohorts are distinct', () => {
  const quiet = { responses: 0, responders: 0, supporters: 0, viewers: 0, views: 0 }
  const stopped = one(topic('Zero', {}, quiet, { returning: 0 }))
  assert.deepEqual([stopped.index, stopped.loyalty, stopped.scout, stopped.potential], [0, 0, 0, 0])
  const noPosts = one(topic('No posts', {}, { ...quiet, posts: 0 }, { returning: 0 }))
  assert.deepEqual([noPosts.index, noPosts.loyalty, noPosts.scout, noPosts.potential], [null, null, null, null])
  const unknown = one(topic('Unknown overlap', {}, {}, { returning: null }))
  assert.deepEqual([unknown.index, unknown.loyalty, unknown.potential, unknown.scout], [100, null, null, null])
  const oneFan = one(topic('Many posts', { posts: 20, responses: 20, responders: 1, supporters: 1 }, {}, { returning: 1 }))
  assert.deepEqual([oneFan.index, oneFan.loyalty, oneFan.potential, oneFan.scout], [800, 100, null, null])
  assert.equal(one(topic('Sparse', { posts: 4 })).index, null)
  assert.equal(one(topic('Sparse', { responders: 19, responses: 19 })).index, null)
})

test('AI diagnosis preserves unknown effects and requires a declared source for each period', () => {
  const unknown = one(topic('Unmeasured', {}, { views: 1e12 }))
  assert.deepEqual(unknown.diagnosis, { added: null, lost: null, net: null, adjusted: null })
  const basis = 'experiment'
  const a = one(topic('Added', {}, { aiAdded: 40, basis }))
  assert.deepEqual(a.diagnosis, { added: 40, lost: null, net: null, adjusted: null })
  const b = one(topic('Lost', {}, { aiLost: 40, basis: 'platform' }))
  assert.deepEqual(b.diagnosis, { added: null, lost: 40, net: null, adjusted: null })
  for (const [aiAdded, aiLost, net, adjusted] of [[0, 0, 0, 1000], [100, 25, 75, 925], [20, 2000, -1980, 2980]]) {
    const reported = one(topic('Compared', { aiLost: 1000, basis }, { aiAdded, aiLost, basis }))
    assert.deepEqual(reported.diagnosis, { added: aiAdded, lost: aiLost, net, adjusted })
    assert.deepEqual([reported.index, reported.potential, reported.scout], [100, 67.5, 70])
    assert.equal(reported.current.basis, basis)
    assert.equal(reported.trend, 'steady')
  }
  for (const bad of [{ basis }, { aiAdded: 0 }, { aiLost: 10 }, { aiLost: 1, basis: 'guess' },
    { aiAdded: 1001, basis }, { views: null, aiLost: 11, basis }]) {
    invalid(input(topic('AI', bad)))
    invalid(input(topic('AI', {}, bad)))
  }
})

test('equal-arm differences stay local to the measured groups, mark instability and never move scores',()=>{
  const groups = [{slotsPerArm:300,withAI:240,control:150},{slotsPerArm:400,withAI:150,control:185}]
  const split = {randomized:true,disjoint:true,segments:groups}
  const group = s => topic('Dance',{},{basis:'experiment',split:s})
  const r = one(group(split))
  assert.deepEqual(r.diagnosis,{added:90,lost:35,net:55,adjusted:945})
  assert.deepEqual(r.comparison,{segments:2,coveredViews:725,sensitive:true})
  const flip = one(group({...split,segments:groups.map(g=>({...g,withAI:g.control,control:g.withAI}))}))
  assert.deepEqual(flip.diagnosis,{added:35,lost:90,net:-55,adjusted:1055})
  const no = one(topic())
  for(const key of ['potential','scout','index','trend','viewGrowth','loyalty']) {
    assert.equal(r[key],no[key])
    assert.equal(flip[key],no[key])
  }
  const reversed=one(group({...split,segments:groups.toReversed()}))
  assert.deepEqual(reversed.diagnosis,r.diagnosis)
  assert.deepEqual(reversed.comparison,r.comparison)
  const single = one(group({...split,segments:groups.slice(0,1)}))
  assert.equal(single.comparison.sensitive,null)
  assert.equal(single.diagnosis.lost,0)
  const clean=validateEvidence(input(group(split)),closed)
  assert.deepEqual(validateEvidence(clean,closed),clean)
})

test('incomplete assignment, impossible experimental totals and mixing estimates are rejected',()=>{
  const valid = {slotsPerArm:600,withAI:5,control:20}
  const base={disjoint:true,randomized:true,segments:[valid]}
  const split=(edit,changes={})=>input(topic('Dance',{},{basis:'experiment',split:{...base,...edit},...changes}))
  for (const edit of [{disjoint:false},{randomized:false},{segments:[]},{segments:Array(9).fill(valid)},{id:'private'}]) invalid(split(edit))
  for (const row of [null, {...valid,slotsPerArm:0},{...valid,control:601},{...valid,withAI:27.5},
    {...valid,control:-1},{...valid,withAI:600,control:600},{...valid,raw:'extra'}]) invalid(split({segments:[row]}))
  for (const bad of [{views:null},{aiAdded:10},{aiLost:20},{basis:'platform'}]) invalid(split({},bad))
})
