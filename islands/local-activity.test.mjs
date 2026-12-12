import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { analyze } from '../engine.mjs'
import { localReport } from './analysis.mjs'
import { local, series, setup, credentials } from './fixtures.mjs'
import { openFile } from './storage.mjs'
import { loadSeed } from './seed.mjs'
import { compressPeriod, localActivity, reduceActivity } from './public/local-activity.js'

const now = Date.parse('2026-12-13T00:00:00Z')
const file = readFileSync(new URL('./public/reply-example.json', import.meta.url),'utf8')
const fixture = () => JSON.parse(file)
const counts = () => ({ complete:true,...reduceActivity(fixture(),now) })
const options = ['keep','exclude']
const route = '/api/workspace/review'

test('all twenty logs agree between the local count reduction and the full engine for all four decisions', () => {
  for (const { log } of loadSeed().creators) {
    const data = JSON.parse(log)
    const [prior,current] = data.periods.map(compressPeriod)
    const input = { start:'2026-10-10', prior, current, fictional:true, complete:true }
    for (const prompt of options) for (const promotion of options) {
      const decisions = { prompt,promotion }
      const result = localReport(input,now,{decisions})
      const reference = analyze({ id:'demo',consent:true,decisions },[data])
      for (const key of ['score','filteredGrowth','observedGrowth','fragile','sensitivity','reason','promptSensitivity']) {
        assert.deepEqual(result[key],reference[key],data.name+' '+key)
      }
      for (const key of ['prior','current']) {
        const part = result[key]
        assert.equal(part.buckets.reduce((a,b)=>a+b),part.observed)
        assert.deepEqual(part.perPost,reference[key].perPost.map(({observed,filtered})=>({observed,filtered})))
      }
      assert.equal(result.loyalty,null)
      assert.equal(result.marketGrowth,null)
      assert.deepEqual(result.activity,[])
      assert.deepEqual(result.options,[])
    }
  }
})

test('only mutually exclusive counts leave the client, including overlapping labels and empty posts', async () => {
  const blob = new Blob(['\uFEFF',file])
  const data = await localActivity(blob)
  assert.deepEqual(data, {start:'2026-10-10',fictional:true,prior:Array(5).fill([4,1,0,0,0]),current:Array(5).fill([5,1,0,0,0])})
  const example = localReport({complete:true,...data},now)
  assert.deepEqual([example.score,example.observedGrowth,example.filteredGrowth],[125,20,25])
  const input = fixture()
  input.posts[0].replies[0].text = 'PRIVATE-TRACER'
  input.posts[0].replies.push({id:'self',user:'creator',time:input.posts[0].at,text:'mine'})
  input.posts[1].replies.push({id:'late',user:'later',time:'2026-10-21T12:00:00Z',text:'after seven days'})
  input.posts[2].replies = []
  const reduced = reduceActivity(input,now)
  assert.deepEqual(reduced.prior.slice(0,3),[[4,1,0,0,0],[4,1,0,0,0],[0,0,0,0,0]])
  assert.doesNotMatch(JSON.stringify(reduced),/TRACER|reply-|reader-|print-|T12:|creator|later/)
  // An ordinary reply always wins. A pair with both optional flags counts if either is retained.
  const source = { ...counts(), current:Array(5).fill([2,4,1,2,3]) }
  for(const [promotion,prompt,filtered] of [['keep','keep',8],['keep','exclude',6],['exclude','keep',7],['exclude','exclude',2]]) {
    const r = localReport(source,now,{decisions:{promotion,prompt}})
    assert.deepEqual([r.current.observed,r.current.filtered],[60,5*filtered])
  }
})

test('the private importer fails closed on malformed aliases, times, consent, unbounded sizes or raw fields', async () => {
  for (const edit of [
    x=>{x.fictional='yes'}, x=>{x.owner='raw'}, x=>{x.start='2026-02-31'}, x=>{x.start='2026-12-01'},
    x=>{x.posts[0].id=x.posts[1].id}, x=>{x.posts[0].at='2026-10-01T10:00:00Z'},
    x=>{x.posts[0].replies[0].id=x.posts[1].replies[0].id}, x=>{x.posts[2].replies[0].bot='unknown'},
    x=>{x.posts[0].replies[0].user='example@example.test'}, x=>{x.posts[0].replies[0].text='  '},
    x=>{x.posts[0].replies[0].time='2026-10-09T12:00:00Z'}, x=>{x.posts=[]},
  ]) {
    const input=fixture()
    edit(input)
    assert.throws(()=>reduceActivity(input,now))
  }
  await assert.rejects(localActivity({ size:2*1024*1024+1 }))
  await assert.rejects(localActivity(new Blob(['not json'])))
  for (const patch of [{fictional:null},{complete:false},{prior:[[1,-1,2,3,4]]},{current:[[1,2,3]]},
    {prior:[[5000,1,0,0,0]]},{prior:[[1,0,0,2,'x']]},{current:[] ,prior:[]}]) {
    assert.throws(()=>localReport({...counts(),...patch},now))
  }
})

