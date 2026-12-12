import test from 'node:test'
import assert from 'node:assert/strict'
import { cases, windows, DAY } from './cases.mjs'
import { analyze, eligible, classify } from './engine.mjs'
import { classifyIntent } from './matching.mjs'
import { market } from './market.mjs'
import { createApp } from './server.mjs'

const run=(options={},source=cases)=>analyze({consent:true,id:source[0].id,...options},source)
const reply=(post,user,id,text='A quiet moment')=>({post:post.id,user,id,text,time:post.at+1000})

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
  assert.equal(eligible({...data,start:windows[1]},1).length,0)
})

test('repeats require five accounts, three posts, long wording and a rolling ten-minute window',()=>{
  const rows=Array.from({length:5},(_,i)=>({id:i,post:i%3,user:i,time:599000+i*150000,
    text:'Please bring the live show to our town again!'}))
  assert.equal(classify(rows).size,5)
  for(const change of [{user:1},{time:1199001},{text:'Great show!'}])
    assert.equal(classify([...rows.slice(0,4),{...rows[4],...change}]).size,0)
  assert.equal(classify(rows.map(r=>({...r,post:r.id%2}))).size,0)
  assert.equal(classify(rows.map(r=>({...r,text:'Nice!'}))).size,0)
  const promo=rows.map(r=>({...r,text:'Cumpără urmăritori noi pentru pagina ta prin această promovare'}))
  assert.deepEqual([...classify(promo).values()],Array(5).fill('promotion'))
})

test('only this creator’s account and post pairs contribute to the index',()=>{
  const {prior:a,current:b,score,observedGrowth,filteredGrowth,loyalty}=run()
  assert.deepEqual([a.observed,b.observed,a.filtered,b.filtered],[100,240,80,120])
  assert.deepEqual([a.rate,b.rate,score,observedGrowth,filteredGrowth],[8,12,50,140,50])
  assert.deepEqual(loyalty,{previous:80,current:120,returning:32,returnRate:40})
  const copy=structuredClone(cases[0])
  const period=copy.periods[1]
  period.replies=Array.from({length:60},(_,i)=>reply(period.posts[i%10],'account'+i,i))
  assert.equal(run({},[copy]).score,-25)
})

test('unchanged reviewed responses per post give a zero index',()=>{
  const copy=structuredClone(cases[0])
  for (const period of copy.periods) {
    period.replies=Array.from({length:80},(_,i)=>reply(period.posts[i%10],'account'+i,period.start+'-'+i))
  }
  const result=run({},[copy])
  assert.equal(result.score,0)
  assert.equal(result.advice.quality,'steady')
})

test('review adjusts both periods, retains source exclusions and changes matching evidence',()=>{
  const keep=run({decisions:{promotion:'keep'}})
  assert.deepEqual([keep.prior.filtered,keep.current.filtered,keep.score],[90,180,100])
  assert.equal(keep.current.removed,60)
  assert.equal(run().score,50)
  assert.deepEqual(run().options.slice(0,2).map(o=>o.own.accounts),[28,19])
  assert.equal(run({decisions:{prompt:'exclude'}}).options[1].own.accounts,9)
})

test('all six traces explain the actual report and reflect an override',()=>{
  const result=run({decisions:{promotion:'keep'},excludeGenerated:false})
  const {debug,current,prior,activity,score,loyalty,advice,options,suggested}=result
  assert.deepEqual(debug.map(d=>d.id),['integrity','traffic','market','potential','matching','faith'])
  for(const entry of debug) {
    assert.ok(Object.keys(entry.inputs).length)
    assert.ok(entry.steps.length && entry.steps.every(s=>typeof s==='string' && s.length))
  }
  const [replies,traffic,context,growth,offers,recommendation]=debug.map(d=>d.outputs)
  assert.equal(debug[0].inputs.current.promotion,'keep')
  assert.equal(replies.previous.filtered,prior.filtered)
  assert.equal(replies.current.filtered,current.filtered)
  assert.deepEqual(traffic.flagged,activity.filter(a=>a.flag).map(a=>a.name))
  assert.equal(context.current.selected,current.market.selected)
  assert.equal(context.marketGrowth,result.marketGrowth)
  assert.equal(growth.score,score)
  assert.equal(growth.returnRate,loyalty.returnRate)
  assert.equal(offers.suggested,options[suggested].title)
  assert.deepEqual(recommendation,advice)
})

