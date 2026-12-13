import assert from 'node:assert/strict'
import { test } from 'node:test'
import { walkthrough, pairedWalkthrough } from './walkthrough.mjs'
import { credentials, local } from './fixtures.mjs'

test('the temporary walkthrough keeps its roster and session separate from ordinary accounts', async t=>{
  const regular=await local(t)
  const member=regular.visitor()
  await member.register('visitor')
  const server=walkthrough()
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>new Promise(resolve=>{ server.close(resolve); server.closeAllConnections() }))
  const origin='http://127.0.0.1:'+server.address().port
  let cookie=''
  const post=async(path,data)=>fetch(origin+path,{
    method:'POST',headers:{origin,cookie,'content-type':'application/json','x-faith-request':'1'},body:JSON.stringify(data),
  })
  const read=async path=>fetch(origin+path,{headers:{cookie}})
  const get=async path=>(await read(path)).json()
  assert.equal((await get('/api/auth/me')).temporary,true)
  const disabled=await post('/api/auth/login',{...credentials('visitor'),email:'island1@example.invalid'})
  assert.equal(disabled.status,401)
  const created=await post('/api/auth/register',credentials('visitor'))
  assert.equal(created.status,201)
  cookie=created.headers.get('set-cookie').split(';')[0]
  assert.match(cookie,/^faith-demo=/)
  assert.equal((await get('/api/auth/me')).temporary,true)
  assert.equal((await get('/api/cases')).length,20)
  assert.equal((await read('/api/channel/notocto')).status,404)
  assert.ok((await get('/api/workspace')).providers.every(p=>!p.configured && !p.live))
  const gallery=await get('/api/members')
  assert.equal(gallery.total,38)
  assert.ok(gallery.items.every(p=>p.name.endsWith(' · Demo')))
  // The demo uses the ordinary alphabetical member list. Its invented
  // names let visitors see every subject without relying on a lucky seed.
  const subjects = page => page.items.map(p=>p.island.motif)
  assert.equal(new Set(subjects(gallery).slice(0,6)).size,6)
  for (const page of [gallery,await get('/api/members?page=2'),await get('/api/members?page=3')]) {
    const kinds=subjects(page)
    assert.equal(kinds.length,12)
    assert.equal(new Set(kinds).size,6)
    for (const kind of new Set(kinds)) assert.equal(kinds.filter(k=>k===kind).length,2)
    for (let i=0;i<12;i+=4) assert.equal(new Set(kinds.slice(i,i+4)).size,4)
  }
  assert.equal((await get('/api/members?page=4')).items.length,2)
  assert.equal((await member.send('/api/members')).data.total,0)
  assert.equal((await get('/api/forum')).total,0)
})

test('optional pair uses fresh credentials for two real sessions and never invents contact or renewal',async t=>{
  const {server,pair}=await pairedWalkthrough()
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>new Promise(resolve=>{ server.close(resolve); server.closeAllConnections() }))
  const origin='http://127.0.0.1:'+server.address().port
  const visitor=()=>{
    let cookie=''
    return async (path,data,status=200)=>{
      const r=await fetch(origin+'/api/'+path,{method:data?'POST':'GET',headers:{
        origin,cookie,'content-type':'application/json','x-faith-request':'1',
      },body:data?JSON.stringify(data):undefined})
      if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
      assert.equal(r.status,status,path)
      return r.json()
    }
  }
  const [a,b]=[visitor(),visitor()]
  assert.notEqual(pair[0].password,pair[1].password)
  await a('auth/login',{email:pair[0].email,password:pair[1].password},401)
  for(const [i,p] of [a,b].entries()) {
    await p('studio',undefined,401)
    await p('auth/login',{email:pair[i].email,password:pair[i].password})
    const s=await p('studio')
    assert.ok(s.fictional && s.collab)
    assert.equal(s.kind,pair[i].kind)
    assert.equal(s.report.topics[0].scout,i===0?64.4:null)
    assert.equal((await p('members')).total,38)
    const c=await p('collab')
    assert.equal(c.matches.length,1)
    assert.equal(c.partnerships.length,0)
    assert.ok(!JSON.stringify(c).includes(pair[1-i].password))
  }
  const [m]=(await a('collab')).matches
  const {id}=(await a('collab',{action:'invite',member:m.id,topic:m.topic,unit:'attendees'})).partnerships[0]
  assert.equal((await b('collab')).partnerships[0].state,'pending')
  await b('collab',{action:'accept',id,version:1})
  await a('collab',{action:'message',id,text:'A joint print show?',version:2})
  assert.equal((await b('collab')).partnerships[0].messages[0].text,'A joint print show?')
  const review={action:'review',id,version:3,before:15,after:26,decision:'renew'}
  await b('collab',review)
  const done=(await a('collab',{...review,version:4,after:12,decision:'finish'})).partnerships[0]
  assert.equal(done.state,'ended')
  assert.match(done.outlook,/rose for one partner and fell for the other/)
  assert.equal((await b('collab')).partnerships[0].outlook,done.outlook)
})
