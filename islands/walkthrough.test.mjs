import assert from 'node:assert/strict'
import { test } from 'node:test'
import { walkthrough } from './walkthrough.mjs'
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
