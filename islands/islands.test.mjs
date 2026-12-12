import assert from 'node:assert/strict'
import test from 'node:test'
import { analyze } from '../engine.mjs'
import { creators } from './creators.mjs'
import { createApp } from './server.mjs'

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

test('the shared cases keep their published results', () => {
  assert.equal(run('mara').score, 150)
  assert.equal(run('toni').score, 75)
  assert.equal(run('ivo').score, null)
})

test('the server serves the map, the five creators and the same analysis', async t => {
  const server = createApp()
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  const post = (body, type = 'application/json') => fetch(url + '/api/analyze', { method: 'POST', headers: { 'Content-Type': type }, body })
  for (const path of ['/', '/style.css', '/app.js', '/vendor/three.js']) assert.equal((await fetch(url + path)).status, 200, path)
  for (const path of ['/creators.mjs', '/../server.mjs', '/..%2fserver.mjs', '/fonts']) assert.equal((await fetch(url + path)).status, 404, path)
  const list = await (await fetch(url + '/api/cases')).json()
  assert.deepEqual(list.map(c => c.id), ['mara', 'toni', 'ivo', 'vlad', 'teo'])
  assert.ok(list.every(c => !c.periods && c.goal))
  for (const body of ['{', 'null', '{}', '{"consent":true,"id":"mara","upload":[]}']) assert.equal((await post(body)).status, 400)
  assert.equal((await post('{}', 'text/plain')).status, 415)
  assert.equal((await post('x'.repeat(5000))).status, 413)
  assert.equal((await (await post('{"consent":true,"id":"vlad"}')).json()).score, 162.5)
})
