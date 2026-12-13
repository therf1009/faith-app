import assert from 'node:assert/strict'
import { join } from 'node:path'
import test from 'node:test'
import { identity, privateCareer, motifs } from './design.mjs'
import { credentials, local, series, setup } from './fixtures.mjs'
import { openFile } from './storage.mjs'
import { summary } from './analysis.mjs'

const profile = { ...setup, member_id:'fixed-id' }
const date = Date.parse('2026-12-13T00:00:00Z')
const evidence = (earlier,later) => ({
  start:'2026-10-10', complete:true,
  prior:earlier.map(n=>[n,n]), current:later.map(n=>[n,n]),
})
const baseline = Array(5).fill(4)

test('English and Romanian occupation names survive spelling, case, punctuation and different seeds', () => {
  const examples = {
    studio:['Illustrator','Photographer','Designer','ILUSTRATOARE','fotografă','Pictoriță','Graphic designer','scriitor'],
    stage:['Muzician','Cântăreață','DANCER','guitarist','SINGER-songwriter','Pianist','dansatoare','actor'],
    garden:['ceramicist','florist','grădinar','gardener','Potter','floristă','ceramică'],
    arcade:['Software developer','GAMER','Programator','Robotics','Programare','gamedev'],
    trail:['CYCLIST','Runner','Antrenoare','Călător','Bicicletă','Camping','Skateboarder'],
    kitchen:['Bucătar','Cofetar','Chef','Baker','Bucătăreasă','Foodie','Barista','Prăjituri'],
  }
  for (const [motif, roles] of Object.entries(examples)) for (const craft of roles) {
    for (let i=0;i<8;i++) {
      const {islandOptions} = identity({...profile,craft,member_id:String(i)},[])
      assert.ok(islandOptions.every(island=>island.motif===motif),craft)
    }
  }
  const unknown = {...profile,craft:'Unspecified'}
  const one = identity(unknown,[])
  assert.ok(motifs.includes(one.island.motif))
  assert.deepEqual(one.island,identity({...unknown,name:'Music',goal:'Travel more'},[]).island)
  const mixed = [{...series,genres:['Music','Gardening','Photography']}]
  assert.deepEqual(identity(unknown,mixed),identity(unknown,mixed))
})

test('public text is bounded and distinguishes declared topics from owner evidence', () => {
  const accounts = Array.from({length:16},(_,i)=>({...series,platform:'Network '+i,genres:['Printmaker','Art '+i]}))
  const {career,genres,platforms} = identity(profile,accounts)
  assert.equal(platforms.length,16)
  assert.equal(genres.length,17)
  assert.equal(career,'Mira · Printmaker. Posts about Art 0, Art 1, and 14 more topics on Network 0, Network 1, and 14 more platforms.')
  assert.doesNotMatch(career,/miraprints|workshop|Shorts/)
  assert.equal(identity({...profile,craft:'Illustrator.'},[]).career, 'Mira · Illustrator.')
  const compare = (values, source='summary', fictional=false) => {
    const channel = {...series,source,fictional,result:summary(evidence(baseline,values),date)}
    return privateCareer(career, channel, [channel, series])
  }
  for (const source of ['empty','fictional','sample']) assert.equal(compare(baseline,source),career)
  assert.equal(compare(baseline,'local',true),career)
  assert.match(compare(baseline,'local'),/YouTube Shorts \(organic\).*held steady at 4\./)
  assert.match(compare(Array(5).fill(0)),/fell 100%, from 4 to 0/)
  assert.match(compare(Array(6).fill(6)),/5 posts in the first period and 6 posts in the second.*rose 50%, from 4 to 6/)
  assert.match(compare([]),/At least five posts/)
  const fragile = compare([0,0,0,0,25])
  assert.match(fragile,/One post can change/)
  assert.doesNotMatch(fragile,/rose|fell|held steady/)
})

