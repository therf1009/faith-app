// Optional local exercise. Measures one SQLite file on this machine with
// invented profiles and private aggregates. Concurrency and real traffic
// are outside its scope. The disposable folder never uses FAITH_DATA_DIR.
import {openStorage,openFile} from '../islands/storage.mjs'
import {mkdtempDisposableSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {performance} from 'node:perf_hooks'
import assert from 'node:assert/strict'
const dir=mkdtempDisposableSync(join(tmpdir(),'faith-3-scale-'))
const dbFile=join(dir.path,'faith.sqlite')
const store=openStorage({dir:dir.path})
const w=store.workspace,s=w.studio,before=statSync(dbFile).size
try{
 const ids=[]
 const tick=performance.now()
 for(let n=0;n<128;n++){
  const {id}=store.addUser('local'+n+'@example.invalid','!fixture')
  ids.push(id)
  w.update(id,{revision:0,action:'setup',consent:true,name:'Imaginary '+n,craft:'Painter',goal:'private goal'})
  w.update(id,{revision:1,action:'add',platform:'YouTube',handle:'@sample'+n,format:'Shorts',distribution:'organic',genres:['Art']})
  w.update(id,{revision:2,action:'visibility',listed:true})
  const e=s.example(id)
  const supportive=n%2?'Painting':'Illustration'
  e.topics[0].returning=n%80
  e.topics[1].returning=1
  e.fictional=n%7!==0
  s.change(id,{revision:3,action:'import',complete:true,evidence:e})
  s.change(id,{revision:4,action:'settings',kind:n%4?'artist':'brand',interests:[supportive,'prints'],collab:true})
  s.change(id,{revision:5,action:'prepare'})
  s.advance(id)
  s.advance(id)
 }
 assert.equal(s.pending().length,0)
 const ready=performance.now()
 const results=[]
 for (const id of ids.slice(0,32)){
  const start=performance.now()
  const c=s.collab(id)
  results.push(performance.now()-start)
  assert.equal(c.matches.length,12)
  assert.doesNotMatch(JSON.stringify(c),/private goal|@sample|scout|potential|viewers|@example|responses/)
  assert.equal(c.matches.every(m=>(Number(m.name.split(' ')[1])%7!==0)===c.fictional),true)
 }
 results.sort((a,b)=>a-b)
 const seen=new Set()
 for (let page=1;page<=11;page++){
  const group=w.members.list(ids[0],new URLSearchParams({page:String(page)}))
  for (const row of group.items) seen.add(row.id)
  assert.ok(group.items.length<=12)
 }
 assert.equal(seen.size,128)
 const beforeClear=statSync(dbFile).size
 for(const id of ids)w.update(id,{revision:6,action:'revoke',confirm:true})
 const db=openFile(dbFile)
 try{
   assert.equal(db.prepare('pragma foreign_key_check').all().length,0)
   assert.equal(db.prepare('pragma integrity_check').get().integrity_check,'ok')
   for(const table of ['workspaces','channels','studio_topics','studio_settings','island_preparations','member_cards','partnerships','partnership_messages'])assert.equal(db.prepare('select count(*) n from '+table).get().n,0)
 }finally{db.close()}
 console.log({profiles:128,baseBytes:before,activeBytes:beforeClear,elapsedMs:Math.round(ready-tick),medianReadMs:results[16].toFixed(2),slowestReadMs:results.at(-1).toFixed(2),uniqueCards:seen.size,cleanup:'complete'})
}finally{store.close();dir.remove()}
