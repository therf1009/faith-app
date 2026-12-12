import test from 'node:test'
import assert from 'node:assert/strict'
import { credentials, local, series, setup } from './fixtures.mjs'

async function author(app, name) {
  const person=app.visitor()
  await person.register(name,'creator')
  await person.home({...setup,name,revision:0})
  const {primary}= (await person.home({...series,revision:1})).data
  await person.home({...series,handle:'@second',genres:['Zines'],revision:2})
  return {person,primary}
}

test('only an owned account can be corrected and a rename requires explicit confirmation', async t=>{
  const app=await local(t)
  const {person,primary}=await author(app,'artist')
  const stranger=await author(app,'visitor')
  const edit={action:'edit',id:primary,revision:3,handle:'@renamed',genres:['Books']}
  const before=(await person.home()).data
  for (const [extra,code] of [
    [{},400], [{sameAccount:false},400], [{sameAccount:'true'},400],
    [{sameAccount:true,platform:'Threads'},400], [{sameAccount:true,format:'Reels'},400],
    [{sameAccount:true,distribution:'paid'},400], [{source:'empty'},400], [{result:{}},400],
    [{sameAccount:true,handle:'@seCond'},409], [{sameAccount:true,handle:'SECOND'},409],
    [{sameAccount:true,handle:'@@incorrect'},400], [{sameAccount:true,handle:'another person'},400],
    [{sameAccount:true,genres:['Print','PRINT']},400], [{sameAccount:true,genres:[]},400],
    [{sameAccount:true,genres:Array(9).fill('Ink')},400], [{sameAccount:true,genres:['a'.repeat(33)]},400],
    [{sameAccount:true,revision:1},409], [{sameAccount:true,id:stranger.primary},404],
    [{sameAccount:true,id:'not-an-account'},404],
  ]) {
    const r=await person.home({...edit,...extra})
    assert.equal(r.status,code,JSON.stringify(extra))
  }
  assert.equal((await stranger.person.home({...edit,sameAccount:true})).status,404)
  assert.deepEqual((await person.home()).data,before)
  const unchanged=await person.home({...edit,handle:' MiraPRINTS '})
  assert.equal(unchanged.status,200)
  assert.equal(unchanged.data.accounts[0].handle,'MiraPRINTS')
  assert.equal(unchanged.data.primary,primary)
  assert.deepEqual(unchanged.data.accounts[0].genres,['Books'])
  const rename=await person.home({...edit,revision:4,sameAccount:true})
  assert.equal(rename.status,200)
  assert.equal(rename.data.accounts[0].handle,'@renamed')
  assert.equal(rename.data.primary,primary)
  assert.equal((await person.home({...edit,revision:4,sameAccount:true})).status,409)
})

test('renaming a secondary series preserves evidence, date, rules, primary and follows, and refreshes listed topics', async t=>{
  const app=await local(t)
  const {person,primary}=await author(app,'artist')
  const reader=app.visitor()
  await reader.register('observer')
  const id=(await person.home()).data.accounts[1].id
  await person.home({action:'sample',sample:'sorina',id,revision:3})
  await person.home({action:'rules',id,decisions:{prompt:'exclude',promotion:'exclude'},excludeGenerated:false,revision:4})
  await person.home({action:'design',choice:2,revision:5})
  const before=(await person.home({action:'visibility',listed:true,revision:6})).data
  const discover=async query=>(await reader.send('/api/members?'+query)).data.items
  const [previous]=await discover('genre=Zines')
  await reader.send('/api/members/follow',{id:previous.id,following:true})
  const edit={action:'edit',revision:7,id,sameAccount:true,handle:'@mirapress',genres:['Paper craft','Books']}
  const updated=await person.home(edit)
  assert.equal(updated.status,200)
  const after=updated.data
  assert.equal(after.revision,8)
  assert.equal(after.islandChoice,2)
  assert.equal(after.primary,primary)
  assert.deepEqual(after.accounts[0],before.accounts[0])
  assert.deepEqual(after.accounts[1],{...before.accounts[1],handle:edit.handle,genres:edit.genres})
  assert.equal(after.accounts[1].result.rules.prompt,'exclude')
  assert.equal(after.accounts[1].result.excludeGenerated,false)
  assert.deepEqual(await discover('genre=Zines'),[])
  assert.deepEqual(await discover('q=mirapress'),[])
  const [listed]=await discover('following=1&genre=Paper%20craft&platform=YouTube')
  assert.equal(listed.id,previous.id)
  assert.deepEqual(listed.island,after.island)
  assert.doesNotMatch(JSON.stringify(listed),/mirapress|second|miraprints|sorina|score|prompt/i)
  await app.stop()
  const next=await local(t,{dataDir:app.dataDir})
  const account=next.visitor()
  await account.send('/api/auth/login',credentials('artist'))
  assert.deepEqual((await account.home()).data,after)
  assert.equal((await account.home({...series,handle:'@second',revision:8})).status,200)
})
