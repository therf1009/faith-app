import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { MIGRATIONS } from './migrations.mjs'
import { transact } from './storage.mjs'
import { PARTNERSHIP_SQL, createPartnerships } from './partnerships.mjs'

const topic = (extra = {}) => ({
  name:'Music', potential:70, loyalty:60, returning:12, current:{ posts:5, views:7500 },
  trend:'rising', viewerLoyalty:null, returningViewers:null, ...extra,
})
const failed = (fn, status) => assert.throws(fn, err => err.status === status)
const invite = (n, changes = {}) => ({ action:'invite', member:'member-'+n, topic:'Music', unit:'signups', ...changes })
const review = (decision='renew') => ({ action:'review', before:10, after:14, decision })
const unavailable = { available:false, fictional:false, matches:[], partnerships:[] }

function fixture(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec('PRAGMA foreign_keys=ON; PRAGMA trusted_schema=OFF;')
  // Prove the service can be applied on top of Phase 2's member projections.
  for (const migration of MIGRATIONS.filter(m => m.version <= 8)) db.exec(migration.sql)
  db.exec(PARTNERSHIP_SQL)
  const profiles = new Map()
  function add(id, overrides = {}) {
    const publicId = 'member-'+id
    const name = 'Artist '+id
    db.prepare(`INSERT INTO users (id,email,password_hash,created_at) VALUES (?,?,'fake',1)`).run(id,id+'@example.invalid')
    db.prepare(`INSERT INTO workspaces (user_id,member_id,name,craft,goal,consented_at,consent_version,listed)
      VALUES (?,?,?,'Music','secret',1,1,1)`).run(id,publicId,name)
    db.prepare(`INSERT INTO member_cards (id,user_id,sort_key,search,card) VALUES (?,?,?,'music',?)`)
      .run(publicId,id,name,JSON.stringify({ name, id:publicId, extra:'PRIVATE' }))
    const p = { kind:'creator', interests:['Piano'], topics:[topic()], fictional:false, ...overrides }
    profiles.set(id,p)
    return p
  }
  const service = createPartnerships(db, () => 123456, id => profiles.get(id))
  const change = (user, payload) => transact(db, () => service.change(user,payload))
  const first = user => service.read(user).partnerships[0]
  function act(user, action) {
    const { id, version } = first(user)
    return change(user,{ id, version, ...(typeof action === 'string' ? { action } : action) }).partnerships[0]
  }
  return { db, add, profiles, service, change, first, act }
}

test('Collab requires explicit participation, matching evidence and a listing on both sides', t => {
  const { db, add, profiles, service, change } = fixture(t)
  add(1,{ kind:'artist', interests:['Piano','Violin'], topics:[topic({name:'Músic'}),topic({name:'Opera'})] })
  add(2,{ interests:['piano','SECRET'], topics:[topic({name:'Music'}),topic({name:'Private'})] })
  add(3,{ kind:'brand', topics:[{name:'music'}], interests:[] })
  add(4,{ fictional:true })
  add(5,{ topics:[topic({name:'Musical'})] })
  add(6,{ topics:[topic({potential:null})] })
  add(7,{ topics:[topic({trend:'unknown'})] })
  add(8,{ topics:[topic({current:{views:0,posts:5}})] })
  add(9,{ topics:[topic({returning:null})] })
  add(10)
  db.prepare('DELETE FROM member_cards WHERE user_id = 10').run()
  add(11)
  profiles.delete(11)
  const { matches } = service.read(1)
  assert.deepEqual(matches, [
    {id:'member-2',name:'Artist 2',kind:'creator',topic:'Músic',common:['Piano']},
    {id:'member-3',name:'Artist 3',kind:'brand',topic:'Músic',common:[]},
  ])
  assert.doesNotMatch(JSON.stringify(matches), /PRIVATE|SECRET|Private|Violin|loyalty|potential|views|score|user_id|returning/)
  for (const n of [10,11]) {
    assert.deepEqual(service.read(n),unavailable)
    failed(() => change(n,invite(2)),403)
  }
  for (const n of [1,4,5,6,7,8,9,10,11]) failed(() => change(1,invite(n,{topic:'Músic'})),409)
  failed(() => change(1,invite(2,{topic:'Opera'})),409)
  failed(() => change(1,invite(2,{topic:'Músic',unit:'clicks'})),400)
  failed(() => change(1,invite(2,{topic:'Músic',user_id:2})),400)
  add(12,{kind:'brand',topics:[{name:'Music'}]})
  assert.deepEqual(service.read(3).matches.map(m => m.kind).sort(),['artist','creator'])
  add(13,{fictional:true})
  assert.deepEqual(service.read(4).matches.map(m => m.id),['member-13'])
  assert.equal(service.read(4).fictional,true)
  assert.equal(change(3,invite(1,{topic:'music'})).partnerships[0].partner.kind,'artist')
})

