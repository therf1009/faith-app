import assert from 'node:assert/strict'
import test from 'node:test'
import { analyze } from '../engine.mjs'
import { creators } from './creators.mjs'
import { createApp } from './server.mjs'
import { FEED, loadFeed } from './public/forum-data.js'
import { INKS, contrast, fold, textOn } from './public/forum.js'
import { COLS, KINDS, arrange, fits, variants } from './public/mosaic.js'

const run = (id, more = {}) => analyze({ consent: true, id, ...more }, creators)

test('the festival founder: most of the surge is noise', () => {
  const r = run('vlad')
  assert.deepEqual([r.prior.observed, r.prior.filtered, r.current.observed, r.current.filtered], [99, 72, 288, 117])
  assert.equal(r.score, 162.5)
  assert.ok(r.observedGrowth > 190)
  assert.equal(r.options[r.suggested].topic, 'Constanța')
  assert.ok(r.activity.find(a => a.key === 'views').flag)
})

test('the faith app founder: a quiet audience that is mostly real', () => {
  const r = run('teo')
  assert.deepEqual([r.prior.filtered, r.current.filtered, r.current.removed], [48, 66, 14])
  assert.equal(r.score, 137.5)
  assert.equal(r.options[r.suggested].topic, 'Forgiveness')
  assert.equal(r.activity.filter(a => a.flag).length, 0)
})

test('the musician matches the shared scenario, figure for figure', () => {
  const [ours, shared] = [run('mara'), analyze({ consent: true, id: 'demo' })]
  for (const key of ['score', 'observedGrowth', 'filteredGrowth', 'marketGrowth', 'unfilteredGrowth', 'suggested']) assert.equal(ours[key], shared[key], key)
  assert.deepEqual(ours.loyalty, shared.loyalty)
  assert.equal(run('mara', { decisions: { promotion: 'keep' } }).score, 200)
})

test('a smaller audience and a history that is too short', () => {
  assert.equal(Math.round(run('mihnea').score), 83)
  assert.equal(run('dinu').score, null)
  assert.equal(run('dinu').advice.quality, 'limited history')
})

test('each creator gets a suggestion from their own audience and six traces', () => {
  for (const { id } of creators) {
    const r = run(id)
    assert.notEqual(r.suggested, null, id)
    assert.ok(!r.options[r.suggested].blocked && r.options[r.suggested].own.posts >= 2, id)
    assert.ok(r.loyalty.returning > 0 && r.loyalty.returning < r.loyalty.previous, id)
    assert.equal(r.debug.length, 6)
  }
})

test('the server serves the map, the creators and the same analysis', async t => {
  const server = createApp()
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  const post = (body, type = 'application/json') => fetch(url + '/api/analyze', { method: 'POST', headers: { 'Content-Type': type }, body })
  for (const path of ['/', '/style.css', '/app.js', '/vendor/three.js', '/art/temple.webp', '/forum.js', '/forum.css', '/forum-data.js', '/mosaic.js', '/lens.js', '/stamps.js']) assert.equal((await fetch(url + path)).status, 200, path)
  for (const path of ['/creators.mjs', '/../server.mjs', '/..%2fserver.mjs', '/fonts']) assert.equal((await fetch(url + path)).status, 404, path)
  const list = await (await fetch(url + '/api/cases')).json()
  assert.deepEqual(list.map(c => c.id), ['vlad', 'alma', 'costin', 'mihnea', 'mara', 'sandu', 'ada', 'crina', 'luca', 'teo', 'tudor', 'cezar', 'radu', 'dinu'])
  assert.ok(list.every(c => !c.periods && c.goal))
  for (const body of ['{', 'null', '{}', '{"consent":true,"id":"mara","upload":[]}']) assert.equal((await post(body)).status, 400)
  assert.equal((await post('{}', 'text/plain')).status, 415)
  assert.equal((await post('x'.repeat(5000))).status, 413)
  assert.equal((await (await post('{"consent":true,"id":"vlad"}')).json()).score, 162.5)
})

