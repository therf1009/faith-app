import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze } from '../engine.mjs'
import { creators } from './creators.mjs'
import { bar, performance, sign, help, formula } from './public/views.js'
import { active, workspace, dialogue } from './public/workspace.js'
import { identity } from './design.mjs'
import { series, setup } from './fixtures.mjs'

test('shared wording sensitivity, measured pairs and demo provenance are visible in both directions', () => {
  for (const prompt of ['keep','exclude']) {
    const result = analyze({ id: 'sorina', consent: true, decisions: { prompt } }, creators)
    const page = performance({ result })
    assert.match(page, /Counted pairs/)
    assert.doesNotMatch(page, /Total comments|real people/)
    assert.match(page, prompt === 'keep' ? /Setting shared wording aside gives <b>−16%/ : /Counting shared wording gives <b>\+16%/)
    assert.match(page, /data-key="compare-prompts"/)
    assert.match(formula(result), /Likes in example posts are scripted/)
  }
  assert.match(bar({stage:'feed',people:[{real:true}]}), /1 real channel/)
  assert.doesNotMatch(help(false), /notOcto/)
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