test('Recurring viewers, potential, replies, shared interests, rates and trend affect ordering without exposing a score', t => {
  const { add, service } = fixture(t)
  add(1,{kind:'brand', topics:[{name:'Music'}]})
  add(2)
  const c = add(3)
  const ids = () => service.read(1).matches.map(m => m.id)
  assert.deepEqual(ids(),['member-2','member-3'])
  for (const improved of [
    {viewerLoyalty:10,returningViewers:5}, {potential:80}, {returning:16}, {loyalty:90},
    {current:{views:8000,posts:5}},
  ]) {
    c.topics = [topic(improved)]
    assert.deepEqual(ids(),['member-3','member-2'])
  }
  c.topics = [topic({current:{views:12000,posts:10}})]
  assert.deepEqual(ids(),['member-2','member-3'])
  c.topics = [topic({trend:'falling'})]
  assert.deepEqual(ids(),['member-2','member-3'])
  c.topics = [topic({potential:15,loyalty:2,returning:1,current:{views:100_000_000,posts:5}})]
  assert.deepEqual(ids(),['member-2','member-3'])
  c.topics = [topic()]
  c.interests = ['Piano','guitar']
  add(4,{kind:'brand',topics:[{name:'Music'}],interests:['Guitar']})
  assert.deepEqual(service.read(4).matches.map(m=>m.id),['member-3','member-2'])
})

test('Twelve suggestions at a time. Invitations reveal the next eligible partners and declined pairs stay closed', t => {
  const { add, service, change, act } = fixture(t)
  for (let n=1;n<=26;n++) add(n)
  const seen = new Set()
  for (let i=0;i<25;i++) {
    const { matches } = service.read(1)
    assert.equal(matches.length,Math.min(12,25-i))
    const id = Number(matches[0].id.slice(7))
    seen.add(id)
    change(1,invite(id))
    act(id,'end')
    failed(() => change(1,invite(id)),409)
    failed(() => change(id,invite(1)),409)
  }
  assert.equal(seen.size,25)
  assert.deepEqual(service.read(1).matches,[])
})

test('Mutual introduction, private contact and two independent decisions use current versions only', t => {
  const { add, service, change, first, act } = fixture(t)
  add(1); add(2); add(3)
  const a = change(1,invite(2)).partnerships[0]
  assert.equal(a.incoming,false)
  assert.equal(first(2).incoming,true)
  assert.equal(first(2).unit,'signups')
  assert.equal(first(2).topic,'Music')
  assert.equal(a.state,'pending')
  assert.equal(a.version,1)
  failed(() => change(2,invite(1)),409)
  failed(() => act(1,'accept'),403)
  failed(() => act(2,{action:'message',text:'Hi'}),409)
  failed(() => act(2,review()),409)
  assert.equal(act(2,'accept').state,'active')
  failed(() => act(2,'accept'),409)
  failed(() => change(1,{action:'end',id:a.id,version:1}),409)
  const hello = {action:'message',text:' Hello partner '}
  for (const text of ['', ' ', 'x'.repeat(281), '<iframe>', 1]) failed(() => act(1,{...hello,text}),400)
  for (const other of [hello,review(),{action:'accept'},{action:'end'}]) {
    failed(() => change(3,{...other,id:a.id,version:2}),404)
  }
  const sent = act(1,hello)
  assert.equal(sent.version,3)
  assert.deepEqual(sent.messages,[{mine:true,text:'Hello partner',at:123456}])
  assert.equal(first(2).messages[0].mine,false)
  failed(() => change(1,{...hello,id:a.id,version:2}),409)
  const reply = act(2,{action:'message',text:'Hi!'})
  assert.deepEqual(reply.messages.map(x=>x.mine),[false,true])
  assert.deepEqual(first(1).messages.map(x=>x.mine),[true,false])
  for (const invalid of [{before:-1},{before:null},{after:1.2},{after:1e9+1},{decision:'no'},{unit:'sales'}]) {
    failed(() => act(1,{...review(),...invalid}),400)
  }
  const reviewA = act(1,review())
  assert.equal(reviewA.state,'review')
  assert.equal(reviewA.theirs,null)
  assert.deepEqual(reviewA.mine,{before:10,after:14,change:4,decision:'renew'})
  assert.deepEqual(first(2).theirs,reviewA.mine)
  failed(() => act(1,review('finish')),409)
  failed(() => change(2,{...review(),id:a.id,version:reply.version}),409)
  const reviewB = act(2,{...review(),before:0,after:0})
  assert.equal(reviewB.state,'renewed')
  assert.equal(reviewB.mine.change,0)
  assert.deepEqual(first(1).theirs,reviewB.mine)
  failed(() => act(1,review()),409)
  assert.deepEqual(service.read(3).partnerships,[])
  assert.doesNotMatch(JSON.stringify(service.read(3)),/Hello partner|renew|signups/)
  act(1,'end')
  failed(() => act(2,hello),409)
  assert.equal(first(2).state,'ended')
})

