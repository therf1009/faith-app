import assert from 'node:assert/strict'
import { mkdtempDisposableSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { identity } from './design.mjs'
import { createPreparation, PREPARATION_SQL } from './preparation.mjs'

const seed = () => ({
  home: { member_id: 'private-id', name: 'Private name', craft: 'Illustrator', island_choice: 2 },
  accounts: [
    { platform: 'Example', genres: ['Illustration', 'Art', 'ART', 'Design'] },
    { platform: 'Other', genres: ['Travel', 'Live music'] },
  ],
  leader: 'Live music', fictional: false,
})

function fixture(t, disk = false) {
  const temp = disk && mkdtempDisposableSync(join(tmpdir(), 'faith-preparation-'))
  const file = disk ? join(temp.path, 'test.sqlite') : ':memory:'
  const inputs = new Map([[1, seed()], [2, { ...seed(), leader: 'Photography', fictional: true }]])
  let time = 1760000000000, db, service
  function open() {
    db = new DatabaseSync(file)
    db.exec('PRAGMA foreign_keys=ON; PRAGMA trusted_schema=OFF;')
    if (!db.prepare("SELECT name FROM sqlite_schema WHERE name='workspaces'").get()) {
      db.exec('CREATE TABLE workspaces(user_id INTEGER PRIMARY KEY) STRICT; INSERT INTO workspaces VALUES(1),(2);')
      db.exec(PREPARATION_SQL)
    }
    service = createPreparation(db, () => time, user => inputs.get(user) ?? null)
  }
  t.after(() => {
    db?.close()
    if (disk) temp.remove()
  })
  open()
  return {
    inputs, get db() { return db }, get service() { return service },
    get time() { return time }, advance: ms => { time += ms },
    reopen() { db.close(); open() },
  }
}

test('island preparation survives restarts, resumes after hours and keeps one completion notice', t => {
  const f = fixture(t, true)
  const requestedAt = f.time
  const queued = { state:'queued', requestedAt, completedAt:null, unread:false, island:null, path:[], fictional:false }
  assert.equal(f.service.read(1), null)
  assert.throws(() => f.service.start(3), { status: 403 })
  f.service.start(1)
  assert.deepEqual(f.service.read(1, false), queued)
  f.advance(60_000)
  f.reopen()
  f.service.start(1)
  assert.deepEqual(f.service.read(1, false), queued)
  const preparing = f.service.read(1)
  assert.deepEqual(preparing, { ...queued, state:'preparing', path:['Illustrator','Illustration','Art','Design','Live music'] })
  f.advance(4 * 3_600_000)
  f.reopen()
  f.service.start(1)
  assert.deepEqual(f.service.read(1, false), preparing)
  const done = f.service.read(1)
  assert.equal(done.island.motif, 'stage')
  assert.equal(done.island.method, 'local')
  assert.deepEqual(done, { ...preparing, state:'ready', completedAt:f.time, unread:true, island:done.island })
  assert.doesNotMatch(JSON.stringify(f.db.prepare('SELECT * FROM island_preparations').get()),
    /Private|Illustrat|Live music|Example|Travel|Design/i)
  f.advance(3_600_000)
  f.reopen()
  assert.deepEqual(f.service.read(1), done)
  assert.throws(() => f.service.cancel(1), { status:409 })
  f.service.dismiss(1)
  f.service.dismiss(1)
  f.reopen()
  assert.deepEqual(f.service.read(1), { ...done, unread:false })
})

test('island preparation honors the selected look and leading topic without mutating the instant preview', t => {
  const { service, inputs } = fixture(t)
  const input = inputs.get(1)
  const copy = structuredClone(input)
  const original = identity(input.home, input.accounts).island
  assert.equal(original.motif, 'studio')
  const results = []
  for (const choice of [0,1,2]) {
    input.home.island_choice = choice
    service.start(1)
    service.read(1)
    results.push(service.read(1).island)
  }
  assert.deepEqual(inputs.get(1), copy)
  assert.deepEqual(identity(input.home, input.accounts).island, original)
  assert.ok(results.every(island => island.motif === 'stage' && island.method === 'local'))
  assert.equal(new Set(results.map(island => island.landform)).size, 3)
  assert.equal(new Set(results.map(island => island.palette)).size, 3)
  service.start(1)
  service.read(1)
  assert.deepEqual(service.read(1).island, results[2])
  input.leader = null
  service.start(1)
  service.read(1)
  assert.equal(service.read(1).island.motif, original.motif)
  input.accounts = []
  input.leader = 'illustrator'
  service.start(1)
  assert.deepEqual(service.read(1).path, ['Illustrator'])
  assert.equal(service.read(1).island.motif, 'studio')
})

test('cancellation discards intermediate work, is owner-scoped and can be retried', t => {
  const { service } = fixture(t)
  service.start(1)
  service.start(2)
  service.cancel(1)
  service.cancel(1)
  assert.equal(service.read(1).state, 'cancelled')
  assert.throws(() => service.dismiss(1), { status:409 })
  service.start(1)
  assert.equal(service.read(1).state, 'preparing')
  service.cancel(1)
  const cancelled = service.read(1)
  assert.equal(cancelled.state, 'cancelled')
  assert.equal(cancelled.island, null)
  assert.equal(cancelled.unread, false)
  assert.deepEqual(cancelled.path, [])
  assert.equal(service.read(2).state, 'preparing')
  const other = service.read(2)
  assert.equal(other.fictional, true)
  assert.equal(other.island.motif, 'studio')
  service.clear(1)
  assert.equal(service.read(1), null)
  assert.deepEqual(service.read(2), other)
})

test('stale work and old notices disappear on subject, profile, source or consent changes', t => {
  const { db, inputs, service } = fixture(t)
  for (const mutation of [
    i => { i.home.name = 'New name' },
    i => { i.home.island_choice = 1 },
    i => { i.home.craft = 'Painter' },
    i => { i.accounts[0].genres.push('Biology') },
    i => { i.accounts[1].platform = 'New channel' },
    i => { i.leader = 'Food' },
    i => { i.fictional = true },
    () => inputs.delete(1),
  ]) {
    for (const steps of [0,1,2]) {
      inputs.set(1, seed())
      service.start(1)
      for (let s = 0; s < steps; s++) service.read(1)
      mutation(inputs.get(1))
      assert.equal(service.read(1), null)
      assert.equal(db.prepare('SELECT count(*) n FROM island_preparations').get().n, 0)
    }
  }
  service.start(2)
  service.read(2)
  db.exec('DELETE FROM workspaces WHERE user_id=2')
  assert.equal(service.read(2), null)
})

test('an invalid local design can fail and retry without a false notification or a partial island', t => {
  const { inputs, service } = fixture(t)
  inputs.get(1).home.island_choice = 42
  service.start(1)
  service.read(1)
  const failed = service.read(1)
  assert.equal(failed.state, 'failed')
  assert.equal(failed.unread, false)
  assert.equal(failed.island, null)
  assert.deepEqual(failed.path, [])
  inputs.set(1, seed())
  service.start(1)
  service.read(1)
  assert.equal(service.read(1).state, 'ready')
})

test('completion and dismissal roll back with the surrounding workspace transaction', t => {
  const { db, service } = fixture(t)
  service.start(1)
  const preparing = service.read(1)
  db.exec('BEGIN IMMEDIATE')
  assert.equal(service.read(1).state, 'ready')
  db.exec('ROLLBACK')
  assert.deepEqual(service.read(1, false), preparing)
  const result = service.read(1)
  db.exec('BEGIN IMMEDIATE')
  service.dismiss(1)
  assert.equal(service.read(1).unread, false)
  db.exec('ROLLBACK')
  assert.deepEqual(service.read(1), result)
})
