import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { localReport } from './analysis.mjs'
import { local, series, setup, credentials } from './fixtures.mjs'
import { openFile } from './storage.mjs'
import { reduceActivity } from './public/local-activity.js'

const now = Date.parse('2026-12-13T00:00:00Z')
const file = () => JSON.parse(readFileSync(new URL('./public/reply-disclosure-example.json',import.meta.url)))
const counts = data => ({complete:true,...reduceActivity(data,now)})
const report = data => localReport(counts(data),now)

test('only an explicit eligible declaration triggers an alternative, regardless of phrasing or bot labels', () => {
  const f = file()
  for (const p of f.posts) for (const r of p.replies) r.disclosedAI = false
  const row = f.posts[0].replies[0]
  f.posts[0].replies.push({...row,id:'self',user:'creator',disclosedAI:true},
    {...row,id:'late',time:'2026-11-01T10:00:00Z',disclosedAI:true})
  assert.equal(counts(f).disclosures,undefined)
  assert.equal(report(f).disclosureCheck,undefined)
  for (const value of ['true',1,{},null]) {
    row.disclosedAI = value
    assert.throws(()=>counts(f))
  }
  row.disclosedAI = true
  const {score,disclosureCheck:check} = report(f)
  assert.equal(score,125)
  assert.equal(check.prior.filtered,19)
  assert.equal(check.score,null)
  assert.equal(check.directionChanged,null)
  assert.match(check.reason,/20 qualifying/)
})

test('marked, automatic and multiple replies count once per pair and a surviving reply remains eligible', () => {
  const f = file()
  for(const p of f.posts.slice(5)) {
    const marked = p.replies[0]
    p.replies.at(-1).disclosedAI = true
    p.replies.push({...marked,id:marked.id+'-again'},
      {...marked,id:marked.id+'-ordinary',text:'Question about the print',disclosedAI:false})
  }
  const both = report(f)
  assert.equal(both.score,125)
  assert.equal(both.disclosureCheck.score,125)
  assert.deepEqual(both.disclosureCheck.current,{marked:10,removed:0,filtered:25,rate:5})
  for(const p of f.posts.slice(5)) p.replies[1].disclosedAI = true
  assert.equal(report(f).disclosureCheck.score,100)
  for(const p of f.posts.slice(5)) for(const r of p.replies) r.disclosedAI = true
  const zero = report(f)
  assert.equal(zero.score,125)
  assert.equal(zero.disclosureCheck.score,0)
  assert.equal(zero.disclosureCheck.filteredGrowth,-100)
  assert.equal(zero.disclosureCheck.current.removed,25)
  assert.equal(zero.disclosureCheck.directionChanged,true)
})

// Removing one of five members of a simultaneous campaign would otherwise
// undo its repeat flag. The experiment changes only the disclosure decision.
function campaigns() {
  const f = file()
  const current = f.posts.slice(5)
  for (const [i,p] of current.entries()) {
    p.at = current[0].at
    const time = p.at
    for (const reply of p.replies) reply.time = time
    p.replies.push(
      {id:'ad'+i,user:'actor'+i,time,text:'Get more followers with our exclusive free campaign today',disclosedAI:i===0},
      {id:'echo'+i,user:'actor'+i,time,text:'Please help us celebrate this special occasion together today',disclosedAI:i===1},
    )
  }
  return f
}

test('all four review choices hold repeat groups fixed and disjoint after disclosures', () => {
  const data = counts(campaigns())
  assert.deepEqual(data.current[0],[5,1,0,0,1])
  assert.deepEqual(data.disclosures.current[0],[2,4,1,0,1,0])
  assert.deepEqual(data.disclosures.current[1],[2,4,1,1,0,0])
  assert.deepEqual(data.disclosures.current[2],[1,4,1,0,0,1])
  for (const [promotion,prompt,kept,alternative] of [
    ['keep','keep',30,25],['exclude','exclude',25,20],
    ['keep','exclude',30,24],['exclude','keep',30,24],
  ]) {
    const r = localReport(data,now,{decisions:{promotion,prompt}})
    assert.equal(r.current.filtered,kept)
    assert.equal(r.disclosureCheck.current.filtered,alternative)
    assert.equal(r.disclosureCheck.current.removed,kept-alternative)
    assert.equal(r.disclosureCheck.current.marked,7)
    assert.equal(r.disclosureCheck.score,alternative*5)
  }
})

