// Accounts, the database, the directory and the move to another PC. Every test has its own
// temporary data folder, with a space in its name, and talks to nothing but this computer.
import assert from 'node:assert/strict'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { request as raw } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import test, { after } from 'node:test'
import { fileURLToPath } from 'node:url'
import { parseEnv } from 'node:util'
import { analyze } from '../engine.mjs'
import { makeBackup } from './backup.mjs'
import { creators as original, directory } from './creators.mjs'
import { feed } from './feed.mjs'
import { MIGRATIONS } from './migrations.mjs'
import { PLACES } from './places.mjs'
import { EMPTY, choices, count, pick, range } from './public/directory.js'
import * as talk from './public/forum.js'
import { map } from './public/map-views.js'
import { REGIONS } from './public/regions.js'
import * as views from './public/views.js'
import { real, reports } from './real.mjs'
import { createApp, settings } from './server.mjs'
import { DEFAULTS, openStorage } from './storage.mjs'

const CHEAP = { N: 1024 }
const WHO = { email: 'ana@example.com', password: 'a long enough phrase' }
const SOURCE = fileURLToPath(new URL('../data/synthetic-creators/', import.meta.url))
const plain = value => JSON.parse(JSON.stringify(value))
const ids = list => list.map(p => p.id)

// Removed at the very end, because Windows keeps a folder whose database is still open.
const folders = []
after(() => folders.forEach(dir => rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })))
function folder() {
  const dir = mkdtempSync(join(tmpdir(), 'faith test '))
  folders.push(dir)
  return dir
}
function open(dir, work) {
  const db = new DatabaseSync(join(dir, 'faith.sqlite'))
  try { return work(db) } finally { db.close() }
}
function storageIn(t) {
  const storage = openStorage({ dir: folder() })
  t.after(storage.close)
  return storage
}

/** A running app, and browsers that each keep one cookie. */
async function start(t, options = {}) {
  const dataDir = options.dataDir ?? folder()
  const server = createApp({ cost: CHEAP, ...options, dataDir })
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  const url = 'http://127.0.0.1:' + server.address().port
  let closing = null
  const stop = () => (closing ??= new Promise(done => {
    server.close(done)
    server.closeAllConnections()
  }))
  t.after(stop)
  const browser = (cookie = '') => ({
    get cookie() { return cookie },
    async get(path) {
      const res = await fetch(url + path, { headers: { cookie } })
      return { status: res.status, headers: res.headers, data: res.headers.get('content-type')?.includes('json') ? await res.json() : await res.text() }
    },
    async post(path, body = {}, headers = {}) {
      const sent = { cookie, origin: options.origin ?? url, 'content-type': 'application/json', 'x-faith-request': '1', ...headers }
      for (const key of Object.keys(sent)) if (sent[key] === null) delete sent[key]
      const res = await fetch(url + path, { method: 'POST', headers: sent, body: typeof body === 'string' ? body : JSON.stringify(body) })
      const set = res.headers.get('set-cookie')
      if (set) cookie = set.split(';')[0]
      return { status: res.status, headers: res.headers, data: await res.json() }
    },
  })
  return { dataDir, url, stop, browser }
}

/* ---------------------------------------------------------------- database */

test('the first start imports everything once and the second changes nothing', t => {
  const dir = folder()
  const counts = () => open(dir, db => {
    const n = table => db.prepare(`SELECT count(*) n FROM ${table}`).get().n
    const periods = db.prepare('SELECT log_json FROM creator_datasets').all().flatMap(r => JSON.parse(r.log_json).periods)
    const sum = key => periods.reduce((total, p) => total + p[key].length, 0)
    return [n('creators'), sum('posts'), sum('replies'), n('creator_islands'), n('creator_summaries'), n('seeds'), n('schema_migrations')]
  })
  const expected = [20, 267, 14025, 20, 20, 1, MIGRATIONS.length]
  openStorage({ dir }).close()
  assert.deepEqual(counts(), expected)
  // A stopped app leaves one file, so the folder can be moved.
  assert.deepEqual(readdirSync(dir), ['faith.sqlite'])

  const again = openStorage({ dir, seedDir: 'nothing is read from here' })
  const list = again.directory()
  again.close()
  assert.deepEqual(counts(), expected)
  assert.deepEqual(list.map(({ quality, trafficReview, ...rest }) => rest), directory)
  assert.ok(!/notocto|center/i.test(JSON.stringify(list)))
  open(dir, db => {
    for (const [region, list] of Object.entries(PLACES)) assert.deepEqual(db.prepare('SELECT creator_id id FROM creator_islands WHERE region_key = ? ORDER BY position').all(region).map(r => r.id), list)
    assert.equal(db.prepare('SELECT count(*) n FROM creator_islands WHERE theme_key <> creator_id').get().n, 0)
  })
})

