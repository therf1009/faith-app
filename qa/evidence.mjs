// Reconcile the original fictional corpus without opening an account store.
// The reference count uses an exhaustive scan of short repeat windows instead
// of the engine's moving window. Do not feed real exports into this script.
import assert from 'node:assert/strict'
import { loadSeed } from '../islands/seed.mjs'
import { analyze } from '../engine.mjs'

const DAY = 86_400_000
const size = values => new Set(values).size
const total = a => a.reduce((n,x)=>n+x,0)
const format = n => n == null ? null : Number(n.toFixed(3))
const close = (x,y,label) => {
  if(x==null || y==null) assert.equal(x,y,label)
  else assert.ok(Number.isFinite(x) && Math.abs(x-y)<1e-8,label)
}

function eligible({start,posts,replies}) {
  const inside = posts.filter(p=>p.at>=start && p.at<start+28*DAY)
  const original = new Map(inside.map(p=>[p.id,p.at]))
  assert.equal(inside.length,original.size)
  const ids = new Set(), rows = [], phrases = new Map()
  for(const r of replies) {
    const time = original.get(r.post)
    if(time==null || !r.id || !r.user || r.user==='creator' || !r.text?.trim() ||
      r.time<time || r.time>=time+7*DAY || ids.has(r.id)) continue
    ids.add(r.id)
    const item = {post:r.post,user:r.user,at:r.time,group:r.bot?'automation':'ordinary'}
    rows.push(item)
    if(r.bot) continue
    const parts = r.text.normalize('NFC').toLowerCase().replaceAll('ş','ș').replaceAll('ţ','ț')
      .replace(/https?:\/\/\S+/gu,'link').match(/[\p{L}\p{N}\p{M}]+/gu) ?? []
    if(parts.length<8) continue
    const text = parts.join(' ')
    if(!phrases.has(text)) phrases.set(text,[])
    phrases.get(text).push(item)
  }
  for (const [phrase,group] of phrases) {
    if(group.length<5) continue
    const promo = ['followers','promotion','giveaway','follow back','urmaritori','urmăritori',
      'promovare','promoție','promotie','abonați gratis','abonati gratis']
      .some(term=>(' '+phrase+' ').includes(' '+term+' '))
    for (const start of new Set(group.map(r=>r.at))) {
      const sample = group.filter(r=>r.at>=start && r.at<=start+600_000)
      if(size(sample.map(r=>r.user))<5 || size(sample.map(r=>r.post))<3) continue
      for (const r of sample) r.group = promo ? 'promotion' : 'prompt'
    }
  }
  const counts = items => inside.map(p=>size(items.filter(r=>r.post===p.id).map(r=>r.user)))
  return {
    eligible:rows.length, observed:counts(rows), filtered:decisions=>{
      const kept = rows.filter(r=>r.group!=='automation' && decisions[r.group]!=='exclude')
      return {counts:counts(kept), people:new Set(kept.map(r=>r.user))}
    },
  }
}

// Independently identify external works with consistent, explicit evidence.
function external(feed) {
  const outside = feed.filter(p=>p.publisher!=='creator' && p.publisher && p.id)
  const ids = new Set(outside.map(p=>p.id))
  let generated = 0
  for(const id of ids) {
    const copies = outside.filter(p=>p.id===id)
    if(copies.every(p=>p.origin==='generated') && copies.some(p=>p.disclosure?.trim())) generated++
  }
  return {works:ids.size, generated}
}

