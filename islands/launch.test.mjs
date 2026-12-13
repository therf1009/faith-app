import assert from 'node:assert/strict'
import { EventEmitter, once } from 'node:events'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import test from 'node:test'
import { openWhenReady } from './server.mjs'

test('Windows launchers delegate browser navigation to the process that owns the port', () => {
  for (const [file, command] of [
    ['start-faith', 'server.mjs --open'],
    ['start-faith-demo', 'walkthrough.mjs --open'],
    ['start-faith-pair', 'walkthrough.mjs --pair --open']
  ]) {
    const source = readFileSync(new URL('../' + file + '.cmd', import.meta.url), 'utf8')
    assert.ok(source.includes('islands/' + command))
    assert.doesNotMatch(source, /\bping\b|\bstart\b.*https?:\/\//i)
  }
})

test('an occupied port never opens the other copy of FAITH', async t => {
  const active = createServer(), blocked = createServer()
  t.after(() => { active.close(); blocked.close() })
  const opened = []
  openWhenReady(active, '', url => opened.push(url))
  assert.deepEqual(opened, [])
  active.listen(0, '127.0.0.1')
  await once(active, 'listening')
  const port = active.address().port
  assert.deepEqual(opened, [`http://127.0.0.1:${port}/`])
  openWhenReady(blocked, '#create', url => opened.push(url))
  const failure = once(blocked, 'error')
  blocked.listen(port, '127.0.0.1')
  assert.equal((await failure)[0].code, 'EADDRINUSE')
  assert.equal(opened.length, 1)
})

test('demo destinations use the bound loopback address and open once', () => {
  for (const hash of ['#create', '#signin']) {
    const server = new EventEmitter(), opened = []
    server.address = () => ({ address:'::1', port:4319, family:'IPv6' })
    openWhenReady(server, hash, url => opened.push(url))
    server.emit('listening')
    server.emit('listening')
    assert.deepEqual(opened, ['http://[::1]:4319/' + hash])
  }
  const server = new EventEmitter()
  server.address = () => ({ address:'0.0.0.0', port:4318, family:'IPv4' })
  openWhenReady(server, '', () => assert.fail('unexpected browser launch'))
  server.emit('listening')
})
