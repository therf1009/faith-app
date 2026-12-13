import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { analyze, eligible } from '../engine.mjs'
import { insights, validateEvidence } from './insights.mjs'
import { reduceTopics } from './public/topic-activity.js'
import { loadSeed } from './seed.mjs'

const start = '2026-10-10'
const first = Date.parse(start + 'T00:00:00Z')
const day = 86_400_000
const closed = first + 63 * day
const utc = ms => new Date(ms).toISOString()
const file = posts => ({ start, posts, version: 1, fictional: true })
const example = (name = 'reply-example') => JSON.parse(readFileSync(new URL('./public/' + name + '.json', import.meta.url)))
const reduced = input => {
  const aggregate = reduceTopics(input, closed)
  assert.deepEqual(validateEvidence(aggregate, closed), aggregate)
  return aggregate
}

test('existing reply files reduce to one topic without leaking text, aliases, times or disclosures', () => {
  const counts = { posts: 5, views: null, viewers: null, supporters: null, aiAdded: null, aiLost: null }
  for (const name of ['reply-example', 'reply-disclosure-example']) {
    const input = example(name)
    input.posts[0].replies[0].text = 'PRIVATE-TRACER'
    const result = reduced(input)
    assert.deepEqual(result, { start, fictional: true, topics: [{
      name: 'All posts', returning: 4, returningViewers: null,
      prior: { ...counts, responses: 20, responders: 4 },
      current: { ...counts, responses: 25, responders: 5 },
    }] })
    const [row] = insights(result, true).topics
    assert.deepEqual([row.index, row.loyalty, row.viewerLoyalty, row.scout], [125, 100, null, null])
  }
})

test('all twenty synthetic cases reconcile to FAITH for reviewed responses and distinct returning accounts', () => {
  const fixtures = loadSeed().creators
  assert.equal(fixtures.length, 20)
  for (const { log } of fixtures) {
    const data = JSON.parse(log)
    // The local importer rejects duplicate ids rather than dropping them.
    // Use the fixture's eligible records to build the equivalent export.
    const posts = data.periods.flatMap((period, i) => {
      const rows = eligible(period, i)
      return period.posts.map(({ id, at }) => ({
        id, at: utc(at), topic: 'Series',
        replies: rows.filter(r => r.post === id).map(({ post, time, ...r }) => ({ ...r, time: utc(time) })),
      }))
    })
    const [row] = insights(reduced(file(posts))).topics
    const engine = analyze({ id: data.id, consent: true }, [data])
    assert.deepEqual([row.prior.responses, row.current.responses, row.prior.responders, row.current.responders,
      row.returning, row.loyalty, row.index], [engine.prior.filtered, engine.current.filtered, engine.loyalty.previous,
      engine.loyalty.current, engine.loyalty.returning, engine.loyalty.returnRate, engine.score], data.name)
  }
})

test('one coordinated phrase can cross topics, while every responder counts once per post and once per topic cohort', () => {
  const at = utc(first)
  const posts = ['Art', ' Art ', 'Music'].map((topic, i) => ({ topic, id: 'p' + i, at, views: 10, replies: [] }))
  const ad = 'Click for free followers on your next social post'
  const prompt = 'Please feature another flower painting with a red bird'
  for (let n = 0; n < 5; n++) {
    const replies = posts[n % 3].replies
    replies.push({ id: 'ad' + n, text: ad, user: 'promo' + n, time: at, supportive: true })
    replies.push({ id: 'prompt' + n, text: prompt, user: 'fan' + n, time: at, supportive: false })
  }
  posts[0].replies.push(
    { id: 'also', user: 'fan0', text: 'another reply', time: at, supportive: true },
    { id: 'bot', user: 'fan3', text: 'automatic', time: at, bot: true, supportive: true },
    { id: 'author', user: 'creator', text: 'author', time: at },
  )
  posts[1].replies.push({ id: 'again', user: 'fan0', text: 'same user another post', time: at, supportive: true })
  const later = utc(first + 28 * day)
  posts.push({ topic: 'art', id: 'later', at: later, views: 10, replies: [
    { id: 'back', user: 'fan0', text: 'returned', time: later, supportive: true },
    { id: 'different', user: 'fan2', text: 'came from music', time: later, supportive: false },
    { id: 'other', user: 'promo1', text: 'previously excluded', time: later, supportive: false },
  ] })
  const copy = structuredClone(posts)
  const [art, music] = reduced(file(posts)).topics
  assert.deepEqual(posts, copy)
  assert.deepEqual([art.name, art.prior.views, art.prior.responses, art.prior.responders, art.prior.supporters,
    art.current.responders, art.current.supporters, art.returning], ['Art', 20, 5, 4, 1, 3, 1, 1])
  assert.deepEqual([music.prior.responses, music.prior.supporters, music.current.posts,
    music.current.views, music.returning], [1, 0, 0, null, null])
})