test('local rules preview, deliberate save, restart, private narrative and withdrawal keep identities out of storage', async t => {
  const app = await local(t,{now:()=>now})
  const a=app.visitor(), b=app.visitor()
  await a.register('maker','creator')
  await b.register('other')
  await a.home({ ...setup, revision:0 })
  const before = (await a.home({ ...series, revision:1 })).data
  const id = before.primary
  const example = await fetch(app.url+'/reply-example.json')
  assert.deepEqual(await example.json(),fixture())
  const localData = { action:'local',revision:2,id,...counts() }
  assert.equal((await a.home({...localData,posts:fixture().posts})).status,400)
  const saved = (await a.home(localData)).data
  assert.equal(saved.accounts[0].source,'local')
  assert.equal(saved.accounts[0].fictional,true)
  assert.equal(saved.career,before.career)
  const current = Array(5).fill([3,1,0,3,0])
  const changed = (await a.home({...localData,fictional:false,current,revision:3})).data
  const report = changed.accounts[0].result
  assert.equal(report.score,150)
  assert.match(changed.career,/changes the direction/)
  assert.doesNotMatch(changed.career,/rose/)
  const decisions = { promotion:'exclude', prompt:'exclude' }
  const payload = { revision:4, id, decisions }
  assert.equal((await b.send(route,{...payload,revision:0})).status,403)
  const preview = (await a.send(route,payload)).data
  assert.equal(preview.score,75)
  assert.deepEqual((await a.home()).data,changed)
  const persist = { action:'rules', ...payload }
  for (const patch of [{decisions:{prompt:'exclude'}},{decisions:{...decisions,automation:'keep'}},{excludeGenerated:true},{text:'no'}]) {
    assert.equal((await a.home({...persist,...patch})).status,400)
  }
  const kept=(await a.home(persist)).data
  assert.deepEqual(kept.accounts[0].result,preview)
  assert.equal(kept.revision,5)
  assert.equal((await a.home(persist)).status,409)
  await a.home({ action:'visibility', revision:5, listed:true })
  const publicView=(await b.send('/api/members')).data.items[0]
  assert.equal(publicView.career,before.career)
  assert.doesNotMatch(JSON.stringify(publicView),/score|prompt|rules|reviewed/)
  await app.stop()
  const db = openFile(join(app.dataDir,'faith.sqlite'))
  try {
    const inputs=db.prepare('SELECT input_json FROM channel_evidence').get()
    assert.doesNotMatch(inputs.input_json,/reply-|reader-|print-|T12:|replies|alias|miraprints/)
    db.exec("UPDATE channel_evidence SET revision_key='previous-engine'")
  } finally { db.close() }
  const again=await local(t,{dataDir:app.dataDir,now:()=>now})
  const owner=again.visitor()
  await owner.send('/api/auth/login',credentials('maker'))
  const fresh=(await owner.home()).data
  assert.deepEqual(fresh.accounts[0].result,preview)
  assert.equal((await owner.home({action:'revoke',revision:6,confirm:true})).data.accounts.length,0)
})

test('saved example rules survive a recalculation but never become a member’s career', async t => {
  const app=await local(t)
  const a=app.visitor()
  await a.register('maker')
  await a.home({...setup,revision:0})
  const before=(await a.home({...series,revision:1})).data
  const id=before.primary
  const preset=(await a.home({action:'sample',sample:'sorina',id,revision:2})).data
  assert.equal(preset.accounts[0].result.advice.quality,'sensitive to wording')
  const controls={id,revision:3,decisions:{prompt:'exclude',promotion:'exclude'},excludeGenerated:false}
  const preview=(await a.send(route,controls)).data
  const saved=(await a.home({...controls,action:'rules'})).data
  assert.deepEqual(saved.accounts[0].result,preview)
  assert.deepEqual((await a.home()).data,saved)
  assert.equal(saved.career,before.career)
  const changed=(await a.home({action:'summary',id,revision:4,start:'2026-10-10',complete:true,
    prior:Array(5).fill([4,4]),current:Array(5).fill([6,6])})).data
  assert.equal(changed.accounts[0].result.score,150)
  assert.equal((await a.home({...controls,action:'rules',revision:5})).status,400)
})

test('reject near-limit uploads cleanly, then accept the next authorised request',async t=>{
  const a=(await local(t)).visitor()
  await a.register('limits')
  const over={ ...setup, revision:0, name:'a'.repeat(1024*1024) }
  for(let i=0;i<5;i++){
    const response=await a.home(over)
    assert.equal(response.status,413)
    assert.match(response.data.error,/too much data/)
  }
  assert.equal((await a.home({...setup,revision:0})).status,200)
})
