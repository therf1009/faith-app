import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { reconcile } from '../qa/creators.mjs'
import { local, series, setup } from './fixtures.mjs'
import { openFile } from './storage.mjs'
import { formula, performance, potentialParts } from './public/views.js'
import { change } from './public/channel.js'

const read = path => JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'))
const saved = read('data/synthetic-creators/analysis.json')
const archive = read('data/youtube/notOcto/2026-12-12/phase-3.json')

test('measured viewers have other weights, so no table of 70 and 30 is shown for them', () => {
  assert.equal(potentialParts({potential:67.8,loyalty:75,index:125,viewerLoyalty:40}),null)
  assert.equal(potentialParts({potential:null,loyalty:20,index:null,viewerLoyalty:null}),null)
  assert.deepEqual(potentialParts({potential:30,loyalty:0,index:400,viewerLoyalty:null}),{back:0,change:100,total:30})
})

test('the published creator refresh is reproducible from the original evidence', () => reconcile())

/** "How we count" has one meaning for Potential, and its parts add up to the server's score. */
function explained(result) {
  const p=result.phase3, how=formula(result), parts=potentialParts(p)
  assert.match(how,/<summary>FAITH index<\/summary>/)
  assert.doesNotMatch(how,/<summary>Potential<\/summary>|NaN|undefined/)
  assert.equal(Boolean(parts),p.potential!=null,result.id)
  if (!parts) return assert.match(how,/It needs a comparison of two months and at least 20 accounts/)
  assert.ok(Math.abs(parts.total-p.potential)<=0.0501,result.id)
  assert.equal(parts.back,100*p.returning/p.prior.responders)
  assert.ok(how.includes(`<td>${p.potential}</td>`) && how.includes(`${p.returning} of ${p.prior.responders} is `),result.id)
}

test('the signed-in directory matches both report scenarios and respects evidence limits',async t=>{
  const app=await local(t), browser=app.visitor()
  await browser.register('directory','creator')
  const list=await browser.send('/api/cases')
  assert.equal(list.status,200)
  assert.deepEqual(list.data.map(c=>c.id).sort(),[...saved.map(r=>r.id),'notocto'].sort())
  for (const row of saved) {
    const request = prompt => browser.send('/api/analyze',{id:row.id,consent:true,decisions:{prompt}})
    const {status,data}=await request('keep')
    assert.equal(status,200)
    assert.deepEqual(data.phase3,row.phase3,row.id)
    const p=data.phase3
    const page=performance({result:data})
    explained(data)
    assert.ok(page.includes(p.potential==null?'Potential unavailable':'Potential '+p.potential+'/100'))
    assert.ok(page.includes('('+Number(row.returnRate.toFixed(1))+'%)'))
    assert.doesNotMatch(page,/NaN|undefined|Scout/)
    // Independent check using unrounded counts on the default review.
    const raw = row.score==null ? null : 70*row.returning/row.previousAccounts + 30*Math.min(1,row.score/200)
    if(raw===null) assert.equal(p.potential,null)
    else assert.ok(Number.isFinite(p.potential) && Math.abs(raw-p.potential)<=0.050000001)
    assert.equal(p.viewerLoyalty,null)
    assert.equal(p.scout,null)
    assert.ok(p.notes.every(n=>!n.includes('Scout')))
    assert.equal(p.viewGrowth,null)
    assert.equal(p.trend,'unknown')
    assert.deepEqual(p.diagnosis,{added:null,lost:null,net:null,adjusted:null})
    const other=await request('exclude')
    assert.equal(other.status,200)
    assert.equal(other.data.phase3.potential,row.withoutSharedWording.potential)
    assert.equal(other.data.phase3.index,row.withoutSharedWording.index)
    explained(other.data)
    if(row.id==='sorina')assert.match(performance({result:other.data}),/Potential 39\/100/)
  }
  const channel=await browser.send('/api/channel/notocto')
  assert.equal(channel.status,200)
  assert.deepEqual(channel.data.phase3,archive.phase3)
  assert.match(change({result:channel.data}),/11 earlier commenting accounts, 2 \(18\.2%\)/)
  const {historicalOverlap:h,runs}=channel.data.phase3
  assert.deepEqual([h.accountsInBoth,h.earlierAccounts,h.laterAccounts],[2,11,18])
  assert.equal(h.pctOfEarlier,200/11)
  assert.deepEqual(runs.map(({result:r})=>[r.prior.posts,r.current.posts]),[[0,0],[0,0],[0,0],[2,2],[0,2],[0,0],[24,17]])
  for (const {result:r} of runs) {
    for (const k of ['index','growth','loyalty','viewerLoyalty','viewGrowth','potential','scout']) assert.equal(r[k],null,k)
    assert.ok(r.notes.some(n=>n.includes('First-week responses are unavailable')))
    assert.equal(r.diagnosis.net,null)
  }
  assert.equal((await browser.send('/api/analyze',{id:'notocto',consent:true})).status,400)
})

test('an older saved sample refreshes with its own review settings and original timestamp',async t=>{
  const app=await local(t), browser=app.visitor()
  await browser.register('saved','creator')
  await browser.home({...setup,revision:0})
  const id=(await browser.home({...series,revision:1})).data.primary
  await browser.home({id,action:'sample',sample:'sorina',revision:2})
  const savedRules=await browser.home({id,action:'rules',revision:3,decisions:{promotion:'exclude',prompt:'exclude'},excludeGenerated:true})
  assert.equal(savedRules.status,200)
  const account=savedRules.data.accounts[0]
  assert.equal(account.result.phase3.potential,39)
  const db=openFile(join(app.dataDir,'faith.sqlite'))
  try {
    const old=db.prepare("UPDATE channel_evidence SET revision_key='account-v3-old', result_json='{}' WHERE channel_id=?").run(id)
    assert.equal(old.changes,1)
    const refreshed=(await browser.home()).data.accounts[0]
    assert.deepEqual(refreshed,account)
    assert.deepEqual((await browser.send('/api/studio')).data.report.topics[0],refreshed.result.phase3)
  } finally {db.close()}
})
