import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { setImmediate } from 'node:timers/promises'
import { openStorage,openFile } from './storage.mjs'
import { makeBackup } from './backup.mjs'
import { local, series, setup, credentials, temporary } from './fixtures.mjs'
import { reduceTopics } from './public/topic-activity.js'
import { MIGRATIONS } from './migrations.mjs'

const file = path => readFileSync(new URL(path,import.meta.url),'utf8').replaceAll('\r','')
const input = JSON.parse(file('./public/topic-example.json'))
const examples = Array.from(file('../docs/coordination/PHASE-3.md').matchAll(/^```json\n([\s\S]*?)\n```$/gm),m=>JSON.parse(m[1]))
const settings = (kind, collab=false) => ({action:'settings',kind,collab,interests:['Printmaking']})
async function expect(person,path,body,status=200) {
  const r = await person.send('/api/'+path,body)
  assert.equal(r.status,status,path+' '+body?.action+' '+r.data.error)
  return r.data
}
const studio = (p,body,status) => expect(p,'studio',body,status)
const link = (p,body,status) => expect(p,'collab',body,status)
async function creator(app,name) {
  const p = app.visitor()
  await p.register(name,'creator')
  await expect(p,'workspace',{...setup,name,revision:0})
  await expect(p,'workspace',{...series,revision:1})
  return p
}
async function enroll(app,name,kind='artist') {
  const p = await creator(app,name)
  await studio(p,{action:'example',revision:2})
  await expect(p,'workspace',{action:'visibility',listed:true,revision:3})
  await studio(p,{...settings(kind,true),revision:4})
  return p
}

test('tools enforce session, consent, primary ownership, permission, strict schema and optimistic revisions',async t=>{
  const app = await local(t), p=app.visitor()
  for (const path of ['studio','collab','studio/example']) await expect(p,path,undefined,401)
  await p.register('owner')
  for (const path of ['studio','collab','studio/example']) await expect(p,path,undefined,403)
  await expect(p,'workspace',{...setup,revision:0})
  await studio(p,{revision:1,action:'example'},400)
  await expect(p,'workspace',{...series,revision:1})
  const base = {action:'import',revision:2,evidence:reduceTopics(input),complete:true}
  await studio(p,{...base,complete:false},400)
  await studio(p,{...base,evidence:input},400)
  await studio(p,{...base,owner:3},400)
  await studio(p,{...base,revision:1},409)
  await studio(p,{...base,evidence:{...base.evidence,fictional:false,topics:[{...base.evidence.topics[0],text:'raw'}]}},400)
  await studio(p,{action:'example',revision:2,extra:'a'.repeat(33000)},413)
  assert.equal((await p.send('/api/studio',base,{origin:'https://example.invalid'})).status,403)
  await studio(p,{...settings('artist',true),revision:2},403)
  await studio(p,{...settings('artist'),interests:['Clay','clay'],revision:2},400)
  const r = await studio(p,base)
  assert.equal(r.kind,'creator')
  assert.equal(r.report.leader,'Art')
  assert.equal(r.report.topics[0].loyalty,75)
  assert.equal(r.report.topics[0].potential,71.3)
  assert.equal(r.report.topics[0].scout,null)
  assert.equal(r.report.topics[0].diagnosis.net,null)
  assert.equal(r.report.topics[1].loyalty,30)
  const valid=await studio(p,{revision:3,...settings('artist')})
  assert.ok(valid.report.topics[0].scout > valid.report.topics[1].scout)
  const db=openFile(join(app.dataDir,'faith.sqlite'))
  try {
    assert.doesNotMatch(db.prepare('SELECT evidence FROM studio_topics').get().evidence,/listener-|response-|replies|supportive|text|clip-/)
  } finally {db.close()}
  assert.deepEqual((await studio(await creator(app,'other'))).report,{topics:[],leader:null})
  assert.equal((await link(p)).available,false)
})