test('a v7 listing is refreshed in place, preserving the chosen look, both careers, followers and shared posts', async t => {
  const first = await local(t,{now:()=>date})
  const a = first.visitor(), b = first.visitor()
  await a.register('author')
  await b.register('reader')
  await a.home({...setup,craft:'Photographer',revision:0})
  const {primary} = (await a.home({...series,genres:['Photography'],revision:1})).data
  await a.home({action:'summary',revision:2,id:primary,...evidence(baseline,Array(5).fill(6))})
  await a.home({action:'design',revision:3,choice:2})
  const saved = (await a.home({action:'visibility',revision:4,listed:true})).data
  assert.match(saved.career,/rose 50%/)
  const [before] = (await b.send('/api/members')).data.items
  assert.doesNotMatch(before.career,/rose|organic|miraprints|workshop/)
  await b.send('/api/members/follow',{id:before.id,following:true})
  const {id} = (await a.send('/api/forum',{action:'post',text:'My photo study',shared:true})).data
  await first.stop()
  const db = openFile(join(first.dataDir,'faith.sqlite'))
  try {
    // Reconstruct the prior schema only in this test's disposable store.
    db.exec('ALTER TABLE member_cards DROP COLUMN card_version')
    db.exec('DELETE FROM schema_migrations WHERE version=8')
    db.prepare('UPDATE member_cards SET card=?').run(JSON.stringify({...before,career:'old display'}))
  } finally { db.close() }
  for(let i=0;i<2;i++) {
    const again = await local(t,{dataDir:first.dataDir,now:()=>date})
    const author = again.visitor(), reader = again.visitor()
    await author.send('/api/auth/login',credentials('author'))
    await reader.send('/api/auth/login',credentials('reader'))
    assert.deepEqual((await author.home()).data,saved)
    const [card] = (await reader.send('/api/members?following=1')).data.items
    assert.deepEqual(card,{...before,following:true})
    assert.equal((await reader.send('/api/forum?following=1')).data.items[0].id,id)
    await again.stop()
  }
})

test('only the owner can see which primary handle supplies a comparison across otherwise identical series', async t => {
  const app = await local(t,{now:()=>date})
  const owner = app.visitor(), reader = app.visitor()
  await owner.register('printer','creator')
  await reader.register('viewer','explorer')
  let revision = 0
  const save = async body => {
    const reply = await owner.home({...body,revision})
    assert.equal(reply.status,200)
    assert.equal(reply.data.revision,++revision)
    return reply.data
  }
  await save(setup)
  const {primary:first} = await save(series)
  const second = (await save({...series,handle:'@secondpress'})).accounts[1].id
  await save({action:'summary',id:first,...evidence(baseline,Array(5).fill(6))})
  await save({action:'summary',id:second,...evidence(baseline,Array(5).fill(2))})
  const home = await save({action:'visibility',listed:true})
  const listing = async () => (await reader.send('/api/members')).data.items[0]
  const card = await listing()
  assert.match(home.career,/Your primary series, @miraprints on YouTube Shorts \(organic\).*rose 50%/)
  assert.doesNotMatch(home.career,/secondpress|fell/)
  assert.doesNotMatch(JSON.stringify(card),/miraprints|secondpress|primary|organic|rose|fell|50%/)
  const swapped = await save({action:'primary',id:second})
  assert.match(swapped.career,/@secondpress on YouTube Shorts \(organic\).*fell 50%/)
  assert.doesNotMatch(swapped.career,/miraprints|rose/)
  assert.deepEqual(await listing(),card)
  const renamed = await save({action:'edit',id:second,sameAccount:true,handle:'@renamed',genres:series.genres})
  assert.match(renamed.career,/@renamed on YouTube Shorts \(organic\).*fell 50%/)
  assert.doesNotMatch(renamed.career,/secondpress/)
  assert.deepEqual(await listing(),card)
  const example = await save({action:'sample',id:second,sample:'sorina'})
  assert.equal(example.career,card.career)
  const single = await save({action:'remove',id:second})
  assert.equal(single.primary,first)
  assert.match(single.career,/Your Shorts \(organic\) comparison.*rose 50%/)
  assert.doesNotMatch(single.career,/renamed|primary|miraprints/)
  assert.deepEqual(await listing(),card)
})
