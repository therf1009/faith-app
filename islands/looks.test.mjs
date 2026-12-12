import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { designWith, identity, palette, landforms } from './design.mjs'
import { credentials, local, series, setup } from './fixtures.mjs'

test('three distinct seeded looks preserve the first design and keep the subject fixed', () => {
  for (let i=0;i<60;i++) {
    const home = { ...setup, member_id:'demo-'+i }
    const before = createHash('sha256').update(JSON.stringify([home.member_id,home.craft,series.genres])).digest()
    const { island, islandOptions } = identity(home, [series])
    assert.equal(island.seed,before.readUInt32LE(0))
    assert.equal(island.palette,palette[before[4]%palette.length])
    assert.equal(island.landform,landforms[before[5]%landforms.length])
    assert.equal(islandOptions.length,3)
    for (const key of ['palette','landform']) assert.equal(new Set(islandOptions.map(v=>v[key])).size,3)
    assert.equal(new Set(islandOptions.map(v=>v.accents[1])).size,3)
    assert.ok(islandOptions.every(v=>v.motif===island.motif && v.method==='local'))
    assert.deepEqual(identity({...home,island_choice:2},[series]).island,islandOptions[2])
  }
})

test('the structured model handoff encloses only decoration and falls back on all unsupported replies', async ()=>{
  const profile = { ...setup, member_id:'PRIVATE',name:'PRIVATE',craft:'illustration PRIVATE' }
  const { island } = identity(profile,[series])
  const proposed = { motif:island.motif, landform:'ridge', palette:'lagoon', accents:['prints','leaves'] }
  const result = await designWith(island,async req=>{
    assert.equal(req.model,'gemini-3.1-flash-lite')
    assert.doesNotMatch(JSON.stringify(req),/PRIVATE|miraprints|youtube|workshop/i)
    assert.deepEqual(req.response_format.schema.properties.motif.enum,[island.motif])
    return {output_text:JSON.stringify(proposed)}
  })
  assert.deepEqual(result,{...island,...proposed,method:'model'})
  for(const provider of [undefined,()=>undefined,()=>{throw new Error('offline')},()=>({output_text:'bad JSON'}),
    ...[{score:33},{landform:'<form>'},{motif:'stage'},{accents:['leaves','leaves']}]
      .map(extra=>()=>({output_text:JSON.stringify({...proposed,...extra})}))]){
    assert.equal(await designWith(island,provider),island)
  }
})

test('selecting a look changes only the listed design and persists without disclosing preferences',async t=>{
  const app=await local(t)
  const a=app.visitor(), b=app.visitor()
  await a.register('artist')
  await b.register('explorer')
  const prefer=(choice,revision=4,more={})=>a.home({action:'design',choice,revision,...more})
  const first=(await a.home()).data
  assert.deepEqual([first.island,first.islandChoice,first.islandOptions],[null,null,[]])
  assert.equal((await prefer(1,0)).status,403)
  await a.home({...setup,revision:0})
  const seriesId=(await a.home({...series,revision:1})).data.primary
  await a.home({action:'sample',sample:'sorina',id:seriesId,revision:2})
  const home=(await a.home({action:'visibility',listed:true,revision:3})).data
  const listed=async()=> (await b.send('/api/members')).data.items[0]
  assert.deepEqual((await listed()).island,home.island)
  for(const bad of [3,-1,null,'0',true,1.5,{}]) assert.equal((await prefer(bad)).status,400)
  assert.equal((await prefer(1,4,{palette:'honey'})).status,400)
  const changed=(await prefer(2)).data
  assert.deepEqual(changed.island,home.islandOptions[2])
  assert.deepEqual(changed.accounts,home.accounts)
  assert.equal(changed.career,home.career)
  const card=await listed()
  assert.deepEqual(card.island,changed.island)
  assert.doesNotMatch(JSON.stringify(card),/islandChoice|islandOptions|@miraprints|score|goal/)
  assert.equal((await prefer(1)).status,409)
  assert.equal((await b.home({action:'design',choice:1,revision:0})).status,403)
  await app.stop()
  const restarted=await local(t,{dataDir:app.dataDir})
  const owner=restarted.visitor()
  await owner.send('/api/auth/login',credentials('artist'))
  assert.deepEqual((await owner.home()).data,changed)
  const original=await owner.home({action:'design',choice:0,revision:5})
  assert.deepEqual(original.data.island,home.island)
  const gone=await owner.home({action:'revoke',revision:6,confirm:true})
  assert.deepEqual([gone.data.island,gone.data.islandChoice,gone.data.islandOptions],[null,null,[]])
})
