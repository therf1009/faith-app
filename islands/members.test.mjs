import assert from 'node:assert/strict'
import test from 'node:test'
import { local, series, setup, temporary } from './fixtures.mjs'
import { openStorage } from './storage.mjs'

test('47 independently generated member islands use bounded, stable, filterable pages', t => {
  const store = openStorage({ dir: temporary(t) })
  try {
    const ids = [], { members, update } = store.workspace
    for (let i = 0; i < 47; i++) {
      const { id } = store.addUser(i + '@example.test', 'fixture')
      ids.push(id)
      update(id, { ...setup, revision: 0, name: i % 2 ? 'Răzvan' : 'Cora', goal: 'PRIVATE' })
      update(id, { ...series, revision: 1, handle: '@PRIVATE', platform: i % 2 ? 'TikTok' : 'YouTube' })
      update(id, { ...series, revision: 2, platform: 'Threads', genres: ['Travel'] })
      update(id, { action: 'visibility', revision: 3, listed: true })
    }
    const read = query => members.list(ids[0], new URLSearchParams(query))
    const pages = [1,2,3,4,5].map(n => read('page=' + n))
    assert.ok(pages.every(p => p.total === 47 && p.limit === 12))
    assert.deepEqual(pages.map(p => p.items.length), [12,12,12,11,0])
    const all = pages.flatMap(p => p.items)
    assert.equal(new Set(all.map(p => p.id)).size, 47)
    assert.equal(new Set(all.map(p => p.island.seed)).size, 47)
    assert.deepEqual(read('page=3'), pages[2])
    assert.equal(read('q=razvan+design&platform=tiktok').total, 23)
    assert.equal(read('q=PRIVATE').total, 0)
    assert.equal(read('platform=youtube&genre=travel').total, 0)
    assert.equal(read('platform=Threads&genre=Travel&limit=20').items.length, 20)
    assert.doesNotMatch(JSON.stringify(all), /PRIVATE|handle|email|user_id|@|score|goal|revision/)
    for (const bad of ['page=0','page=NaN','limit=0','limit=21','limit=2&limit=3','following=yes','user_id=2','q=' + 'x'.repeat(101)]) {
      assert.throws(() => read(bad), err => err.status === 400)
    }
  } finally { store.close() }
})

test('listing is opt-in and follows are private, idempotent and invalidated on withdrawal', async t => {
  const app = await local(t)
  const a = app.visitor(), b = app.visitor(), c = app.visitor()
  const directory = '/api/members'
  const follow = (p,id,following = true) => p.send(directory + '/follow', { id, following })
  assert.equal((await a.send(directory)).status, 401)
  assert.equal((await follow(b,'any')).status, 401)
  await Promise.all([a.register('speaker'), b.register('viewer'), c.register('other')])
  await a.home({ ...setup, revision: 0, goal: 'PRIVATE' })
  const before = (await a.home({ ...series, revision: 1 })).data
  await a.home({ id: before.primary, revision: 2, action: 'summary', complete: true, start: '2025-01-01',
    prior: Array(5).fill([5,4]), current: Array(5).fill([6,6]) })
  assert.equal((await b.send(directory)).data.total, 0)
  assert.equal((await b.home({ action: 'visibility', revision: 0, listed: true })).status, 403)
  const list = (revision,listed) => a.home({ action: 'visibility', revision, listed })
  assert.equal((await list(3,'yes')).status, 400)
  const shared = (await list(3,true)).data
  const card = (await b.send(directory)).data.items[0]
  assert.deepEqual(card.island, shared.island)
  assert.doesNotMatch(JSON.stringify(card), /PRIVATE|miraprints|score|50%|speaker|organic|handle|summary|source/)
  assert.equal(card.mine, false)
  const { id } = card
  assert.ok((await a.send(directory + '?id=' + id)).data.items[0].mine)
  assert.equal((await follow(a,id)).status, 400)
  for (let i = 0; i < 2; i++) assert.deepEqual((await follow(b,id)).data, { following: true })
  assert.equal((await b.send(directory + '?following=1')).data.total, 1)
  assert.equal((await c.send(directory + '?following=1')).data.total, 0)
  await a.home({ ...setup, revision: 4, name: 'Updated' })
  assert.equal((await b.send(directory + '?following=1')).data.items[0].name, 'Updated')
  await follow(b,id,false)
  assert.equal((await b.send(directory + '?following=1')).data.total, 0)
  await follow(b,id)
  await list(5,false)
  assert.equal((await b.send(directory + '?id=' + id)).data.total, 0)
  assert.equal((await follow(b,id)).status, 404)
  await list(6,true)
  assert.equal((await b.send(directory + '?following=1')).data.total, 0)
  await a.home({ action: 'revoke', revision: 7, confirm: true })
  assert.equal((await b.send(directory)).data.total, 0)
})
