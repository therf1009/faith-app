// Keep the published examples usable by a separate frontend checkout.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { local } from './fixtures.mjs'
import { reduceActivity } from './public/local-activity.js'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r', '')
const document = read('../docs/coordination/API-CONTRACT.md')
const examples = [], sequences = []
for (const [, type, body] of document.matchAll(/^```(jsonl?)\n([\s\S]*?)\n```$/gm)) {
  if (type === 'jsonl') sequences.push(body.split('\n').map(line => JSON.parse(line)))
  else examples.push(JSON.parse(body))
}
const sequence = action => sequences.find(rows => rows[0]?.action === action)

// Documents can round decimal rates. Check every included field and the
// complete array lengths without depending on unspecified additional fields.
function excerpt(actual, expected, path = 'example') {
  if (Array.isArray(expected)) {
    assert.ok(Array.isArray(actual), path)
    assert.equal(actual.length, expected.length, path)
  }
  if (expected !== null && typeof expected === 'object') {
    for (const [k,v] of Object.entries(expected)) excerpt(actual?.[k], v, path+'.'+k)
  } else if (typeof expected === 'number') {
    assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) < 1e-10,
      path+' expected '+expected+', received '+actual)
  } else assert.equal(actual, expected, path)
}

test('the published workspace and Forum write sequences run in order on fresh data', async t => {
  const {visitor} = await local(t)
  const person = visitor()
  await person.register('contract', 'creator')
  let account
  for (const request of sequence('setup')) {
    const body = request.id === 'ACCOUNT' ? { ...request, id: account } : request
    const {status, data} = await person.home(body)
    assert.equal(status, 200, request.action)
    assert.equal(data.revision, request.revision+1)
    if (request.action === 'add') {
      account = data.primary
      const {island, consentedAt, primary, accounts, ...profile} = examples.find(e=>e.primary==='ACCOUNT')
      excerpt(data, profile)
      excerpt(data.accounts, [{ ...accounts[0], id: account }])
    }
  }
  let id
  for (const request of sequence('post')) {
    const body = request.id === 'POST' ? { ...request, id } : request
    const {status, data} = await person.send('/api/forum', body)
    assert.equal(status, 200, request.action)
    assert.equal(data.ok, true)
    if (request.action === 'post') id = data.id
  }
  assert.equal((await person.send('/api/forum')).data.total, 0)
})

test('documented file, bucket payload and both result excerpts agree with the running API', async t => {
  const {visitor} = await local(t)
  const [setup,add] = sequence('setup')
  const body = examples.find(e => e.action === 'local')
  const file = JSON.parse(read('./public/reply-example.json'))
  assert.deepEqual(body, { action:'local', revision:2, id:'ACCOUNT', complete:true, ...reduceActivity(file) })
  for (const request of [body, examples.find(e => e.action === 'summary')]) {
    const user = visitor()
    await user.register('contract-'+request.action, 'creator')
    await user.home(setup)
    const {primary} = (await user.home(add)).data
    const {status,data} = await user.home({ ...request, id: primary })
    assert.equal(status, 200)
    if (request.action === 'local') excerpt(data.accounts[0], examples.find(e => e.source === 'local'))
    else excerpt(data.accounts[0].result, examples.find(e => e.score === 150))
  }
})

test('the published disclosure example exactly matches its anonymous counts and alternative', async t => {
  const {visitor, url} = await local(t)
  const file = await fetch(url+'/reply-disclosure-example.json')
  assert.equal(file.status, 200)
  assert.match(file.headers.get('content-type'), /application\/json/)
  const reduced = reduceActivity(await file.json())
  const base = examples.find(e=>e.action==='local')
  const extra = examples.find(e=>e.disclosures)
  assert.deepEqual({ ...base, ...extra }, { action:'local', revision:2, id:'ACCOUNT', complete:true, ...reduced })
  const a = visitor()
  await a.register('contract-disclosure', 'creator')
  const [setup,add] = sequence('setup')
  await a.home(setup)
  const {primary} = (await a.home(add)).data
  const {status,data} = await a.home({ ...base, ...extra, id:primary })
  assert.equal(status, 200)
  excerpt(data.accounts[0].result, examples.find(e=>e.disclosureCheck))
})