test('retention counts reviewed accounts once per period and hides private fields in traces',()=>{
  const copy=structuredClone(cases[0])
  const [a,b]=copy.periods
  const rows=s=>[reply(s.posts[0],'private-user',1,'private words'),reply(s.posts[1],'private-user',2)]
  a.replies=[...rows(a),reply(a.posts[0],'previous',3)]
  b.replies=[...rows(b),reply(b.posts[1],'new',4),{...reply(b.posts[0],'previous',5),bot:true}]
  const {loyalty,current,debug}=run({},[copy])
  assert.equal(current.filtered,3)
  assert.deepEqual(loyalty,{previous:2,current:2,returning:1,returnRate:50})
  assert.doesNotMatch(JSON.stringify(debug),/private-user|private words/)
  a.replies=[]
  assert.equal(run({},[copy]).loyalty.returnRate,null)
})

test('English and Romanian requests are distinguished from criticism, negation and uncertainty',()=>{
  for(const text of ['Please bring the show to Cluj','Când mai veniți la Cluj?','Cand mai veniti la Cluj?'])
    assert.equal(classifyIntent(text).label,'request')
  for(const text of ['The backing track was too loud for me.','Nu vrem un concert la Cluj'])
    assert.equal(classifyIntent(text).label,'other')
  assert.equal(classifyIntent('Azi la metrou').label,'uncertain')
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
  copy.periods[1].traffic.seconds=null
  const missing=run({},[copy])
  assert.equal(missing.activity[0].status,'insufficient data')
  assert.equal(missing.activity[1].ratio,null)
  assert.equal(missing.score,score)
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

test('conflicting or unsupported generation labels stay unknown regardless of repost order',()=>{
  const base={publisher:'outside',origin:'generated',requests:[]}
  const feed=[{...base,id:'a'},{...base,id:'b',disclosure:'Generated audio'},
    {...base,id:'b',origin:'documented'},{...base,id:'c',disclosure:'Generated audio'}]
  const {summary}=market({feed})
  assert.deepEqual([summary.works,summary.generated,summary.unknown,summary.conflicts,summary.selected],[3,1,2,1,2])
  assert.deepEqual(market({feed:feed.toReversed()}).summary,summary)
  assert.equal(market({feed:[]}).summary.coveragePct,null)
})

test('missing history, zero baseline and an empty period do not give a fabricated score',()=>{
  const copy=structuredClone(cases[0])
  copy.periods[1].posts=copy.periods[1].posts.slice(0,4)
  const sparse=run({},[copy])
  assert.equal(sparse.score,null)
  assert.match(sparse.reason,/five posts/)
  copy.periods[1]=cases[0].periods[1]
  copy.periods[0].replies=[]
  assert.match(run({},[copy]).reason,/20 qualifying/)
  copy.periods[0].posts=[]
  assert.equal(run({},[copy]).prior.rate,null)
  assert.equal(run({},[copy]).score,null)
})

test('an out-of-window post cannot dilute the rate',()=>{
  const copy=structuredClone(cases[0])
  copy.periods[1].posts.push({id:'old',at:windows[0]})
  assert.equal(run({},[copy]).score,50)
})

test('one influential post triggers a caution when its removal flips growth',()=>{
  const copy=structuredClone(cases[0])
  const data=copy.periods[1]
  data.replies=Array.from({length:90},(_,i)=>reply(data.posts[i<60?i%10:0],'account'+i,i))
  const result=run({},[copy])
  assert.equal(result.fragile,true)
  assert.equal(result.advice.quality,'sensitive to one post')
})

test('blocked opportunities never win and changing reviewed evidence can change the suggestion',()=>{
  assert.equal(run().suggested,0)
  const copy=structuredClone(cases[0])
  const data=copy.periods[1]
  // Add independent requests, making the result hinge on the repeated fan phrase.
  for(let i=0;i<12;i++)
    data.replies.push(reply(data.posts[i%10],'extra'+i,'extra'+i,'Can you play a show in Bucharest?'))
  assert.equal(run({},[copy]).suggested,1)
  assert.equal(run({decisions:{prompt:'exclude'}},[copy]).suggested,0)
  copy.options[0][5]='Schedule clash'
  assert.equal(run({decisions:{prompt:'exclude'}},[copy]).suggested,1)
  copy.periods[1].replies=[]
  assert.equal(run({},[copy]).suggested,null)
})

async function localApi(t,route='/api/analyze') {
  const server=createApp()
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>server.close())
  const url='http://127.0.0.1:'+server.address().port
  const get=path=>fetch(url+path)
  const post=(body,type='application/json')=>fetch(url+route,{
    method:'POST',headers:{'Content-Type':type},body:typeof body==='string'?body:JSON.stringify(body)
  })
  return {get,post}
}

test('local HTTP server serves only the UI and one catalog entry',async t=>{
  const {get,post}=await localApi(t)
  for(const file of ['/','/type.css','/style.css','/app.js']){
    const response=await get(file)
    assert.equal(response.status,200)
    assert.ok((await response.text()).length>300)
  }
  assert.equal((await get('/cases.mjs')).status,404)
  const list=await (await get('/api/cases')).json()
  assert.deepEqual(list.map(c=>c.id),['demo'])
  assert.ok(list.every(c=>!c.periods))
  const response=await post({consent:true,id:'demo',decisions:{promotion:'keep'}})
  assert.equal(response.status,200)
  assert.equal((await response.json()).score,100)
})

test('HTTP intent endpoint runs the same model on short, explicitly fictional examples',async t=>{
  const {post}=await localApi(t,'/api/intent')
  const text='Când mai cântați la Cluj?'
  const response=await post({text,fictional:true})
  assert.equal(response.status,200)
  const result=await response.json()
  assert.deepEqual(result,classifyIntent(text))
  assert.equal(result.label,'request')
  for(const body of [{text},{text,fictional:false},{text,fictional:true,extra:1},
    {text:' ',fictional:true},{text:'x'.repeat(501),fictional:true}])
    assert.equal((await post(body)).status,400)
})

test('HTTP template roundtrips and edited fictional inputs only affect that request',async t=>{
  const {get,post}=await localApi(t)
  const scenario=await (await get('/api/template')).json()
  assert.equal(scenario.fictional,true)
  const input={id:'demo',consent:true,scenario}
  const initial=await (await post(input)).json()
  assert.equal(initial.score,50)
  assert.equal(initial.debug.length,6)
  const now=scenario.periods[1]
  now.replies=[]
  now.traffic.views=null
  const edited=await (await post(input)).json()
  assert.equal(edited.score,-100)
  assert.equal(edited.current.traffic.views,null)
  assert.equal(edited.suggested,null)
  assert.equal((await (await post({id:'demo',consent:true})).json()).score,50)
})

test('HTTP validation rejects absent consent, unsupported keys and invalid or oversized scenarios',async t=>{
  const {get,post}=await localApi(t)
  const config={id:'demo',consent:true}
  for(const body of ['{','null','{}',{...config,upload:[]},{...config,consent:false},{...config,scenario:null}])
    assert.equal((await post(body)).status,400)
  const template=await (await get('/api/template')).json()
  for(const alter of [
    s=>s.fictional=false,s=>s.periods[1].start++,s=>s.periods[0].traffic.views=-1,
    s=>s.periods[0].replies[0].extra='private value',s=>s.periods[0].feed[0].origin='unsure',
    s=>s.options[0][2]=42
  ]) {
    const scenario=structuredClone(template)
    alter(scenario)
    const response=await post({...config,scenario})
    assert.equal(response.status,400)
    assert.doesNotMatch(await response.text(),/private value/)
  }
  assert.equal((await post(config,'text/plain')).status,415)
  assert.equal((await post(JSON.stringify(config).padEnd(4097))).status,413)
  assert.equal((await post(JSON.stringify({...config,scenario:template}).padEnd(1024*1024+1))).status,413)
})