test('the stored logs are the original ones, in the same order and with every duplicate', t => {
  const dir = folder()
  openStorage({ dir }).close()
  open(dir, db => {
    for (const p of JSON.parse(readFileSync(join(SOURCE, 'creators.json'), 'utf8'))) {
      const row = db.prepare('SELECT c.roster_json, d.log_json FROM creators c JOIN creator_datasets d ON d.creator_id = c.id WHERE c.id = ?').get(p.id)
      assert.equal(row.log_json, readFileSync(join(SOURCE, p.dataset), 'utf8').replaceAll('\r\n', '\n'), p.id)
      assert.deepEqual(JSON.parse(row.roster_json), p)
    }
  })
})

test('edits and deletions survive a restart and reach the API', async t => {
  const first = await start(t)
  await first.stop()
  open(first.dataDir, db => {
    db.exec("PRAGMA foreign_keys = ON; UPDATE creators SET city = 'Târgu Mureș', followers = 85000 WHERE id = 'sorina'; DELETE FROM creators WHERE id = 'felix'; DELETE FROM creator_islands WHERE creator_id = 'nora'")
    const log = JSON.parse(db.prepare("SELECT log_json FROM creator_datasets WHERE creator_id = 'sorina'").get().log_json)
    log.periods[1].traffic.shares *= 10
    db.prepare("UPDATE creator_datasets SET log_json = ? WHERE creator_id = 'sorina'").run(JSON.stringify(log))
    assert.equal(db.prepare('SELECT count(*) n FROM creator_datasets').get().n, 19)
  })
  const second = await start(t, { dataDir: first.dataDir })
  const me = second.browser()
  await me.post('/api/auth/register', WHO)
  const { data } = await me.get('/api/cases')
  const sorina = data.find(p => p.id === 'sorina')
  assert.deepEqual([data.length, sorina.city, sorina.followers], [19 + real.length, 'Târgu Mureș', 85000])
  // The summary follows the changed log. A creator without an island is still in the list.
  assert.equal(sorina.trafficReview, true)
  assert.equal(data.find(p => p.id === 'nora').region, null)
})

test('a failed import leaves nothing behind and can be repeated', t => {
  const dir = folder()
  const seedDir = join(folder(), 'roster')
  cpSync(SOURCE, seedDir, { recursive: true })
  const path = join(seedDir, 'datasets', 'felix.json')
  const good = readFileSync(path, 'utf8')
  const roster = readFileSync(join(seedDir, 'creators.json'), 'utf8')
  const refuses = reason => {
    assert.throws(() => openStorage({ dir, seedDir }), reason)
    open(dir, db => assert.deepEqual(['creators', 'creator_datasets', 'seeds'].map(name => db.prepare(`SELECT count(*) n FROM ${name}`).get().n), [0, 0, 0]))
  }
  for (const bad of ['{', good.replace('"fictional": true', '"fictional": false'), good.replace('"periods"', '"weeks"')]) {
    assert.notEqual(bad, good)
    writeFileSync(path, bad)
    refuses()
  }
  writeFileSync(path, good)
  for (const bad of [roster.replace('"id": "felix"', '"id": "sorina"'), roster.replace('datasets/felix.json', '../../package.json')]) {
    assert.notEqual(bad, roster)
    writeFileSync(join(seedDir, 'creators.json'), bad)
    refuses(/could not be imported/)
  }
  writeFileSync(join(seedDir, 'creators.json'), roster)
  const storage = openStorage({ dir, seedDir })
  assert.equal(storage.directory().length, 20)
  storage.close()
})

test('the data folder cannot be public or newer than the app', t => {
  const exposed = new URL('./public/data', import.meta.url)
  assert.throws(() => openStorage({ dir: fileURLToPath(exposed) }), /public/)
  assert.ok(!existsSync(exposed))
  const dir = folder()
  openStorage({ dir }).close()
  open(dir, db => db.exec("INSERT INTO schema_migrations VALUES (999, 'later', 0)"))
  assert.throws(() => openStorage({ dir }), /newer version/)
})

/* ---------------------------------------------------------------- accounts */