test('One negative decision prevents renewal regardless of the order or the raw change', t => {
  const { add, change, act, first } = fixture(t)
  add(1); add(2); add(3)
  for (const n of [2,3]) {
    change(1,invite(n))
    act(n,'accept')
    act(n,{...review(n===2?'finish':'renew'),before:20,after:5})
    assert.equal(first(1).theirs.change,-15)
    assert.equal(act(1,review(n===2?'renew':'finish')).state,'ended')
    failed(() => act(n,review()),409)
  }
})

test('Both partners see the same count comparison regardless of their independent renewal decisions', t => {
  const { add, change, act, first, service } = fixture(t)
  add(1); add(2)
  const scenarios = [
    ['signups',11,15,'sign-ups rose for both partners'],
    ['attendees',10,12,'attendance rose for one partner and stayed flat for the other'],
    ['sales',12,2,'sales rose for one partner and fell for the other'],
    ['responses',10,10,'responses stayed flat for both partners'],
    ['sales',9,10,'sales stayed flat for one partner and fell for the other'],
    ['signups',8,6,'sign-ups fell for both partners'],
  ]
  for (const [i,[unit,a,b,description]] of scenarios.entries()) {
    const n = i+3
    add(n)
    change(1,invite(n,{unit}))
    assert.equal(first(n).outlook,null)
    act(n,'accept')
    assert.equal(act(1,{...review(),after:a}).outlook,null)
    assert.equal(first(n).outlook,null)
    const second = act(n,{...review(i===0?'finish':'renew'),after:b})
    assert.equal(second.state,i===0?'ended':'renewed')
    assert.equal(second.outlook,'Reported '+description+'. Counts alone cannot establish cause or value after costs.')
    assert.equal(first(1).outlook,second.outlook)
    assert.doesNotMatch(JSON.stringify(service.read(2)),/outlook|Reported|after|before/)
  }
})

test('Closing early never invents an outcome for the missing partner', t => {
  const { add, change, act, first } = fixture(t)
  add(1); add(2); add(3)
  for (const n of [2,3]) {
    change(1,invite(n))
    act(n,'accept')
    if (n===3) act(n,review())
    const closed = act(1,'end')
    assert.equal(closed.state,'ended')
    assert.equal(closed.outlook,null)
    assert.equal(first(n).outlook,null)
  }
})

test('A topic change invalidates acceptance, but does not stop cancellation', t => {
  const { add, change, act } = fixture(t)
  add(1)
  const other = add(2)
  change(1,invite(2))
  other.topics = [topic({name:'Gaming'})]
  failed(() => act(2,'accept'),409)
  assert.equal(act(1,'end').state,'ended')
})

test('Rollback, opt-out, unlisting and workspace deletion leave no orphaned messages or reviews', t => {
  const { db, add, change, act, first, service, profiles } = fixture(t)
  add(1)
  for (const n of [2,3,4]) {
    const peer = add(n)
    const { id } = change(1,invite(n)).partnerships[0]
    act(n,'accept')
    assert.throws(() => transact(db, () => {
      service.change(1,{action:'message',text:'abort',id,version:2})
      throw new Error('test rollback')
    }), /test rollback/)
    assert.equal(first(n).version,2)
    assert.equal(first(n).messages.length,0)
    act(n,{action:'message',text:'private'})
    act(n,review())
    peer.fictional = true
    assert.deepEqual(service.read(1).partnerships,[])
    failed(() => change(1,{action:'end',id,version:4}),404)
    peer.fictional = false
    if (n===2) {
      profiles.delete(n)
      assert.deepEqual(service.read(1).partnerships,[])
      assert.deepEqual(service.read(n),unavailable)
      transact(db,()=>service.clear(n))
    }
    if (n===3) db.prepare('DELETE FROM member_cards WHERE user_id=?').run(n)
    if (n===4) db.prepare('DELETE FROM workspaces WHERE user_id=?').run(n)
    assert.equal(first(1),undefined)
    for (const name of ['partnerships','partnership_messages']) {
      assert.equal(db.prepare('SELECT count(*) n FROM '+name).get().n,0)
    }
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[])
  }
})

test('A full thread cannot lose messages or prevent review', t => {
  const { add, change, act, first } = fixture(t)
  add(1); add(2)
  change(1,invite(2))
  act(2,'accept')
  for (let i=0;i<50;i++) act(1+i%2,{action:'message',text:'Line '+i})
  failed(() => act(1,{action:'message',text:'one more'}),409)
  assert.equal(first(2).messages.length,50)
  assert.equal(first(2).messages[0].text,'Line 0')
  assert.equal(act(2,review()).state,'review')
})