test('support and first-week views need complete coverage separately in each period and topic', () => {
  const input = example()
  for (const p of input.posts) {
    p.topic = 'Prints'
    p.views = 0
    for (const r of p.replies) if (!r.bot) r.supportive = false
  }
  input.posts[1].views = 80
  delete input.posts[2].views
  input.posts[3].replies[0].supportive = true
  const run = () => reduced(input).topics[0]
  assert.deepEqual([run().prior.supporters, run().current.supporters, run().prior.views, run().current.views], [1, 0, null, 0])
  delete input.posts[2].replies[3].supportive
  assert.equal(run().prior.supporters, null)
  input.posts[2].views = 10
  assert.equal(run().prior.views, 90)
})

test('first-week and publishing boundaries use UTC half-open intervals even across a window change', () => {
  const at = first + 28 * day - 1
  const posts = [
    { id: 'a', at: utc(at), replies: [
      { id: 'last', user: 'returner', text: 'just in', time: utc(at + 7 * day - 1) },
      { id: 'late', user: 'late', text: 'outside', time: utc(at + 7 * day) },
    ] },
    { id: 'b', at: utc(at + 1), replies: [{ id: 'later', user: 'returner', text: 'back', time: utc(at + 1) }] },
    { id: 'c', at: utc(first + 56 * day - 1), replies: [] },
  ]
  const [row] = reduced(file(posts)).topics
  assert.deepEqual([row.prior.posts, row.prior.responses, row.current.posts, row.returning], [1, 1, 2, 1])
  assert.throws(() => reduceTopics(file(posts), closed - 1))
  posts[2].at = utc(first + 56 * day)
  assert.throws(() => reduceTopics(file(posts), closed))
})

test('topic files reject malformed aliases, duplicate records, raw extras and invalid metadata', () => {
  for (const change of [
    (x, p, r) => { r.user = 'raw@mail.example' }, (x, p) => { p.id = x.posts[1].id },
    (x, p, r) => { r.id = x.posts[6].replies[1].id }, (x, p, r) => { r.disclosedAI = 1 },
    x => { x.email = 'private' }, (x, p) => { p.extra = 'private' }, (x, p, r) => { r.profile = 'private' },
    (x, p) => { p.topic = '<tag>' }, (x, p) => { p.topic = ' ' }, x => { delete x.posts[7].topic },
    (x, p) => { p.views = -1 }, (x, p) => { p.views = '1' }, (x, p) => { p.views = 1.5 },
    x => { x.posts.forEach((p, i) => { p.topic = 'Topic' + i }) },
    x => { x.posts.forEach(p => { p.views = 1e12 }) }, (x, p, r) => { r.supportive = 'true' },
    x => { x.posts.forEach(p => { delete p.topic }); x.posts[2].views = 0 },
    x => { x.posts.forEach(p => { delete p.topic }); x.posts[2].replies[0].supportive = true },
  ]) {
    const x = example()
    x.posts.forEach(p => { p.topic = 'Art' })
    change(x, x.posts[0], x.posts[0].replies[0])
    assert.throws(() => reduceTopics(x, closed))
  }
})
