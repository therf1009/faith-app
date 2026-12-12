import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { analyze } from '../engine.mjs'
import { creators } from './creators.mjs'
import { createApp } from './server.mjs'
import { real, reports } from './real.mjs'
import * as channel from './public/channel.js'
import { feed, figure } from './feed.mjs'
import { CAST } from './public/cast.js'
import { contrast, fold, textOn } from './public/forum.js'
import { INKS } from './public/inks.js'
import { share } from './public/kit.js'
import { COLS, KINDS, arrange, fits, variants } from './public/mosaic.js'
import { REGIONS, THEMES } from './public/worlds.js'

const run = (id, more = {}) => analyze({ consent: true, id, ...more }, creators)

test('the engine gives the results that came with the datasets', async () => {
  const expected = JSON.parse(await readFile(new URL('../data/synthetic-creators/analysis.json', import.meta.url), 'utf8'))
  assert.equal(creators.length, 20)
  assert.deepEqual(new Set(creators.map(c => c.id)), new Set(expected.map(e => e.id)))
  for (const e of expected) {
    const r = run(e.id)
    assert.equal(r.score, e.score, e.id)
    assert.equal(r.suggested, e.suggested, e.id)
    assert.deepEqual([r.prior.filtered, r.current.filtered, r.current.observed], [e.windows[0].filtered, e.windows[1].filtered, e.windows[1].observed], e.id)
    assert.deepEqual([r.loyalty.returning, r.fragile, r.marketGrowth], [e.returning, e.fragile, e.marketGrowth], e.id)
    assert.equal(r.debug.length, 6)
  }
})

test('every creator has an island, a cast, inks and a place in one of four regions', () => {
  for (const c of creators) {
    assert.ok(THEMES[c.id] && CAST[c.id] && INKS[c.id], c.id)
    assert.ok(REGIONS.some(r => r.id === c.region), c.id)
    assert.ok(c.name && c.series && c.background && c.city && c.episodes.length, c.id)
  }
  assert.equal(Object.keys(THEMES).length, creators.length + real.length)
  for (const r of REGIONS.filter(r => !r.home)) assert.equal(creators.filter(c => c.region === r.id).length, 5, r.id)
})