test('an account is created, kept, signed out and signed in again', async t => {
  const app = await start(t)
  const me = app.browser()
  const first = await me.get('/api/auth/me')
  assert.deepEqual([first.status, first.data.registration], [401, true])
  const made = await me.post('/api/auth/register', { email: '  Ana@Example.com ', password: WHO.password })
  assert.equal(made.status, 201)
  assert.deepEqual(Object.keys(made.data).sort(), ['email', 'expiresAt'])
  assert.match(made.headers.get('set-cookie'), /^faith=[\w-]{43}; HttpOnly; SameSite=Lax; Path=\/; Max-Age=604800$/)
  assert.equal((await me.get('/api/auth/me')).data.email, 'ana@example.com')

  const old = me.cookie
  assert.equal((await me.post('/api/auth/logout')).status, 200)
  // The old cookie is dead on the server, not only forgotten by the browser.
  for (const cookie of [old, 'faith=', 'faith=' + 'x'.repeat(43)]) {
    assert.equal((await app.browser(cookie).get('/api/auth/me')).status, 401)
    assert.equal((await app.browser(cookie).get('/api/cases')).status, 401)
    assert.equal((await app.browser(cookie).post('/api/analyze', { id: 'sorina', ...DEFAULTS })).status, 401)
  }
  assert.equal((await me.post('/api/auth/login', WHO)).status, 200)
  assert.notEqual(me.cookie, old)
  // Signing in again replaces the session.
  const before = me.cookie
  await me.post('/api/auth/login', WHO)
  assert.equal((await app.browser(before).get('/api/auth/me')).status, 401)
})

test('passwords and tokens are stored only as hashes, with the real cost', async t => {
  const app = await start(t, { cost: {} })
  const me = app.browser()
  assert.equal((await me.post('/api/auth/register', WHO)).status, 201)
  open(app.dataDir, db => {
    assert.match(db.prepare('SELECT password_hash h FROM users').get().h, /^scrypt\$131072\$8\$1\$[\w-]{22}\$[\w-]{86}$/)
    assert.match(db.prepare('SELECT digest d FROM sessions').get().d, /^[0-9a-f]{64}$/)
  })
  const bytes = readFileSync(join(app.dataDir, 'faith.sqlite'))
  for (const secret of [WHO.password, me.cookie.slice('faith='.length)]) assert.ok(!bytes.includes(secret))
  assert.equal((await me.post('/api/auth/login', WHO)).status, 200)
})

test('wrong input is refused, with one answer for every wrong sign-in', async t => {
  const app = await start(t)
  const me = app.browser()
  const wrongs = [[{ ...WHO, email: 'ana' }, 'email'], [{ ...WHO, password: 'too short' }, 'password'], [{ ...WHO, password: 'x'.repeat(129) }, 'password'], [{ email: 'ana.long@example.com', password: 'Ana.long@example.com' }, 'password']]
  for (const [body, field] of wrongs) {
    const { status, data } = await me.post('/api/auth/register', body)
    assert.deepEqual([status, data.field], [400, field])
  }
  for (const body of [{}, [], 'null', { ...WHO, admin: true }, { email: ['a'], password: 1 }]) assert.equal((await me.post('/api/auth/register', body)).status, 400)
  // Two at once, and the same address in capitals: one account.
  const both = await Promise.all([me.post('/api/auth/register', WHO), app.browser().post('/api/auth/register', { ...WHO, email: 'ANA@example.com' })])
  assert.deepEqual(both.map(r => r.status).sort(), [201, 409])
  assert.equal((await me.post('/api/auth/register', WHO)).data.field, 'email')
  const wrong = await app.browser().post('/api/auth/login', { ...WHO, password: 'another long phrase' })
  const nobody = await app.browser().post('/api/auth/login', { email: 'nobody@example.com', password: WHO.password })
  assert.deepEqual([wrong.status, nobody.status], [401, 401])
  assert.deepEqual(wrong.data, nobody.data)
  assert.equal(wrong.headers.get('set-cookie'), null)
})

test('an accented password works however the keyboard writes it', async t => {
  const app = await start(t)
  await app.browser().post('/api/auth/register', { ...WHO, password: 'brânză și țuică'.normalize('NFC') })
  assert.equal((await app.browser().post('/api/auth/login', { ...WHO, password: 'brânză și țuică'.normalize('NFD') })).status, 200)
})

test('a session ends on the server when its time is up', async t => {
  let time = Date.now()
  const app = await start(t, { now: () => time })
  const me = app.browser()
  const { data } = await me.post('/api/auth/register', WHO)
  time = data.expiresAt - 1
  assert.equal((await me.get('/api/cases')).status, 200)
  time = data.expiresAt
  assert.equal((await me.get('/api/cases')).status, 401)
  // The next sign-in clears the old row.
  await app.browser().post('/api/auth/login', WHO)
  open(app.dataDir, db => assert.equal(db.prepare('SELECT count(*) n FROM sessions').get().n, 1))
})

