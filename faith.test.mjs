import test from 'node:test'
import assert from 'node:assert/strict'
import { cases, windows, DAY } from './cases.mjs'
import { analyze, eligible, classify } from './engine.mjs'
import { createApp } from './server.mjs'

const run=(options={},source=cases)=>analyze({consent:true,id:'mara',...options},source)

test('analysis requires simulated consent and valid, limited controls',()=>{
  assert.throws(()=>run({consent:false}),/permission/)
  assert.throws(()=>run({id:'outside'}),/fictional/)
  for(const decisions of [{automation:'keep'},{prompt:'maybe'},[],null]) {
    assert.throws(()=>run({decisions}),/controls/)
  }
  assert.throws(()=>run({excludeGenerated:1}),/controls/)
})

test('only the first seven days count, with no self replies, late or duplicate events',()=>{
  const data=cases[0].periods[0]
  const rows=eligible(data,0)
  assert.equal(rows.length,101) // 100 pairs plus a second reply
  assert.ok(rows.some(r=>r.text.includes('too loud')))
  assert.ok(!rows.some(r=>['late','creator'].includes(r.user)))
  const r=rows[0], edge=data.posts[0].at+7*DAY
  assert.equal(eligible({...data,replies:[{...r,time:edge}]},0).length,0)
  assert.equal(eligible({...data,replies:[{...r,time:edge-1}]},0).length,1)
  assert.equal(eligible(data,1).length,0)
})

test('repeats require five accounts, three posts, long wording and a rolling ten-minute window',()=>{
  const rows=Array.from({length:5},(_,i)=>({id:i,post:i%3,user:i,time:599000+i*150000,
    text:'Please bring the live show to our town again!'}))
  assert.equal(classify(rows).size,5)
  for(const change of [{user:1},{time:1199001},{text:'Great show!'}])
    assert.equal(classify([...rows.slice(0,4),{...rows[4],...change}]).size,0)
  assert.equal(classify(rows.map(r=>({...r,post:r.id%2}))).size,0)
  assert.equal(classify(rows.map(r=>({...r,text:'Nice!'}))).size,0)
})

test('only this creator’s account and post pairs contribute to the index',()=>{
  const {prior:a,current:b,score,observedGrowth,filteredGrowth}=run()
  assert.deepEqual([a.observed,b.observed,a.filtered,b.filtered],[100,240,80,120])
  assert.deepEqual([a.rate,b.rate,score,observedGrowth,filteredGrowth],[8,12,150,140,50])
  assert.equal(run({},[cases[0]]).score,score)
  assert.equal(run({id:'toni'}).score,75)
})

test('review adjusts both periods, retains source exclusions and changes matching evidence',()=>{
  const keep=run({decisions:{promotion:'keep'}})
  assert.deepEqual([keep.prior.filtered,keep.current.filtered,keep.score],[90,180,200])
  assert.equal(keep.current.removed,60)
  assert.equal(run().score,150)
  assert.equal(run().options[1].own.accounts,19)
  assert.equal(run({decisions:{prompt:'exclude'}}).options[1].own.accounts,9)
})

test('market reposts count once, assisted and unknown remain, and the index stays fixed',()=>{
  const filtered=run(),all=run({excludeGenerated:false}), m=filtered.current.market
  assert.deepEqual([m.posts,m.works,m.generated,m.assisted,m.unknown,m.selected],[200,160,80,11,14,80])
  assert.equal(m.allRequests,all.current.market.requests)
  assert.ok(m.allRequests>m.requests)
  assert.equal(filtered.score,all.score)
  assert.equal(all.marketGrowth,100)
  assert.equal(filtered.marketGrowth.toFixed(1),'14.3')
  assert.equal(all.options[0].own.accounts,filtered.options[0].own.accounts)
  assert.ok(all.options[1].external>filtered.options[1].external)
})

test('traffic anomalies signal review only and a view spike alone is insufficient',()=>{
  const {activity,score}=run()
  assert.deepEqual(activity.filter(a=>a.flag).map(a=>a.key),['views','follows','shares','clicks'])
  const copy=structuredClone(cases[0])
  copy.periods[1].traffic.seconds=50
  const result=run({},[copy])
  assert.equal(result.activity[0].flag,false)
  assert.equal(result.score,score)
})

test('external disclosure evidence excludes the creator’s own posts',()=>{
  const copy=structuredClone(cases[0])
  const feed=copy.periods[1].feed
  feed.unshift({...feed[1],id:'own',publisher:'creator',disclosure:'Out of scope'})
  const {market}=run({},[copy]).current
  assert.equal(market.posts,200)
  assert.equal(market.publishers,17)
  assert.match(market.disclosure,/entire audio/)
  assert.match(market.reply,/Bucharest/)
})

test('missing history, zero baseline and an empty period do not give a fabricated score',()=>{
  const sparse=run({id:'ivo'})
  assert.equal(sparse.score,null)
  assert.match(sparse.reason,/five posts/)
  const copy=structuredClone(cases[0])
  copy.periods[0].replies=[]
  assert.match(run({},[copy]).reason,/20 qualifying/)
  copy.periods[0].posts=[]
  assert.equal(run({},[copy]).prior.rate,null)
  assert.equal(run({},[copy]).score,null)
})

test('an out-of-window post cannot dilute the rate',()=>{
  const copy=structuredClone(cases[0])
  copy.periods[1].posts.push({id:'old',at:windows[0]})
  assert.equal(run({},[copy]).score,150)
})

test('one influential post triggers a caution when its removal flips growth',()=>{
  const copy=structuredClone(cases[0])
  const data=copy.periods[1]
  data.replies=data.replies.filter(r=>r.user.startsWith('reader') && Number(r.user.slice(6))<60)
  const first=data.replies[0]
  for(let i=0;i<30;i++)data.replies.push({...first,user:'extra'+i,id:'extra'+i})
  assert.equal(run({},[copy]).fragile,true)
})

test('blocked opportunities never win and changing reviewed evidence can change the suggestion',()=>{
  assert.equal(run().suggested,0)
  assert.equal(run({id:'ivo'}).suggested,1)
  assert.equal(run({id:'ivo',decisions:{prompt:'exclude'}}).suggested,0)
  const copy=structuredClone(cases[0])
  copy.options[0][5]='Schedule clash'
  assert.equal(run({},[copy]).suggested,1)
  copy.periods[1].replies=[]
  assert.equal(run({},[copy]).suggested,null)
})

test('local HTTP server wires the frontend to the same calculations and rejects uploads',async t=>{
  const server=createApp()
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>server.close())
  const url='http://127.0.0.1:'+server.address().port
  const post=body=>fetch(url+'/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body})
  for(const file of ['/','/type.css','/style.css','/app.js']){
    const response=await fetch(url+file)
    assert.equal(response.status,200)
    assert.ok((await response.text()).length>300)
  }
  assert.equal((await fetch(url+'/cases.mjs')).status,404)
  const list=await (await fetch(url+'/api/cases')).json()
  assert.deepEqual(list.map(c=>c.id),['mara','toni','ivo'])
  assert.ok(list.every(c=>!c.periods))
  for(const body of ['{','null','{}','{"consent":true,"id":"mara","upload":[]}']){
    assert.equal((await post(body)).status,400)
  }
  assert.equal((await post('x'.repeat(4100))).status,413)
  const response=await post(JSON.stringify({consent:true,id:'mara',decisions:{promotion:'keep'}}))
  assert.equal(response.status,200)
  assert.equal((await response.json()).score,200)
})