test('the real channel stays apart from the invented creators and fills nothing in', () => {
  const [who] = real
  const r = reports.notocto
  assert.ok(who.real && r.fictional === false && THEMES.notocto && CAST.notocto && INKS.notocto)
  assert.equal(REGIONS.find(x => x.id === who.region).home, who.id)
  assert.ok(!creators.some(c => c.id === who.id) && !feed.posts.some(p => p.by === who.id))
  assert.equal(r.index.value, null)
  assert.ok(r.genreTrends.real && r.genreTrends.aiShare === null && r.genreTrends.causalEffect === null)
  assert.equal(r.uploads.length, r.channel.publicUploads)
  assert.equal(r.uploads.reduce((n, u) => n + u.views, 0), r.channel.totalViews)
  const { own, repeats, counted, total } = r.messages
  assert.equal(own + repeats + counted, total)
  assert.equal(r.current.perPost.reduce((n, p) => n + p.observed, 0), total)
  for (const { id } of channel.STEPS) {
    const html = channel[id]({ result: r }, who)
    assert.ok(!/undefined|NaN|null|\[object/.test(html), id)
  }
})

test('what the posts say about a month is what the engine finds', () => {
  assert.ok(run('sorina').score > 100 && run('sorina', { decisions: { prompt: 'exclude' } }).score < 100)
  assert.ok(run('vlad').observedGrowth > 0 && run('vlad').filteredGrowth < 0)
  assert.ok(run('miron').fragile)
  assert.equal(run('petru').activity.find(a => a.key === 'seconds').current, null)
  assert.equal(run('alva').loyalty.returning, 0)
  assert.equal(run('octav').score, 100)
  assert.ok(run('naia').marketGrowth < 0 && run('silvan').marketGrowth > 0 && run('silvan').score < 100)
  assert.deepEqual(['sabina', 'lazar'].map(id => run(id).score), [null, null])
  assert.deepEqual(['calin', 'felix'].map(id => run(id).suggested), [null, null])
})

test('a large audience is drawn with fewer figures, a small one reply by reply', () => {
  for (const { id } of creators) {
    const { current } = run(id)
    const per = share(current)
    assert.ok(current.observed / per <= 300 && Math.max(...current.perPost.map(p => p.observed)) / per <= 40, id)
  }
  assert.equal(share(run('lazar').current), 1)
})

test('the server serves the page, the creators and the same analysis after signing in', async t => {
  const dataDir = await mkdtemp(join(tmpdir(), 'faith-islands-'))
  const server = createApp({ dataDir, cost: { N: 1024 } })
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  t.after(async () => {
    await new Promise(done => {
      server.close(done)
      server.closeAllConnections()
    })
    await rm(dataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
  })
  const url = 'http://127.0.0.1:' + server.address().port
  let cookie = ''
  const send = (path, body, type = 'application/json') => fetch(url + path, { method: 'POST', headers: { 'Content-Type': type, Origin: url, 'X-FAITH-Request': '1', cookie }, body })
  const post = (body, type) => send('/api/analyze', body, type)
  for (const path of ['/', '/style.css', '/app.js', '/views.js', '/directory.js', '/forum.js', '/forum.css', '/channel.js', '/channel.css', '/looks.js', '/lens.js', '/wall.webp']) assert.equal((await fetch(url + path)).status, 200, path)
  for (const path of ['/island.js', '/map.js', '/map.css', '/vendor/three.js', '/art/temple.webp', '/forum-data.js', '/mosaic.js', '/stamps.js', '/inks.js', '/worlds-open.js']) assert.equal((await fetch(url + path)).status, 200, path)
  for (const path of ['/creators.mjs', '/../server.mjs', '/..%2fserver.mjs', '/fonts']) assert.equal((await fetch(url + path)).status, 404, path)
  assert.equal((await fetch(url + '/api/cases')).status, 401)
  assert.equal((await post('{"consent":true,"id":"vlad"}')).status, 401)
  cookie = (await send('/api/auth/register', '{"email":"islands@example.com","password":"a long enough phrase"}')).headers.get('set-cookie').split(';')[0]
  const list = await (await fetch(url + '/api/cases', { headers: { cookie } })).json()
  assert.deepEqual(list.map(c => c.id), [...creators, ...real].map(c => c.id))
  // Every one of them has a picture of the island, for the pages without 3D.
  for (const { id } of list) assert.equal((await fetch(`${url}/stamps/${id}.webp`)).headers.get('content-type'), 'image/webp', id)
  assert.ok(list.every(c => !c.periods && c.goal))
  for (const path of ['/api/feed', '/api/channel/notocto', '/reports/notOcto.pdf', '/reports/notOcto-trends.pdf']) assert.equal((await fetch(url + path, { headers: { cookie } })).status, 200, path)
  for (const path of ['/api/channel/__proto__', '/reports/analysis.json']) assert.equal((await fetch(url + path, { headers: { cookie } })).status, 404, path)
  assert.equal((await post('{"consent":true,"id":"notocto"}')).status, 400)
  for (const body of ['{', 'null', '{}', '{"consent":true,"id":"miron","upload":[]}']) assert.equal((await post(body)).status, 400)
  assert.equal((await post('{}', 'text/plain')).status, 415)
  assert.equal((await post('x'.repeat(5000))).status, 413)
  assert.equal((await (await post('{"consent":true,"id":"vlad"}')).json()).score, run('vlad').score)
})

test('every post shows three to six figures of its own creator', () => {
  assert.deepEqual(new Set(feed.posts.map(p => p.by)), new Set(creators.map(c => c.id)))
  for (const post of feed.posts) {
    assert.ok(post.stats.length >= 3 && post.stats.length <= 6, post.id)
    const [r, creator] = [run(post.by), creators.find(c => c.id === post.by)]
    for (const stat of post.stats) assert.deepEqual(stat, figure(stat.what ?? stat.kind, r, creator), `${post.id}: ${stat.kind}`)
    assert.ok(post.stats.every(x => KINDS.includes(x.kind)), post.id)
  }
})

test('fan comments come from the event log of the same creator', () => {
  for (const post of feed.posts) {
    const written = creators.find(c => c.id === post.by).periods[1].replies.filter(r => !r.bot).map(r => r.text)
    assert.equal(post.voices.length, 2, post.id)
    for (const v of post.voices) assert.ok(written.filter(t => t.startsWith(v.text)).length >= v.times, post.id)
  }
})

test('the feed names only known people', () => {
  const known = new Set(creators.map(c => c.id))
  const named = [...feed.people, ...feed.plans.map(p => p.by), ...feed.posts.flatMap(p => [p.by, ...p.reviews.map(r => r.by)])]
  assert.deepEqual(named.filter(id => !known.has(id)), [])
  assert.equal(new Set(feed.posts.map(p => p.id)).size, feed.posts.length)
  assert.ok(feed.posts.every(p => p.reviews.length && p.reviews.every(r => r.by !== p.by && r.stars >= 1 && r.stars <= 5)))
})

test('the grid is full, drops nothing and never repeats itself', () => {
  let last = ''
  const seen = new Set()
  for (const post of feed.posts) {
    const made = arrange(post.stats, post.id, last)
    assert.notEqual(made.plan, last)
    assert.deepEqual(new Set(made.tiles.map(t => t.stat)), new Set(post.stats))
    assert.ok(made.tiles.every(t => fits(t.stat.kind, t.w, t.h)), post.id)
    assert.equal(made.tiles.reduce((area, t) => area + t.w * t.h, 0), COLS * made.rows.length, post.id)
    last = made.plan
    seen.add(made.plan + made.tiles.map(t => t.stat.kind))
  }
  assert.equal(seen.size, feed.posts.length)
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
  assert.equal(fold('Răchitaru'), fold('RACHITARU'))
})