function verify(log, prior, current, decisions, excludeGenerated) {
  const result = analyze({id:log.id, consent:true, decisions, excludeGenerated},[log])
  const a = prior.filtered(decisions), b = current.filtered(decisions)
  const score = a.counts.length>=5 && b.counts.length>=5 && total(a.counts)>=20
    ? 100*total(b.counts)*a.counts.length/(total(a.counts)*b.counts.length) : null
  close(result.score,score,log.name+' index')
  close(result.filteredGrowth,score==null ? null : score-100,log.name+' growth')
  if (score !== null) {
    const ratios = []
    let changes=0, missing=0
    const direction = (x,y) => Math.sign(total(y)*x.length-total(x)*y.length)
    const full = direction(a.counts,b.counts)
    for (const [j,rows] of [a.counts,b.counts].entries()) for (let k=0;k<rows.length;k++) {
      const smaller = rows.filter((_,i)=>i!==k)
      const x = j===0 ? smaller : a.counts, y = j===1 ? smaller : b.counts
      if (!total(x)) { missing++; continue }
      if (direction(x,y)!==full) changes++
      ratios.push(100*total(y)*x.length/(total(x)*y.length))
    }
    const s = result.sensitivity
    assert.equal(s.checked,ratios.length+missing)
    assert.equal(s.undefinedChecks,missing)
    assert.equal(s.directionChanges,changes)
    close(s.lowest,Math.min(...ratios),'one-post minimum')
    close(s.highest,Math.max(...ratios),'one-post maximum')
  } else assert.equal(result.sensitivity,null)
  for (const [i,name] of ['prior','current'].entries()) {
    const actual=result[name], expected=[prior,current][i], filtered=[a,b][i]
    assert.deepEqual(actual.perPost.map(p=>p.observed),expected.observed,log.name+' observed')
    assert.deepEqual(actual.perPost.map(p=>p.filtered),filtered.counts,log.name+' reviewed')
    assert.equal(actual.removed,total(expected.observed)-total(filtered.counts))
    const {works,generated} = external(log.periods[i].feed)
    assert.equal(actual.market.works,works)
    assert.equal(actual.market.selected,excludeGenerated?works-generated:works)
  }
  const returned = [...a.people].filter(key=>b.people.has(key)).length
  assert.equal(result.loyalty.returning,returned)
  close(result.loyalty.returnRate,a.people.size ? 100*returned/a.people.size : null,'return rate')
  const available = result.options.filter(o=>!o.blocked && o.own.posts>=2 && o.own.accounts>0)
  const rank = available.sort((x,y)=>y.own.accounts-x.own.accounts || y.external-x.external || x.index-y.index)
  assert.equal(result.suggested,rank[0]?.index ?? null,log.name+' recommendation')
  return result
}

const cases = [], totals = {posts:0,replyRecords:0,eligibleReplies:0,observedPairs:0,reviewedPairs:0,scenarios:0}
for(const {roster,log:source} of loadSeed().creators) {
  const log = JSON.parse(source)
  assert.equal(log.fictional,true)
  const [a,b] = log.periods.map(eligible)
  const variants = new Map()
  for (const promotion of ['exclude','keep']) for(const prompt of ['keep','exclude']) {
    const decisions = {promotion,prompt}
    const original = verify(log,a,b,decisions,true)
    const allWorks = verify(log,a,b,decisions,false)
    for(const key of ['score','filteredGrowth','observedGrowth','loyalty','activity','sensitivity','promptSensitivity']) {
      assert.deepEqual(original[key],allWorks[key],roster.id+' market should not alter '+key)
    }
    variants.set(promotion+'/'+prompt,original)
    totals.scenarios+=2
  }
  const r = variants.get('exclude/keep'), alt = variants.get('exclude/exclude')
  close(r.promptSensitivity.score,alt.score,'shared wording alternative')
  const changed = r.score==null || alt.score==null ? null : Math.sign(r.filteredGrowth)!==Math.sign(alt.filteredGrowth)
  assert.equal(r.promptSensitivity.directionChanged,changed)
  const stripped = {...log,periods:log.periods.map(p=>({...p,traffic:{},feed:[]}))}
  const isolated = analyze({id:log.id,consent:true},[stripped])
  assert.equal(isolated.score,r.score)
  assert.equal(isolated.marketGrowth,null)
  assert.ok(isolated.activity.every(metric=>!metric.flag))
  totals.posts+=r.prior.posts+r.current.posts
  totals.replyRecords+=total(log.periods.map(p=>p.replies.length))
  totals.eligibleReplies+=a.eligible+b.eligible
  totals.observedPairs+=r.prior.observed+r.current.observed
  totals.reviewedPairs+=r.prior.filtered+r.current.filtered
  cases.push({id:roster.id,index:format(r.score),alternative:format(alt.score),changed,
    onePost:r.sensitivity==null?null:r.fragile,trafficFlags:r.activity.filter(m=>m.flag).length,offer:r.suggested!==null})
}
Object.assign(totals,{
  cases:cases.length, scored:cases.filter(c=>c.index!=null).length,
  withheld:cases.filter(c=>c.index==null).length,
  wordingChanges:cases.filter(c=>c.changed).map(c=>c.id),
  postSensitive:cases.filter(c=>c.onePost).map(c=>c.id),
  withTrafficWarnings:cases.filter(c=>c.trafficFlags>0).length,
  withOffer:cases.filter(c=>c.offer).length,
})
if(process.argv.includes('--json')) console.log(JSON.stringify({totals,cases},null,2))
else {
  console.table(cases)
  console.log(totals)
  console.log('Passed fixture reconciliation. Synthetic examples cannot validate real-world accuracy.')
}
