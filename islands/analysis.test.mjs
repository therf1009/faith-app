import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { DAY } from '../cases.mjs'
import { analyze } from '../engine.mjs'
import { scenarioError } from '../scenario.mjs'
import { summary } from './analysis.mjs'
import { creators } from './creators.mjs'
import { designRequest, applyDesign, identity } from './design.mjs'
import { local, series, setup } from './fixtures.mjs'
import { loadSeed } from './seed.mjs'
import { openFile } from './storage.mjs'

const counts = {
  action: 'summary', complete: true, start: '2026-10-10',
  prior: [[5,4],[4,4],[5,4],[4,4],[6,4]], current: [[7,6],[6,6],[6,6],[7,6],[6,6]],
}
const asOf = Date.parse('2026-12-12T00:00:00Z')
const review = '/api/workspace/review'

test('all twenty logs meet the shared contract and prompt sensitivity matches a full rerun in both directions', () => {
  const flipped = []
  for (const creator of loadSeed().creators) {
    const log = JSON.parse(creator.log)
    assert.equal(scenarioError(log), undefined)
    const run = (prompt, promotion) => analyze({ id: 'demo', consent: true, decisions: { prompt, promotion } }, [log])
    for (const promotion of ['keep','exclude']) {
      const first = run('keep', promotion), second = run('exclude', promotion)
      for (const [actual, alt] of [[first,second],[second,first]]) {
        const s = actual.promptSensitivity
        assert.equal(s.alternative, alt.rules.prompt)
        assert.equal(s.score, alt.score)
        assert.equal(s.filteredGrowth, alt.filteredGrowth)
        assert.equal(s.directionChanged, actual.score == null || alt.score == null ? null :
          Math.sign(actual.filteredGrowth) !== Math.sign(alt.filteredGrowth))
      }
      if (promotion === 'exclude' && first.promptSensitivity.directionChanged) flipped.push(creator.roster.id)
    }
  }
  assert.deepEqual(flipped, ['sorina'])
})

test('source-marked automation, changed traffic and an external generation surge cannot lower the reviewed score', () => {
  const original = creators.find(p => p.id === 'sorina')
  const fixture = structuredClone(original)
  const [a, b] = fixture.periods
  const run = item => analyze({ consent: true, id: item.id }, [item])
  const base = run(original)
  const post = b.posts[0]
  for (let i = 0; i < 1000; i++) {
    b.replies.push({ id: 'auto-extra' + i, post: post.id, user: 'service-' + i, bot: true, text: 'automatic service', time: post.at + 1 })
    b.feed.push({ id: 'other-' + i, publisher: 'other', origin: 'generated', disclosure: 'Fully generated video.', requests: [] })
  }
  b.traffic.views = a.traffic.views * 20
  b.traffic.seconds = a.traffic.seconds / 10
  const changed = run(fixture)
  assert.equal(changed.current.observed - base.current.observed, 1000)
  assert.equal(changed.score, base.score)
  assert.equal(changed.marketGrowth, base.marketGrowth)
  assert.notEqual(changed.unfilteredGrowth, base.unfilteredGrowth)
  assert.ok(changed.activity.some(a => a.flag))
  b.replies.push({ ...b.replies.at(-1), id: 'valid-one', text: 'It is too dark.', bot: false })
  assert.equal(run(fixture).current.filtered, base.current.filtered + 1)
})

test('manual pairs count zero posts correctly and keep absence distinct from a measured zero', () => {
  const r = summary(counts, asOf)
  assert.deepEqual([r.prior.rate, r.current.rate, r.score, r.loyalty, r.marketGrowth], [4, 6, 150, null, null])
  assert.deepEqual([r.prior.start, r.current.end], ['2026-10-10','2026-12-04'])
  assert.deepEqual(r.sensitivity, { checked: 10, directionChanges: 0, undefinedChecks: 0, lowest: 150, highest: 150 })
  const zero = Array.from({ length: 5 }, () => [0,0])
  assert.equal(summary({ ...counts, current: zero }, asOf).score, 0)
  assert.equal(summary({ ...counts, current: [] }, asOf).score, null)
  assert.equal(summary({ ...counts, prior: zero }, asOf).score, null)
  assert.equal(summary({ ...counts, current: [...counts.current, ...counts.current] }, asOf).score, 150)
  assert.equal(summary({ ...counts, prior: [[20,20], ...zero.slice(1)] }, asOf).sensitivity.undefinedChecks, 1)
  // The missing baseline has no direction. The other nine checks stay below 100.
  const limited = summary({ ...counts, prior:[[20,20],...zero.slice(1)], current:Array(5).fill([2,2]) }, asOf)
  assert.deepEqual(limited.sensitivity, { checked:10, directionChanges:0, undefinedChecks:1, lowest:40, highest:50 })
  assert.ok(limited.fragile)
  assert.throws(() => summary(counts, asOf - 1), /seven/)
  for (const patch of [{ start: '2025-02-29' }, { complete: false }, { prior: [[0,2]] }, { current: Array(257).fill([1,0]) },
    { current: [[1.1,1]] }, { current: [['2',1]] }, { current: [[1,-1]] }, { current: [[1,1,1]] }, { start: '2027-01-01' }]) {
    assert.throws(() => summary({ ...counts, ...patch }, asOf + DAY))
  }
})