test('invalid optional aggregates cannot create pairs or new categories even under another rule', () => {
  for (const change of [
    d=>{d.extra='secret'}, d=>d.current.pop(), d=>{d.prior[2]=null},
    d=>{d.current[0][0]=0}, d=>{d.current[0][0]=7}, d=>{d.prior[0][0]=.5},
    d=>{d.current[0]=[5,6,0,0,0,0]}, d=>{d.current[0]=[1,3,1,0,0,0]},
    d=>{d.current[0]=[1,4,0,0,0,2]}, d=>{d.current[0]=[1,4,1,0,0,0,'raw']},
    d=>{d.current[0]=[1,4,1,0,-1,1]},
  ]) {
    const data = counts(file())
    change(data.disclosures)
    assert.throws(()=>localReport(data,now),/disclosure/)
  }
  const data = counts(file())
  // The change below looks possible at the default setting, but would create
  // an extra qualifying pair if both kinds of repeated messages were excluded.
  data.current[0] = [4,1,0,1,0]
  data.disclosures.current[0] = [1,5,1,0,0,0]
  assert.throws(()=>localReport(data,now),/disclosure/)
})

test('saved disclosure checks follow review changes, remain private and disappear on withdrawal', async t => {
  const app = await local(t,{now:()=>now})
  const a = app.visitor(), b = app.visitor()
  await a.register('author')
  await b.register('reader')
  await a.home({...setup,revision:0})
  const start = (await a.home({...series,revision:1})).data
  const id = start.primary
  const input = {...counts(file()),action:'local',revision:2,id,fictional:false}
  assert.equal((await a.home({...input,disclosures:{...input.disclosures,private:'x'}})).status,400)
  const first = (await a.home(input)).data
  assert.match(first.career,/direction changes/)
  assert.doesNotMatch(first.career,/rose 25/)
  const next = await a.home({...input,...counts(campaigns()),revision:3})
  assert.equal(next.data.accounts[0].result.disclosureCheck.score,120)
  const choice = {revision:4,id,decisions:{promotion:'exclude',prompt:'exclude'}}
  const preview = (await a.send('/api/workspace/review',choice)).data
  assert.equal(preview.disclosureCheck.score,100)
  assert.equal((await a.home()).data.accounts[0].result.disclosureCheck.score,120)
  const saved = await a.home({...choice,action:'rules'})
  assert.deepEqual(saved.data.accounts[0].result,preview)
  await a.home({action:'visibility',revision:5,listed:true})
  const card = (await b.send('/api/members')).data.items[0]
  assert.equal(card.career,start.career)
  assert.doesNotMatch(JSON.stringify(card),/disclos|marked|removed|score|prompt/i)
  await app.stop()
  const db = openFile(join(app.dataDir,'faith.sqlite'))
  try {
    const entry = db.prepare('SELECT input_json FROM channel_evidence').get()
    assert.doesNotMatch(entry.input_json,/assistant|reply-|reader-|print-|actor|T12:|text|disclosedAI/)
    db.exec("UPDATE channel_evidence SET revision_key='previous-engine'")
  } finally { db.close() }
  const restarted = await local(t,{dataDir:app.dataDir,now:()=>now})
  const owner = restarted.visitor()
  await owner.send('/api/auth/login',credentials('author'))
  assert.deepEqual((await owner.home()).data.accounts[0].result,preview)
  assert.equal((await owner.home({action:'revoke',revision:6,confirm:true})).data.accounts.length,0)
  await restarted.stop()
  const check = openFile(join(app.dataDir,'faith.sqlite'))
  try { assert.equal(check.prepare('SELECT count(*) n FROM channel_evidence').get().n,0) }
  finally { check.close() }
})