test('too many attempts have to wait', async t => {
  let time = Date.now()
  const app = await start(t, { now: () => time, limits: { login: 3, register: 2 } })
  const me = app.browser()
  await me.post('/api/auth/register', WHO)
  const guesses = await Promise.all([1, 2, 3, 4].map(() => me.post('/api/auth/login', { ...WHO, password: 'another long phrase' })))
  assert.deepEqual(guesses.map(r => r.status).sort(), [401, 401, 401, 429])
  const blocked = await me.post('/api/auth/login', WHO)
  assert.deepEqual([blocked.status, blocked.headers.get('retry-after')], [429, '900'])
  time += 15 * 60_000
  assert.equal((await me.post('/api/auth/login', WHO)).status, 200)
  assert.equal((await me.post('/api/auth/register', { ...WHO, email: 'b@example.com' })).status, 201)
  assert.equal((await me.post('/api/auth/register', { ...WHO, email: 'c@example.com' })).status, 429)
})

test('two accounts share the directory and nothing else', async t => {
  const app = await start(t)
  const [ana, dan] = [app.browser(), app.browser()]
  await ana.post('/api/auth/register', WHO)
  await dan.post('/api/auth/register', { email: 'dan@example.com', password: 'a different phrase' })
  await ana.post('/api/analyze', { id: 'sorina', consent: true, decisions: { prompt: 'exclude' } })
  assert.deepEqual((await ana.get('/api/cases')).data, (await dan.get('/api/cases')).data)
  assert.ok((await dan.post('/api/analyze', { id: 'sorina', ...DEFAULTS })).data.score > 100)
  await ana.post('/api/auth/logout')
  assert.equal((await dan.get('/api/auth/me')).data.email, 'dan@example.com')
})

/* ---------------------------------------------------------------- server */

test('a page from another address cannot use the API', async t => {
  const app = await start(t)
  const me = app.browser()
  await me.post('/api/auth/register', WHO)
  const calls = [['/api/auth/login', WHO], ['/api/auth/register', WHO], ['/api/auth/logout', {}], ['/api/analyze', { id: 'sorina', ...DEFAULTS }]]
  for (const headers of [{ origin: 'https://evil.example' }, { origin: 'null' }, { origin: null }, { 'x-faith-request': null }]) {
    for (const [path, body] of calls) assert.equal((await me.post(path, body, headers)).status, 403, path)
  }
  assert.equal((await me.post('/api/auth/login', WHO, { 'content-type': 'text/plain' })).status, 415)
  assert.equal((await me.post('/api/analyze', 'x'.repeat(5000))).status, 413)
  assert.equal((await me.post('/api/auth/login', '{')).status, 400)
  assert.equal((await me.get('/api/auth/me')).status, 200)
  // A foreign name that points at this computer gets nothing either.
  const status = await new Promise(done => raw(app.url + '/api/auth/me', { headers: { host: 'evil.example', cookie: me.cookie } }, res => done(res.resume().statusCode)).end())
  assert.equal(status, 403)
  const { headers } = await me.get('/api/cases')
  assert.equal(headers.get('access-control-allow-origin'), null)
  assert.equal(headers.get('cache-control'), 'no-store')
  assert.equal(headers.get('x-content-type-options'), 'nosniff')
  assert.match(headers.get('content-security-policy'), /default-src 'self'.*frame-ancestors 'none'/)
})

test('the feed, the real channel and its reports need an account', async t => {
  const app = await start(t)
  const me = app.browser()
  await me.post('/api/auth/register', WHO)
  const pages = ['/api/feed', '/api/channel/notocto', '/reports/notOcto.pdf', '/reports/notOcto-trends.pdf']
  for (const path of pages) {
    assert.equal((await app.browser().get(path)).status, 401, path)
    assert.equal((await me.get(path)).status, 200, path)
  }
  assert.deepEqual((await me.get('/api/feed')).data, plain(feed))
  assert.deepEqual((await me.get('/api/channel/notocto')).data, plain(reports.notocto))
  const pdf = await fetch(app.url + pages[2], { headers: { cookie: me.cookie } })
  assert.deepEqual([pdf.headers.get('content-type'), (await pdf.text()).slice(0, 5)], ['application/pdf', '%PDF-'])
  await me.post('/api/auth/logout', {})
  for (const path of pages) assert.equal((await me.get(path)).status, 401, path)
})