test('every figure in the feed is the one the engine gives', () => {
  const real = {
    crowd: r => ({ people: r.current.filtered, noise: r.current.removed }),
    index: r => ({ score: Math.round(r.score * 10) / 10 }),
    bars: r => ({ was: r.prior.filtered / r.prior.posts, values: r.current.perPost.map(p => p.filtered) }),
    back: r => ({ back: r.loyalty.returning, of: r.loyalty.previous }),
    growth: r => ({ raw: Math.round(r.observedGrowth), real: Math.round(r.filteredGrowth) }),
    change: (r, { what }) => { const m = r.activity.find(a => a.key === what); return { what, from: m.prior, to: m.current } },
    ask: (r, { text }) => ({ text, accounts: r.options.find(o => o.own.example === text)?.own.accounts }),
    market: ({ current: { market: m } }) => ({ documented: m.documented, assisted: m.assisted, unknown: m.unknown, generated: m.generated }),
    path: (r, stat, creator) => ({ steps: creator.path }),
  }
  assert.deepEqual(Object.keys(real).sort(), [...KINDS].sort())
  for (const post of FEED) {
    const [r, creator] = [run(post.by), creators.find(c => c.id === post.by)]
    for (const { kind, ...shown } of post.stats) {
      const actual = real[kind](r, shown, creator)
      if (kind === 'bars') actual.was = Math.round(actual.was)
      assert.deepEqual(shown, actual, `${post.id}: ${kind}`)
    }
  }
})

test('the feed names only known people and hands out a fresh copy', async () => {
  const known = new Set(creators.map(c => c.id))
  const feed = await loadFeed()
  const named = [...feed.people, ...feed.jobs.map(j => j.by), ...feed.posts.flatMap(p => [p.by, ...p.reviews.map(r => r.by)])]
  assert.deepEqual(named.filter(id => !known.has(id)), [])
  assert.equal(new Set(feed.posts.map(p => p.id)).size, feed.posts.length)
  assert.ok(feed.posts.every(p => p.reviews.every(r => r.by !== p.by && r.stars >= 1 && r.stars <= 5)))
  feed.posts[0].reviews.length = 0
  assert.ok((await loadFeed()).posts[0].reviews.length)
})

test('the grid is full, drops nothing and never repeats itself', () => {
  let last = ''
  const seen = new Set()
  for (const post of FEED) {
    const made = arrange(post.stats, post.id, last)
    assert.notEqual(made.plan, last)
    assert.deepEqual(new Set(made.tiles.map(t => t.stat)), new Set(post.stats))
    assert.ok(made.tiles.every(t => fits(t.stat.kind, t.w, t.h)), post.id)
    assert.equal(made.tiles.reduce((area, t) => area + t.w * t.h, 0), COLS * made.rows.length, post.id)
    last = made.plan
    seen.add(made.plan + made.tiles.map(t => t.stat.kind))
  }
  assert.equal(seen.size, FEED.length)
})

test('any mix of three to six figures finds a place', () => {
  const pick = (from, n) => (n ? from.flatMap((k, i) => pick(from.slice(i + 1), n - 1).map(rest => [k, ...rest])) : [[]])
  for (const n of [3, 4, 5, 6]) {
    assert.ok(variants(n).length > 3)
    for (const kinds of pick(KINDS, n)) assert.equal(arrange(kinds.map(kind => ({ kind })), kinds.join()).tiles.length, n, kinds.join())
  }
})

test('text can be read on every ink', () => {
  for (const { id } of creators) for (const name of Object.keys(INKS[id]).filter(n => /^#/.test(INKS[id][n]))) {
    assert.ok(contrast(INKS[id][name], textOn(INKS[id], name)) >= 4.5, `${id} ${name}`)
  }
})

test('search ignores case and Romanian accents', () => {
  assert.equal(fold('Constanța'), fold('CONSTANTA'))
})