test('published example reconciles, Phase 2 measurements remain independent and follow account switches',async t=>{
  const app=await local(t), p=await creator(app,'creative')
  const template=await expect(p,'studio/example')
  const supplied=examples[1].find(x=>x.action==='import').evidence
  assert.deepEqual(template.topics[0].current,examples.find(x=>x.split))
  await studio(p,examples[1][0])
  const base=await studio(p,examples[1][1])
  const actual=base.report.topics[0], expected=examples[0].report.topics[0]
  assert.deepEqual(actual,expected)
  assert.deepEqual(actual.comparison,{segments:2,coveredViews:1340,sensitive:true})
  const q=await creator(app,'supplied')
  const other=await studio(q,{action:'import',revision:2,complete:true,evidence:supplied})
  assert.deepEqual(other.report.topics[0].diagnosis,actual.diagnosis)
  assert.equal(other.report.topics[0].comparison,undefined)
  assert.equal(base.report.topics[1].trend,'falling')
  assert.equal(base.report.topics[1].diagnosis.adjusted,null)
  const id=base.primary
  const w=await expect(p,'workspace',{action:'sample',revision:4,id,sample:'sorina'})
  assert.equal((await studio(p)).source,'example')
  await expect(p,'workspace',{...series,revision:5,handle:'@other'})
  const second=(await p.home()).data.accounts[1].id
  await expect(p,'workspace',{action:'primary',revision:6,id:second})
  assert.equal((await studio(p)).source,'empty')
  await expect(p,'workspace',{action:'primary',revision:7,id})
  assert.equal((await studio(p)).source,'example')
  const original=await studio(p,{action:'clear',revision:8})
  assert.equal(original.source,'series')
  assert.ok(original.fictional)
  assert.equal(original.report.topics[0].scout,null)
  assert.equal(original.report.topics[0].index,w.accounts[0].result.score)
  assert.equal(original.report.topics[0].loyalty,w.accounts[0].result.loyalty.returnRate)
  assert.equal(original.report.topics[0].diagnosis.net,null)
  assert.equal(original.report.topics[0].viewGrowth,null)
  assert.equal(original.report.leader,null)
})

test('requested island completes without a status poll, survives a restart and only shares decoration',async t=>{
  const first=await local(t), p=await enroll(first,'maker')
  const queued=await studio(p,{action:'prepare',revision:5})
  assert.equal(queued.job.state,'queued')
  await setImmediate()
  await setImmediate()
  const w=await expect(p,'workspace')
  assert.equal(w.islandUnread,true)
  const db=openFile(join(first.dataDir,'faith.sqlite'))
  try {assert.equal(db.prepare('SELECT state FROM island_preparations').get().state,'ready')} finally {db.close()}
  await first.stop()
  const second=await local(t,{dataDir:first.dataDir}), q=second.visitor()
  await expect(q,'auth/login',credentials('maker'))
  const {job}=await studio(q)
  assert.equal(job.unread,true)
  assert.equal(job.path.at(-1),'Art')
  assert.equal(job.island.motif,'studio')
  assert.deepEqual(w.island,job.island)
  const directory=await expect(q,'members')
  assert.deepEqual(directory.items[0].island,w.island)
  assert.doesNotMatch(JSON.stringify(directory),/scout|potential|diagnosis|returning|interests|requestedAt|unread|goal|Music|fictional/)
  assert.equal((await studio(q,{action:'dismiss',revision:6})).job.unread,false)
  assert.equal((await q.home()).data.islandUnread,false)
  await expect(q,'workspace',{action:'design',revision:7,choice:2})
  assert.equal((await studio(q)).job,null)
  assert.notDeepEqual((await expect(q,'members')).items[0].island,job.island)
})

test('a stopped server can resume committed work hours later on a migrated database',async t=>{
  const dir=temporary(), db=openFile(join(dir,'faith.sqlite'))
  try {
    db.exec('CREATE TABLE schema_migrations(version INTEGER PRIMARY KEY,name TEXT NOT NULL,applied_at INTEGER NOT NULL) STRICT')
    for(const m of MIGRATIONS.slice(0,8)) {
      db.exec(m.sql)
      db.prepare('INSERT INTO schema_migrations VALUES(?,?,0)').run(m.version,m.name)
    }
    db.exec("INSERT INTO users (id,email,password_hash,created_at,role) VALUES(10,'fixture@example.invalid','!fixture',0,'creator')")
  } finally {db.close()}
  const now=Date.now(), store=openStorage({dir,now:()=>now})
  try {
    store.workspace.update(10,{...setup,revision:0})
    store.workspace.studio.change(10,{action:'prepare',revision:1})
  } finally {store.close()}
  await local(t,{dataDir:dir,now:()=>now+3*3600000})
  await setImmediate()
  await setImmediate()
  const check=openFile(join(dir,'faith.sqlite'))
  try {
    const row=check.prepare('SELECT * FROM island_preparations').get()
    assert.equal(row.state,'ready')
    assert.equal(row.unread,1)
    assert.equal(row.completed_at-row.requested_at,3*3600000)
    assert.deepEqual(check.prepare('PRAGMA foreign_key_check').all(),[])
  } finally {check.close()}
})