test('island choices use only bounded art data, remain stable and cannot smuggle profile or score into a request', () => {
  const home = { ...setup, member_id: 'sample-uuid', goal: 'PRIVATE', name: 'PRIVATE' }
  const first = identity(home, [series])
  assert.deepEqual(identity(home, [{ ...series, handle: '@different' }]), first)
  assert.equal(first.island.motif, 'studio')
  assert.notEqual(identity({ ...home, member_id: 'other' }, [series]).island.seed, first.island.seed)
  for (const [craft, motif] of [['Bucătar cooking', 'kitchen'], ['gamer','arcade'], ['cântăreț','stage'], ['Fitness','trail'], ['Flori','garden']]) {
    assert.equal(identity({ ...home, craft }, []).island.motif, motif)
  }
  const spec = first.island
  const request = designRequest({ ...spec, goal: home.goal, prompt: 'PRIVATE' })
  assert.doesNotMatch(JSON.stringify(request), /PRIVATE|miraprints|sample-uuid|youtube/i)
  assert.throws(() => designRequest({ ...spec, motif: 'PRIVATE' }))
  const safe = { palette: 'honey', motif: 'studio', landform: 'ridge', accents: ['prints','leaves'] }
  assert.deepEqual(applyDesign(spec, JSON.stringify(safe)), { ...spec, ...safe, method: 'model' })
  for (const output of ['unknown', 'null', '[]', '{}', 'x'.repeat(513),
    ...[{ score: 200 }, { palette: '<svg>' }, { motif: 'trail' }, { accents: ['flags','flags'] }, { seed: -1 }].map(p => JSON.stringify({ ...safe, ...p }))]) {
    assert.equal(applyDesign(spec, output), spec)
  }
})

test('private sample review is reversible, isolated and distinct from personal summary evidence', async t => {
  const app = await local(t, { now: () => asOf })
  const a = app.visitor(), b = app.visitor()
  await a.register('a')
  await b.register('b')
  await a.home({ ...setup, revision: 0 })
  const before = (await a.home({ ...series, revision: 1 })).data
  const id = before.primary
  const post = (body, revision = 2) => a.home({ id, revision, ...body })
  const preset = (await post({ action: 'sample', sample: 'sorina' })).data
  const report = preset.accounts[0].result
  assert.equal(preset.career, before.career)
  assert.deepEqual(preset.island, before.island)
  assert.equal(preset.accounts[0].source, 'sample')
  assert.equal(report.promptSensitivity.directionChanged, true)
  assert.equal(report.score, (await a.send('/api/analyze', { id: 'sorina', consent: true })).data.score)
  assert.equal((await b.send(review, { id, revision: 0 })).status, 403)
  await b.home({ ...setup, revision: 0 })
  assert.equal((await b.send(review, { id, revision: 1 })).status, 404)
  assert.equal((await a.send(review, { id, revision: 3, decisions: { automation: 'keep' } })).status, 400)
  const temp = (await a.send(review, { id, revision: 3, decisions: { prompt: 'exclude' } })).data
  assert.equal(temp.score, report.promptSensitivity.score)
  const unfiltered = (await a.send(review, { id, revision: 3, excludeGenerated: false })).data
  assert.equal(unfiltered.score, report.score)
  assert.equal(unfiltered.marketGrowth, report.unfilteredGrowth)
  assert.deepEqual((await a.home()).data, preset)
  assert.equal((await post({ action: 'sample', sample: 'notocto' }, 3)).status, 404)
  const scenario = JSON.parse(readFileSync(new URL('../data/synthetic-creators/datasets/vlad.json', import.meta.url)))
  assert.equal((await post({ action: 'import', scenario: { ...scenario, fictional: false } }, 3)).status, 400)
  assert.equal((await post({ action: 'import', scenario: { ...scenario, apiKey: 'no' } }, 3)).status, 400)
  const custom = (await post({ action: 'import', scenario }, 3)).data
  assert.equal(custom.accounts[0].source, 'fictional')
  assert.equal(custom.accounts[0].result.score, analyze({ consent: true, id: 'demo' }, [scenario]).score)
  const manual = (await post(counts, 4)).data
  assert.equal(manual.accounts[0].result.score, 150)
  assert.match(manual.career, /rose 50/)
  assert.equal((await a.send(review, { id, revision: 5 })).status, 400)
  assert.equal((await post({ ...counts, complete: false }, 5)).status, 400)
  assert.deepEqual((await a.home()).data, manual)
  const next = (await a.home({ ...series, revision: 5, platform: 'TikTok' })).data
  assert.equal(next.accounts[1].result, null)
  const clear = (await post({ action: 'clear' }, 6)).data
  assert.equal(clear.accounts[0].result, null)
  assert.doesNotMatch(clear.career, /50/)
  await post(counts, 7)
  const revoked = (await a.home({ action: 'revoke', revision: 8, confirm: true })).data
  assert.equal(revoked.career, null)
  assert.equal(revoked.island, null)
  const db = openFile(join(app.dataDir, 'faith.sqlite'))
  try {
    assert.equal(db.prepare('SELECT count(*) n FROM channel_evidence').get().n, 0)
    assert.equal(db.prepare('SELECT count(*) n FROM channels').get().n, 0)
  } finally { db.close() }
})
