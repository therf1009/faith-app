import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { makeBackup } from './backup.mjs'
import { credentials, local, series, setup, temporary } from './fixtures.mjs'
import { MIGRATIONS } from './migrations.mjs'
import { providerStatus } from './providers.mjs'
import { openFile, openStorage } from './storage.mjs'

test('a Phase 1 database migrates in place without inventing consent or changing its users', t => {
  const dir = temporary(t)
  const db = openFile(join(dir, 'faith.sqlite'))
  db.exec(MIGRATIONS[0].sql)
  db.exec(`CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at INTEGER NOT NULL) STRICT;
    INSERT INTO schema_migrations VALUES(1,'first',0);
    INSERT INTO users VALUES(42,'old@example.test','saved hash',0)`)
  db.close()
  const storage = openStorage({ dir })
  try {
    assert.equal(storage.user('old@example.test').password_hash, 'saved hash')
    const home = storage.workspace.read(42)
    assert.deepEqual([home.role, home.profile, home.consentedAt, home.revision], ['explorer', null, null, 0])
    assert.equal(storage.directory().length, 20)
  } finally { storage.close() }
})

test('presence check returns only booleans and names and ignores unrelated dotenv settings', async t => {
  const file = join(temporary(t), 'provider.env')
  writeFileSync(file, 'META_APP_ID=sample123\nINSTAGRAM_CLIENT_ID=sample123\nINSTAGRAM_CLIENT_SECRET=sample123\nINSTAGRAM_REDIRECT_URI=sample123\nFAITH_REGISTRATION=off\n')
  const providers = providerStatus({ FAITH_PROVIDER_FILE: file })
  assert.deepEqual(providers.filter(p => p.configured), [{ platform: 'Instagram', configured: true, live: false }])
  assert.equal(providers.length, 4)
  assert.ok(providers.every(p => !p.live))
  const app = await local(t, { providers })
  const a = app.visitor()
  assert.equal((await a.home()).status, 401)
  assert.equal((await a.register()).status, 201)
  const { data } = await a.home()
  assert.deepEqual(data.providers, providers)
  assert.doesNotMatch(JSON.stringify(data), /sample123|_SECRET|provider\.env|password|email/)
})

test('registration role grants no consent, local writes require consent and current revision', async t => {
  const a = (await local(t)).visitor()
  assert.equal((await a.home(setup)).status, 401)
  assert.equal((await a.register('no', 'admin')).status, 400)
  assert.equal((await a.register('mira', 'creator')).status, 201)
  const before = (await a.home()).data
  assert.deepEqual([before.role, before.consentedAt, before.listed, before.accounts], ['creator', null, false, []])
  assert.equal(before.samples.length, 20)
  assert.ok(!before.samples.some(p => p.id === 'notocto'))
  for (const body of [series, { ...setup, consent: false }]) assert.equal((await a.home({ ...body, revision: 0 })).status, 403)
  for (const body of [null, [], { action: '__proto__' }, setup, { ...setup, revision: 0, user: 1 }, { ...setup, revision: 0, name: '<img>' }]) {
    assert.equal((await a.home(body)).status, 400)
  }
  assert.equal((await a.home({ ...setup, revision: 0 }, { origin: 'https://other.invalid' })).status, 403)
  assert.equal((await a.home({ ...setup, revision: 0 }, { 'x-faith-request': '' })).status, 403)
  assert.equal((await a.home({ ...setup, revision: 0 }, { 'content-type': 'text/plain' })).status, 415)
  assert.equal((await a.home({ ...setup, revision: 0, name: 'x'.repeat(1024 ** 2) })).status, 413)
  assert.deepEqual((await a.home()).data, before)
  const writes = await Promise.all([a.home({ ...setup, revision: 0 }), a.home({ ...setup, revision: 0 })])
  assert.deepEqual(writes.map(r => r.status).sort(), [200, 409])
  const ready = (await a.home()).data
  assert.ok(ready.consentedAt > 0)
  assert.equal(ready.revision, 1)
  assert.equal(ready.listed, false)
})

test('multiple series stay owner-scoped across restart, transfer, primary changes and withdrawal', async t => {
  const app = await local(t)
  const a = app.visitor(), b = app.visitor()
  await a.register('first')
  await b.register('second')
  for (const person of [a, b]) await person.home({ ...setup, revision: 0 })
  const one = (await a.home({ ...series, revision: 1 })).data
  assert.equal(one.primary, one.accounts[0].id)
  assert.equal(one.accounts[0].result, null)
  for (const patch of [{ handle: 'mIRaPRiNts', platform: 'youtube' }, { genres: [] }, { genres: ['Art','ART'] }, { distribution: 'all' }, { handle: '@' }]) {
    assert.equal((await a.home({ ...series, revision: 2, ...patch })).status, patch.platform ? 409 : 400)
  }
  await a.home({ ...series, revision: 2, handle: '@second' })
  await a.home({ ...series, revision: 3, format: 'Long' })
  const four = (await a.home({ ...series, revision: 4, platform: 'Instagram' })).data
  assert.equal(four.accounts.length, 4)
  const id = four.accounts.at(-1).id
  for (const action of ['remove','primary']) assert.equal((await b.home({ revision: 1, action, id })).status, 404)
  assert.deepEqual((await b.home()).data.accounts, [])
  const saved = (await a.home({ revision: 5, action: 'primary', id })).data
  assert.equal(saved.primary, id)
  const to = join(temporary(t), 'moved')
  await makeBackup({ from: app.dataDir, to })
  await app.stop()
  for (const dataDir of [to, app.dataDir]) {
    const next = await local(t, { dataDir })
    const person = next.visitor()
    await person.send('/api/auth/login', credentials('first'))
    assert.deepEqual((await person.home()).data, saved)
    const after = (await person.home({ revision: 6, action: 'remove', id })).data
    assert.equal(after.primary, one.primary)
    assert.equal(after.accounts.length, 3)
    assert.equal((await person.home({ revision: 7, action: 'revoke' })).status, 400)
    const revoked = (await person.home({ revision: 7, action: 'revoke', confirm: true })).data
    assert.deepEqual([revoked.revision, revoked.profile, revoked.accounts, revoked.role, revoked.primary], [8, null, [], 'explorer', null])
    assert.equal((await person.home({ revision: 0, ...setup })).status, 409)
    await next.stop()
  }
})