test('two-party contact and renewal survive backup, stay private and are removed on withdrawal',async t=>{
  const app=await local(t), a=await enroll(app,'alice'), b=await enroll(app,'brands','brand')
  const other=await creator(app,'outsider')
  const m=await link(a)
  assert.equal(m.matches.length,1)
  const match=m.matches[0]
  assert.deepEqual(match.common,['Printmaking'])
  assert.doesNotMatch(JSON.stringify(m),/views|loyalty|potential|responders|scout|handle|email/)
  const invite={action:'invite',member:match.id,topic:match.topic,unit:'attendees'}
  const {id}=(await link(a,invite)).partnerships[0]
  await link(a,invite,409)
  const accept={action:'accept',id,version:1}
  await link(a,accept,403)
  await link(other,accept,403)
  await link(b,accept)
  const msg={action:'message',id,version:2,text:'What about a local show?'}
  await link(a,msg)
  await link(a,msg,409)
  assert.equal((await link(b)).partnerships[0].messages[0].mine,false)
  assert.deepEqual((await link(other)).partnerships,[])
  const review={action:'review',id,version:3,before:10,after:16,decision:'renew'}
  await link(a,review)
  const half=(await link(b)).partnerships[0]
  assert.equal(half.state,'review')
  assert.equal(half.theirs.change,6)
  assert.equal(half.mine,null)
  const both=(await link(b,{...review,version:4,after:12})).partnerships[0]
  assert.equal(both.state,'renewed')
  await studio(b,{action:'clear',revision:5},409)
  await studio(b,{...settings('creator',true),revision:5},409)
  const copy=join(temporary(),'copy')
  await makeBackup({from:app.dataDir,to:copy})
  const clone=await local(t,{dataDir:copy}), person=clone.visitor()
  await expect(person,'auth/login',credentials('alice'))
  assert.equal((await link(person)).partnerships[0].state,'renewed')
  assert.equal((await studio(person)).report.topics[0].scout,64.4)
  await expect(a,'workspace',{action:'revoke',revision:5,confirm:true})
  await studio(a,undefined,403)
  assert.deepEqual((await link(b)).partnerships,[])
  const db=openFile(join(app.dataDir,'faith.sqlite'))
  try {
    for (const k of ['partnerships','partnership_messages']) assert.equal(db.prepare('SELECT count(*) n FROM '+k).get().n,0)
    for (const k of ['studio_settings','studio_topics']) assert.equal(db.prepare('SELECT count(*) n FROM '+k).get().n,1)
  } finally {db.close()}
})

test('real and fictional participation never mix, and a brand can join by interest alone',async t=>{
  const app=await local(t)
  const a=await creator(app,'performer'), b=await creator(app,'sponsor')
  await enroll(app,'sample')
  const data=await expect(a,'studio/example')
  data.fictional=false
  await studio(a,{action:'import',revision:2,evidence:data,complete:true})
  await expect(a,'workspace',{action:'visibility',listed:true,revision:3})
  await studio(a,{revision:4,...settings('artist',true)})
  await expect(b,'workspace',{action:'visibility',listed:true,revision:2})
  await studio(b,{revision:3,...settings('brand',true),interests:['Art','Climbing']})
  const m=await link(a)
  assert.equal(m.matches.length,1)
  assert.equal(m.matches[0].name,'sponsor')
  assert.deepEqual(m.matches[0].common,[])
  await link(a,{action:'invite',member:m.matches[0].id,topic:'Art',unit:'sales'})
  await expect(b,'workspace',{action:'visibility',listed:false,revision:4})
  assert.equal((await studio(b)).collab,false)
  assert.deepEqual((await link(a)).partnerships,[])
})

