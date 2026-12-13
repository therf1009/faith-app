import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze } from '../engine.mjs'
import { creators } from './creators.mjs'
import { bar, performance, sign, help, formula, opportunities } from './public/views.js'
import { active, workspace, dialogue } from './public/workspace.js'
import { identity } from './design.mjs'
import { series, setup } from './fixtures.mjs'

test('shared wording sensitivity, measured pairs and demo provenance are visible in both directions', () => {
  for (const prompt of ['keep','exclude']) {
    const result = analyze({ id: 'sorina', consent: true, decisions: { prompt } }, creators)
    const page = performance({ result })
    assert.match(page, /Counted responses/)
    assert.match(page, /In 3D · 1 figure ≈ 4 responses/)
    assert.doesNotMatch(page, /Total comments|real people/)
    assert.match(page, prompt === 'keep' ? /Setting shared wording aside gives <b>−16%/ : /Counting shared wording gives <b>\+16%/)
    assert.match(page, /data-key="compare-prompts"/)
    assert.match(formula(result), /Likes in example posts are scripted/)
    const signOff = opportunities({ result, pick:null }, creators.find(c=>c.id==='sorina'))
    assert.match(signOff,/id="signed"[^>]+disabled/)
    assert.match(signOff,/We checked the filters, the replies and this choice together/)
    assert.match(signOff,/Choose an available idea/)
  }
  assert.match(bar({stage:'feed',people:[{real:true}]}), /1 real channel/)
  assert.doesNotMatch(help(false), /notOcto/)
  assert.match(help(false), /up to 12 listed profiles/)
  assert.match(help(false), /once per post in its first seven days/)
  assert.match(help(false), /Source-marked automatic replies stay out/)
  assert.doesNotMatch(help(false), /shows everybody|one comment, or a few|overrule them/)
  assert.match(sign({stage:'create'}), /name="role" value="creator"/)
  assert.doesNotMatch(sign({stage:'signin'}), /name="role"/)
})

test('personal screens label fictional results, encode text and keep preview effects reversible', () => {
  const result = analyze({id:'sorina',consent:true}, creators)
  const account = { ...series, id: 'one', result, source: 'sample', sample: 'sorina' }
  const home = { ...identity({ ...setup, member_id:'sample' },[account]), profile: setup, primary: 'one', accounts: [account], samples: [{id:'sorina',name:'Sorina'}], providers: [], consentedAt: Date.now() }
  const s = { home }
  assert.equal(active(s).id,'one')
  assert.match(workspace(s), /Fictional example · Sorina/)
  assert.match(workspace({ ...s, preview:result }), /Restore saved result/)
  assert.doesNotMatch(workspace(s), /Restore saved result/)
  assert.match(dialogue(home,account,'visibility'), /scores stay private/)
  assert.match(dialogue(home,account,'revoke'), /Withdraw and erase/)
  result.advice.next = '<danger>'
  assert.ok(workspace(s).includes('&lt;danger&gt;'))
  assert.doesNotMatch(workspace(s), /<danger>|NaN|undefined|>null</)
})
