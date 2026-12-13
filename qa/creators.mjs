// Regenerate reports only from the public fixtures. The normal app calculates
// the same measures at request time, including after a review-rule change.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { analyze } from '../engine.mjs'
import { creators, roster } from '../islands/creators.mjs'
import { reports } from '../islands/real.mjs'

const file = path => new URL('../' + path, import.meta.url)
const read = path => readFileSync(file(path),'utf8').replaceAll('\r\n','\n')
const json = value => JSON.stringify(value,null,2) + '\n'
const archive = 'data/youtube/notOcto/2026-12-12/'
const format = n => n == null ? '—' : n.toFixed(1)
const pct = n => n == null ? '—' : format(n) + '%'

function review({id, name, fictional}) {
  assert.equal(fictional,true)
  const run = prompt => analyze({id,consent:true,decisions:{prompt}},creators)
  const r = run('keep'), other = run('exclude')
  const windows = [r.prior,r.current].map(({start,end,posts,observed,filtered,rate,traffic,market}) =>
    ({start,end,posts,observed,filtered,rate,traffic,selectedWorks:market.selected,allWorks:market.works}))
  const {returning,returnRate,previous:previousAccounts,current:currentAccounts} = r.loyalty
  assert.equal(r.score,r.phase3.index,id)
  assert.equal(r.phase3.loyalty,returnRate,id)
  assert.equal(other.score,r.promptSensitivity.score,id)
  return {
    id,fictional,name,windows,score:r.score,reason:r.reason || null,filteredGrowth:r.filteredGrowth,fragile:r.fragile,
    returning,returnRate,previousAccounts,currentAccounts,marketGrowth:r.marketGrowth,
    flags:r.activity.filter(item=>item.flag).map(item=>item.name),suggested:r.suggested,options:r.options,advice:r.advice,
    rules:r.rules,excludeGenerated:r.excludeGenerated,phase3:r.phase3,
    withoutSharedWording:{index:other.score,loyalty:other.phase3.loyalty,potential:other.phase3.potential,
      directionChanged:r.promptSensitivity.directionChanged}
  }
}

function historical() {
  const {phase3,channel,uploads,messages,test} = reports.notocto
  const source = JSON.parse(read(archive+'faith-runs.json'))
  assert.equal(source.fictional,false)
  assert.equal(source.asOf,phase3.asOf)
  assert.equal(source.runs.length,7)
  assert.equal(phase3.runs.length,source.runs.length)
  for(const {key,format,windows,result} of phase3.runs) {
    const run=source.runs.find(x=>x.key===key && x.format===format)
    assert.deepEqual(run.periods,windows)
    assert.deepEqual(run.input.periods.map(p=>p.posts.length),[result.prior.posts,result.current.posts])
    assert.ok(run.input.periods.every(p=>p.replies===null))
    assert.equal(result.index,null)
    assert.equal(result.potential,null)
  }
  assert.equal(uploads.length,channel.publicUploads)
  assert.equal(uploads.reduce((n,u)=>n+u.views,0),channel.totalViews)
  return {id:'notocto',fictional:false,uploads:uploads.length,cumulativeViews:channel.totalViews,
    visibleAccountPostPairs:messages.counted,phase3,nextTest:test}
}

function report(rows,real) {
  const overlap=real.phase3.historicalOverlap
  const scored=rows.filter(r=>r.phase3.potential != null)
  const lines=[
    '# FAITH · 21 creator results',
    '',
    '[CHATGPT-LEAD] Phase 3 · [Methods](../creator-tools.md) · [Reproduce the results](../../qa/creators.mjs)',
    '',
    '## 20 fictional series',
    '',
    'The engine compared 10 October–6 November with 7 November–4 December 2026 in UTC. It counted each eligible responding account once per post during its first seven days. It excluded marked automation and repeated promotions. External market activity and traffic warnings have no weight in these scores.',
    '',
    scored.length+' of '+rows.length+' series qualify for Potential. The FAITH Index compares reviewed responses per post with a baseline of 100. The return rate measures earlier responding accounts that also responded in the second period. These series have no viewer overlap data, so Potential uses 70% returning responders and 30% response growth. It is an exploratory score out of 100.',
    '',
    'The last column reruns the review after excluding shared wording. Repetition alone does not establish AI authorship. A dash means insufficient evidence. A measured zero is shown explicitly.',
    '',
    '| Creator | Index | Returned / earlier | Return rate | Potential | Potential without shared wording |',
    '|---|---:|---:|---:|---:|---:|',
    ...rows.map(r=>'| '+[r.name,format(r.score),r.returning+' / '+r.previousAccounts,pct(r.returnRate),
      format(r.phase3.potential),format(r.withoutSharedWording.potential)].join(' | ')+' |'),
    '',
    ...rows.filter(r=>r.reason).map(r=>'- **'+r.name+'**. '+r.reason),
    '',
    'No first-week view trends, returning-viewer rates, Scout scores or AI view effects can be established here. Period traffic totals lack per-post observation windows. These logs also lack verified support actions and attributed AI effects. No one was entered into Collab.',
    '',
    '## notOcto · Historical public channel',
    '',
    'At capture on '+real.phase3.asOf+' the archive held '+real.uploads+' uploads and '+real.cumulativeViews.toLocaleString('en-GB')+' cumulative views. All seven comparisons below use publication dates. None has the exact first-week reply coverage needed for a FAITH Index or Potential score.',
    '',
    '| Publication windows | Format | Earlier uploads | Later uploads |',
    '|---|---|---:|---:|',
    ...real.phase3.runs.map(r=>'| '+r.windows.map(w=>w.from+' to '+w.through).join(' / ')+' | '+r.format+' | '+r.result.prior.posts+' | '+r.result.current.posts+' |'),
    '',
    'On the two active groups of Shorts, **'+overlap.accountsInBoth+' of '+overlap.earlierAccounts+' earlier commenting accounts ('+pct(overlap.pctOfEarlier)+')** appeared again among '+overlap.laterAccounts+' later accounts. The overlap comes from comments visible at capture. It cannot measure viewer retention or current loyalty.',
    '',
    'The [archived follow-up test](../../'+archive+'README.md) compares similar Shorts with and without a question. Record replies and views during the first 168 hours of each upload.',
    '',
    '## Suggested experiments for the fictional series',
    '',
    'These are separate opportunity checks. A request can justify a small experiment even when the performance comparison is withheld.',
    '',
    ...rows.map(r=>'- **'+r.name+'** · '+r.advice.next+' '+r.advice.caution),
    '',
    '[Fictional results](../../data/synthetic-creators/analysis.json) · [Historical results](../../'+archive+'phase-3.json)',
    ''
  ]
  return lines.join('\n')
}

export function outputs() {
  assert.equal(new Set(roster.map(c=>c.id)).size,20)
  const rows=roster.map(review)
  const real=historical()
  return new Map([
    ['data/synthetic-creators/analysis.json',json(rows)],
    [archive+'phase-3.json',json(real)],
    ['docs/phase-3-review/creator-audit.md',report(rows,real)]
  ])
}

export function reconcile(write=false) {
  for(const [path,text] of outputs()) {
    if(write) writeFileSync(file(path),text)
    assert.ok(read(path)===text,'Outdated report '+path+'. Re-run node qa/creators.mjs --write and review the diff.')
  }
}

if(import.meta.main) {
  const args=process.argv.slice(2)
  if(args.length && (args.length!==1 || args[0]!=='--write')) throw Error('Use node qa/creators.mjs [--write]')
  reconcile(args.length===1)
  console.log('PASS 20 fictional series under both wording rules and all seven notOcto comparisons.')
}