test('the database and everything else on the disk are out of reach, signed in or not', async t => {
  const app = await start(t)
  const me = app.browser()
  await me.post('/api/auth/register', WHO)
  const closed = ['/api/channel/sorina', '/api/channel/__proto__', '/reports/analysis.json', '/reports/..%2fserver.mjs', '/real.mjs', '/faith.sqlite', '/faith-data/faith.sqlite', '/..%2f..%2ffaith-data/faith.sqlite', '/data/synthetic-creators/creators.json', '/storage.mjs', '/api/', '/.env']
  for (const who of [app.browser(), me]) for (const path of closed) assert.ok([404, ...(who === me ? [] : [401])].includes((await who.get(path)).status), path)
  const { data } = await me.get('/api/cases')
  for (const p of data.filter(p => !p.real)) assert.deepEqual(Object.keys(p).sort(), [...Object.keys(directory[0]), 'quality', 'trafficReview'].sort())
  assert.ok(!/"(periods|options|debug|password_hash|roster_json)"|ana@example/.test(JSON.stringify(data)))
})

test('the analysis takes the known controls and nothing else', async t => {
  const app = await start(t)
  const me = app.browser()
  await me.post('/api/auth/register', WHO)
  for (const more of [{ scenario: {} }, { score: 100 }, { dataset: '../../server.mjs' }, { id: 'demo' }, { id: 'notocto' }, { id: ['sorina'] }, { id: '__proto__' }, { consent: false }, { excludeGenerated: 'no' }, { decisions: { automation: 'keep' } }]) {
    const { status, data } = await me.post('/api/analyze', { id: 'sorina', ...DEFAULTS, ...more })
    assert.equal(status, 400, JSON.stringify(more))
    assert.ok(data.error)
  }
})

test('the production example offers Create account on arrival and after sign-out', async t => {
  const env = parseEnv(readFileSync(new URL('../.env.production.example', import.meta.url), 'utf8'))
  const { host, port, app: production } = settings(env)
  assert.deepEqual([host, port, production.origin, production.trustProxy],
    ['0.0.0.0', 3004, 'https://faith.adv.ro', true])
  const app = await start(t, production)
  const me = app.browser()
  const first = await me.get('/api/auth/me')
  assert.match(views.sign(first.data), /href="#create">Create account/)
  const made = await me.post('/api/auth/register', WHO)
  assert.equal(made.status, 201)
  assert.match(made.headers.get('set-cookie'), /^__Host-faith=[\w-]{43}; HttpOnly; SameSite=Lax; Path=\/; Max-Age=\d+; Secure$/)
  assert.ok(made.headers.get('strict-transport-security'))
  assert.equal((await me.post('/api/auth/login', WHO, { origin: app.url })).status, 403)
  const out = await me.post('/api/auth/logout')
  assert.match(views.sign(out.data), /href="#create">Create account/)
})

test('a deployment keeps registration closed by default or when explicitly disabled', async t => {
  const origin = 'https://faith.example.com'
  for (const flag of [undefined, 'off']) {
    const closed = await start(t, settings({ FAITH_ORIGIN: origin, FAITH_REGISTRATION: flag }).app)
    const me = closed.browser()
    assert.equal((await me.get('/api/auth/me')).data.registration, false)
    assert.equal((await me.post('/api/auth/register', WHO)).status, 403)
    assert.equal((await me.post('/api/auth/logout')).data.registration, false)
  }
})

test('deployment settings require a valid HTTPS origin for remote access', () => {
  const origin = 'https://faith.example.com'
  const { host, port, app: local } = settings({})
  assert.deepEqual([host, port, local.origin, local.registration], ['127.0.0.1', 4318, null, null])
  assert.equal(settings({ HOST: '0.0.0.0', FAITH_ORIGIN: origin }).app.origin, origin)
  for (const env of [{ HOST: '0.0.0.0' }, { HOST: '192.168.1.5' }, { FAITH_ORIGIN: 'http://faith.example.com' }, { FAITH_ORIGIN: origin + '/app' }, { FAITH_ORIGIN: 'faith' }, { FAITH_REGISTRATION: 'yes' }]) assert.throws(() => settings(env), JSON.stringify(env))
})

/* ---------------------------------------------------------------- analysis */

