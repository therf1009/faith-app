import assert from 'node:assert/strict'
import test from 'node:test'
import { local } from './fixtures.mjs'
import { settings } from './server.mjs'

test('public files support gzip, revalidation and HEAD while API responses stay private', async t => {
  const { url } = await local(t)
  const get = (path, encoding, headers = {}, method = 'GET') => fetch(url + path, { method, headers: { 'accept-encoding': encoding, ...headers } })
  const raw = await get('/app.js', 'gzip;q=0, *;q=1')
  const zipped = await get('/app.js', 'br, gzip')
  assert.equal(raw.headers.get('content-encoding'), null)
  assert.equal(zipped.headers.get('content-encoding'), 'gzip')
  assert.equal(zipped.headers.get('vary'), 'Accept-Encoding')
  assert.ok(Number(zipped.headers.get('content-length')) < Number(raw.headers.get('content-length')))
  assert.equal(await zipped.text(), await raw.text())
  const etag = raw.headers.get('etag')
  assert.equal(zipped.headers.get('etag'), etag)
  assert.equal((await get('/app.js','gzip',{ 'if-none-match': etag })).status, 304)
  const head = await get('/app.js', 'identity', {}, 'HEAD')
  assert.equal(head.status, 200)
  assert.equal(await head.text(), '')
  assert.equal(head.headers.get('content-length'), raw.headers.get('content-length'))
  const image = await get('/wall.webp','gzip')
  assert.equal(image.headers.get('content-encoding'), null)
  await image.arrayBuffer()
  for (const path of ['/api/workspace','/api/auth/me','/api/members','/api/cases','/api/channel/notocto','/reports/notOcto.pdf']) {
    const res = await get(path,'gzip',{ 'if-none-match': '*' })
    assert.equal(res.status, 401)
    assert.equal(res.headers.get('cache-control'), 'no-store')
    assert.equal(res.headers.get('etag'), null)
    await res.text()
  }
})

test('fictional walkthrough omits the real channel and both reports without changing the existing catalog', async t => {
  const { app } = settings({ FAITH_FICTIONAL_ONLY: 'on' })
  const a = (await local(t, app)).visitor()
  assert.equal((await a.register()).status, 201)
  const { data } = await a.send('/api/cases')
  assert.equal(data.length, 20)
  assert.ok(data.every(p => !p.real && p.region !== 'center'))
  for (const path of ['/api/channel/notocto','/reports/notOcto.pdf','/reports/notOcto-trends.pdf']) {
    assert.equal((await a.send(path)).status, 404)
  }
  assert.throws(() => settings({ FAITH_FICTIONAL_ONLY: 'sometimes' }))
})