test('unscored legacy fictional files cannot be used to enter real brand discovery',async t=>{
  const {reduceActivity}=await import('./public/local-activity.js')
  const legacy=reduceActivity(JSON.parse(file('./public/reply-example.json')))
  const app=await local(t),a=await creator(app,'profile'),b=await creator(app,'brand')
  const data=await expect(a,'studio/example')
  data.fictional=false
  await studio(a,{action:'import',revision:2,evidence:data,complete:true})
  await expect(a,'workspace',{action:'visibility',listed:true,revision:3})
  await studio(a,{revision:4,...settings('artist',true)})
  await expect(b,'workspace',{action:'visibility',listed:true,revision:2})
  const pref={...settings('brand',true),interests:['Art']}
  const id=(await b.home()).data.primary
  const save={action:'local',complete:true,id,...legacy}
  await studio(b,{revision:3,...pref})
  assert.equal((await link(a)).matches.length,1)
  await expect(b,'workspace',{revision:4,...save},409)
  assert.equal((await b.home()).data.accounts[0].source,'empty')
  await studio(b,{revision:4,...pref,collab:false})
  await expect(b,'workspace',{revision:5,...save})
  const s=await studio(b,{revision:6,...pref})
  assert.equal(s.fictional,true)
  assert.equal(s.source,'empty')
  assert.deepEqual((await link(a)).matches,[])
  const dataLog=JSON.parse(file('../data/synthetic-creators/datasets/vlad.json'))
  dataLog.topic='t'.repeat(49)
  await expect(b,'workspace',{revision:7,id,action:'import',scenario:dataLog})
  assert.equal((await studio(b)).fictional,true)
  assert.deepEqual((await link(a)).matches,[])
})

test('all twenty original cases keep their index and never acquire unsupported topic metrics',async t=>{
  const app=await local(t), p=await creator(app,'archive')
  await studio(p,{revision:2,...settings('artist')})
  let home=await expect(p,'workspace')
  assert.equal(new Set(home.samples.map(s=>s.id)).size,20)
  const withheld=[]
  for (const sample of home.samples) {
    home=await expect(p,'workspace',{action:'sample',sample:sample.id,id:home.primary,revision:home.revision})
    const r=home.accounts[0].result
    const data=await studio(p)
    assert.equal(data.fictional,true)
    assert.equal(data.source,'series')
    assert.equal(data.report.topics.length,1)
    const [topic]=data.report.topics
    assert.equal(topic.name,r.topic)
    // The sample is independent of the member's role. Only the artist's
    // private tools should mention the missing support evidence for Scout.
    const scoutNote='Scout needs measured support actions in both periods.'
    assert.deepEqual(r.phase3,{...topic,notes:topic.notes.filter(n=>n!==scoutNote)})
    assert.equal(topic.notes.includes(scoutNote),topic.potential!==null)
    if (r.score===null) {
      assert.equal(topic.index,null)
      assert.equal(topic.potential,null)
      withheld.push(sample.id)
    } else {
      assert.ok(Math.abs(topic.index-r.score)<1e-8,sample.id)
      assert.ok(Number.isFinite(topic.potential) && topic.potential>=0 && topic.potential<=100)
    }
    // Older cases supply responding accounts, but no first-week views,
    // verified viewer overlap, separate AI test or documented support.
    assert.equal(topic.viewerLoyalty,null)
    assert.equal(topic.viewGrowth,null)
    assert.equal(topic.diagnosis.net,null)
    assert.equal(topic.scout,null)
  }
  assert.deepEqual(withheld.sort(),['lazar','sabina'])
})

test('an observed loss of every responder is a measured zero rather than an absent cohort',async t=>{
  const app=await local(t),p=await creator(app,'lost')
  const sample=structuredClone(input)
  for(const post of sample.posts) if(post.at.startsWith('2026-09') || post.at.slice(0,10)>='2026-08-29') post.replies=[]
  await studio(p,{revision:2,...settings('artist')})
  const s=await studio(p,{revision:3,action:'import',complete:true,evidence:reduceTopics(sample)})
  for (const topic of s.report.topics) {
    assert.equal(topic.current.supporters,0)
    assert.equal(topic.loyalty,0)
    assert.equal(topic.scout,0)
    assert.equal(topic.potential,0)
  }
})