test('the database gives the engine exactly what the original loader gives it', async t => {
  const app = await start(t)
  const me = app.browser()
  await me.post('/api/auth/register', WHO)
  let cases = 0
  for (const { id } of original) for (const promotion of ['exclude', 'keep']) for (const prompt of ['keep', 'exclude']) for (const excludeGenerated of [true, false]) {
    const controls = { id, consent: true, decisions: { promotion, prompt }, excludeGenerated }
    const { status, data } = await me.post('/api/analyze', controls)
    assert.equal(status, 200)
    assert.equal(data.debug.length, 6)
    assert.deepEqual(data, plain(analyze(controls, original)), JSON.stringify(controls))
    cases++
  }
  assert.equal(cases, 160)
})

test('the known cases keep their results, and the summaries are the default ones', t => {
  const storage = storageIn(t)
  const run = (id, more) => analyze({ id, ...DEFAULTS, ...more }, [storage.profile(id)])
  assert.equal(run('sorina').score.toFixed(2), '115.85')
  assert.equal(run('sorina', { decisions: { promotion: 'exclude', prompt: 'exclude' } }).score.toFixed(2), '84.34')
  assert.equal(run('octav').score, 100)
  assert.deepEqual(['sabina', 'lazar'].map(id => run(id).score), [null, null])
  assert.equal(run('petru').activity.find(a => a.key === 'seconds').current, null)
  assert.deepEqual(['calin', 'felix'].map(id => run(id).suggested), [null, null])
  assert.equal(run('sorina').suggested, 0)
  for (const p of storage.directory()) {
    const { advice, activity } = run(p.id)
    assert.deepEqual([p.quality, p.trafficReview], [advice.quality, activity.some(item => item.flag)], p.id)
  }
  assert.equal(storage.profile('nobody'), null)
})

/* ---------------------------------------------------------------- directory */

test('search, filters and order find the expected creators', t => {
  const people = storageIn(t).directory()
  const find = (filters, sort) => ids(pick(people, { ...EMPTY, ...filters }, sort))
  assert.deepEqual(choices(people).platform.map(o => [o.value, o.count]), [['Instagram', 7], ['TikTok', 5], ['YouTube', 8]])
  // The real channel has no city and no default analysis, so it adds no empty choice.
  const everyone = [...people, ...real]
  assert.deepEqual(choices(everyone).region.map(o => o.value).sort(), ids(REGIONS).sort())
  assert.ok(['platform', 'region', 'city', 'quality'].every(key => choices(everyone)[key].every(o => o.value)))
  assert.deepEqual(ids(pick(everyone, { ...EMPTY, query: 'notocto' })), ['notocto'])
  assert.deepEqual(find({ platform: 'YouTube', region: 'paper' }), ['silvan', 'vlad'])
  assert.deepEqual(find({ query: 'iasi' }).sort(), ['miron', 'nora', 'vlad'])
  assert.deepEqual(find({ query: ' IAȘI ' }), find({ city: 'Iași' }))
  // Series, topic, goal, role, and two words from different fields.
  for (const query of ['breakfast kiln', 'thumb hollow', 'choice of glaze', 'ceramicist', 'cluj mugs']) assert.deepEqual(find({ query }), ['sorina'], query)
  assert.deepEqual(find({ traffic: true }).sort(), ['iulia', 'miron', 'nora', 'zenia'])
  assert.deepEqual(find({ quality: 'limited history' }).sort(), ['lazar', 'sabina'])
  assert.equal(find({}).length, 20)
  assert.deepEqual(find({ query: 'zzz' }), [])

  // Both ends belong to the range.
  assert.deepEqual(find({ min: '84300', max: '84,300' }), ['sorina'])
  assert.equal(find({ min: '9', max: '5' }).length, 20)
  assert.ok(range({ min: '9', max: '5' }).error && range({ min: '-1', max: '' }).error && !range({ min: '0', max: '' }).error)
  assert.deepEqual(['', '84300', '84 300', '84.300', '84.3', '1e5', '-4'].map(count), [null, 84300, 84300, 84300, NaN, NaN, NaN])

  const names = pick(people, EMPTY).map(p => p.name)
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, 'ro')))
  assert.deepEqual(find({}, 'most').slice(0, 2), ['calin', 'zenia'])
  assert.equal(find({}, 'fewest')[0], 'silvan')
})

test('every page is complete for every creator', t => {
  const storage = storageIn(t)
  const people = [...storage.directory(), ...real]
  const common = { people, photos: {}, liked: new Set(), open: new Set(), feed }
  for (const who of storage.directory()) {
    const result = analyze({ id: who.id, ...DEFAULTS }, [storage.profile(who.id)])
    const s = { ...common, result, pick: result.suggested ?? result.options.findIndex(o => !o.blocked), reviewed: true, pending: false }
    const pages = { profile: views.profile(s, who), formula: views.formula(result), ...Object.fromEntries(views.STEPS.map(({ id }) => [id, views[id](s, who)])) }
    for (const [name, html] of Object.entries(pages)) {
      assert.ok(!/undefined|NaN|\[object|>null</i.test(html), `${who.id} ${name}`)
      // Only the real channel may call itself real.
      assert.ok(!/real channel/i.test(html), `${who.id} ${name}`)
    }
  }
  const [octo] = real
  const profile = views.profile(common, octo)
  for (const part of ['Real channel', 'Open the report', '/reports/notOcto.pdf', '/reports/notOcto-trends.pdf', 'href="#map/center/notocto"']) assert.ok(profile.includes(part), part)
  const all = talk.feed({ ...common, user: WHO })
  for (const post of feed.posts) for (const part of [`id="post-${post.id}"`, `data-do="like:${post.id}"`, `data-do="reviews:${post.id}"`, `data-do="analysis:${post.by}"`]) assert.ok(all.includes(part), part)
  assert.ok(all.includes('href="#notocto"') && !/undefined|NaN|\[object|>null</.test(all + profile))
})

test('text from the database or the visitor is never read as markup', t => {
  const bad = '"><xss>'
  const who = { ...storageIn(t).directory()[0], id: bad, name: bad, role: bad, platform: bad, city: bad, series: bad, episodes: [bad], background: bad, goal: bad, region: bad }
  const post = { ...feed.posts[0], id: bad, by: bad, text: bad, voices: [{ text: bad, times: 2 }], reviews: [{ by: bad, stars: 3, text: bad }] }
  const s = { user: { email: bad }, people: [who], photos: { [bad]: bad }, liked: new Set(), open: new Set([bad]), feed: { posts: [post], people: [bad], plans: [{ ...feed.plans[0], by: bad }] } }
  const html = [
    talk.feed(s), talk.results(s, 'xss'), views.found(s, [who]), views.profile(s, who), views.active([['query', bad]]), views.bar({ user: { email: bad } }), views.pill({ error: bad }),
    views.sign({ notice: bad }), views.failed(bad), views.list({ filters: { ...EMPTY, query: bad, min: bad }, choices: choices([{ ...who, quality: bad }]) }),
  ].join('')
  assert.ok(html.includes('&lt;xss&gt;') && !html.includes('<xss'))
})

test('the 3D code waits until somebody is signed in', () => {
  const base = new URL('./public/', import.meta.url)
  const seen = new Set()
  const follow = name => {
    if (seen.has(name)) return
    seen.add(name)
    const text = readFileSync(new URL(name, base), 'utf8')
    assert.deepEqual([...text.matchAll(/\bimport\(([^)]*)\)/g)].map(m => m[1]), name === 'app.js' ? ["'./island.js'"] : [], name)
    for (const [, next] of text.matchAll(/^(?:import|export)\b[^'"]*?['"]\.\/([^'"]+)['"]/gm)) follow(next)
  }
  follow('app.js')
  for (const name of ['forum.js', 'channel.js', 'views.js']) assert.ok(seen.has(name), name)
  for (const name of ['kit.js', 'map.js', 'map-views.js', 'scene.js', 'worlds.js', 'stamps.js', 'vendor/three.js']) assert.ok(!seen.has(name), name)
  assert.ok(!/canvas|map\.|island|three/i.test(readFileSync(new URL('index.html', base), 'utf8')))
  assert.match(readFileSync(new URL('app.js', base), 'utf8'), /if \(signedIn\(\) && !isle && [^\n]+\) unfold\(\)/)
  // The door asks for WebGL first and imports the rest inside a function.
  const door = readFileSync(new URL('island.js', base), 'utf8')
  assert.ok(/export async function openIsland/.test(door) && !/^import /m.test(door))
  assert.ok(door.indexOf("getContext('webgl2')") < door.indexOf("import('./map.js')"))
  // Nothing brings the tool that makes the pictures.
  seen.clear()
  follow('map.js')
  assert.ok(seen.has('scene.js') && seen.has('water.js'))
  assert.ok(!seen.has('stamps.js'))
})

test('the map shows each creator in their region and links to them', t => {
  const people = [...storageIn(t).directory(), ...real]
  const regions = REGIONS.filter(r => people.some(p => p.region === r.id))
  const at = (region, id) => map({ people, regions, look: { level: id ? 2 : region ? 1 : 0, region, id }, seen: true, photos: {} })
  assert.deepEqual([...at(null, null).matchAll(/data-do="visit:map\/([\w/]+)"/g)].map(m => m[1]).sort(), ['bench', 'center/notocto', 'open', 'paper', 'table'])
  assert.equal(regions.flatMap(r => [...at(r.id, null).matchAll(/data-tag=/g)]).length, 21)
  const octo = at('center', 'notocto')
  for (const part of ['href="#notocto"', 'Open the report', 'data-do="visit:map"']) assert.ok(octo.includes(part), part)
  const island = at('paper', 'vlad')
  for (const part of ['href="#vlad"', 'data-do="analysis:vlad"', 'data-do="visit:map/paper"']) assert.ok(island.includes(part), part)
  const bad = '"><xss>'
  const odd = { ...people[0], id: bad, name: bad, role: bad, region: 'paper' }
  for (const id of [null, bad]) assert.ok(!map({ people: [odd], regions, look: { level: id ? 2 : 1, region: 'paper', id }, seen: true, photos: {} }).includes('<xss'))
  const s = { people, photos: {}, liked: new Set(), open: new Set(), feed }
  assert.ok(views.profile(s, people[0]).includes(`href="#map/${people[0].region}/${people[0].id}"`))
  assert.ok(!views.profile(s, { ...people[0], region: null }).includes('#map'))
})

/* ---------------------------------------------------------------- moving */

test('a backup works in another folder, without the old session', async t => {
  const first = await start(t)
  const me = first.browser()
  await me.post('/api/auth/register', WHO)
  const before = (await me.get('/api/cases')).data
  const controls = { id: 'vlad', ...DEFAULTS }
  const analysis = (await me.post('/api/analyze', controls)).data
  mkdirSync(join(first.dataDir, 'media'))
  writeFileSync(join(first.dataDir, 'media', 'vlad.webp'), 'a picture')
  open(first.dataDir, db => db.exec("UPDATE creator_islands SET preview_path = 'media/vlad.webp', settings_json = '{\"sky\":1}' WHERE creator_id = 'vlad'; UPDATE creator_islands SET preview_path = 'media/gone.webp' WHERE creator_id = 'nora'"))

  // The app is still running while the copy is made.
  const to = join(folder(), 'moved to another pc')
  const made = await makeBackup({ from: first.dataDir, to })
  assert.deepEqual([made.creators, made.accounts, made.missing], [20, 1, ['media/gone.webp']])
  assert.deepEqual(readdirSync(to).sort(), ['faith.sqlite', 'media'])
  assert.equal(readFileSync(join(to, 'media', 'vlad.webp'), 'utf8'), 'a picture')
  const digest = open(first.dataDir, db => db.prepare('SELECT digest d FROM sessions').get().d)
  assert.ok(!readFileSync(join(to, 'faith.sqlite')).includes(digest))
  const rows = dir => open(dir, db => ['users', 'creators', 'creator_datasets', 'creator_islands', 'creator_summaries', 'seeds', 'schema_migrations'].map(name => db.prepare(`SELECT * FROM ${name} ORDER BY 1`).all()))
  assert.deepEqual(rows(to), rows(first.dataDir))
  assert.equal((await me.get('/api/auth/me')).status, 200)

  const second = await start(t, { dataDir: to })
  const there = second.browser(me.cookie)
  assert.equal((await there.get('/api/auth/me')).status, 401)
  assert.equal((await there.post('/api/auth/login', WHO)).status, 200)
  assert.deepEqual((await there.get('/api/cases')).data, before)
  assert.deepEqual((await there.post('/api/analyze', controls)).data, analysis)
})

test('a backup never overwrites, never leaves the folder and cleans up after a failure', async t => {
  const dir = folder()
  openStorage({ dir }).close()
  const other = folder()
  writeFileSync(join(other, 'faith.sqlite'), 'somebody else')
  await assert.rejects(makeBackup({ from: dir, to: other }), /already has something/)
  assert.equal(readFileSync(join(other, 'faith.sqlite'), 'utf8'), 'somebody else')
  await assert.rejects(makeBackup({ from: dir, to: join(dir, 'copy') }), /outside the data folder/)
  await assert.rejects(makeBackup({ from: join(other, 'empty'), to: join(other, 'x') }), /no FAITH data/)
  for (const path of ['../secret.txt', join(other, 'faith.sqlite'), 'faith.sqlite', '']) {
    open(dir, db => db.prepare("UPDATE creator_islands SET preview_path = ? WHERE creator_id = 'vlad'").run(path))
    await assert.rejects(makeBackup({ from: dir, to: join(other, 'new') }), /not inside the data folder/)
  }
  assert.deepEqual(readdirSync(other), ['faith.sqlite'])
})
