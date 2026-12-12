import { DAY, windows } from './cases.mjs'

const date = ms => new Date(ms).toISOString().slice(0,10)
const hasKey = value => Number.isFinite(value) || (typeof value==='string' && value.trim()!=='')
const normalized = text => text.normalize('NFC').toLowerCase()
  .replace(/ş/g,'ș').replace(/ţ/g,'ț').replace(/https?:\/\/\S+/gu,'link')
  .replace(/[^\p{L}\p{N}\p{M}]+/gu,' ').trim()
const promotion = /(?:^| )(?:followers|promotion|giveaway|follow back|urm[ăa]ritori|promovare|promo[țt]ie|abona[țt]i gratis)(?: |$)/u

// Scope the denominator and the events together. Never read the creator's media.
function sample(data, i) {
  const start = data.start ?? windows[i]
  const posts = new Map(), seen = new Set()
  for (const {id,at} of data.posts) {
    if (!hasKey(id) || !Number.isFinite(at) || at<start || at>=start+28*DAY || posts.has(id)) continue
    posts.set(id,{at, observed:new Set(), filtered:new Set(), alternative:new Set()})
  }
  const skipped = {invalid:0, outside:0, self:0, duplicate:0}
  const rows = []
  for (const r of data.replies) {
    const post = posts.get(r.post)
    if (!hasKey(r.id) || !hasKey(r.user) || !Number.isFinite(r.time) ||
        typeof r.text!=='string' || !r.text.trim()) skipped.invalid++
    else if (!post || r.time<post.at || r.time>=post.at+7*DAY) skipped.outside++
    else if (r.user==='creator') skipped.self++
    else if (seen.has(r.id)) skipped.duplicate++
    else {
      seen.add(r.id)
      post.observed.add(r.user)
      rows.push(r)
    }
  }
  return {start,posts,rows,skipped}
}

export const eligible = (data,i) => sample(data,i).rows

function adjust(counts,key,delta) {
  const n = (counts.get(key) || 0) + delta
  if (n) counts.set(key,n)
  else counts.delete(key)
}

// Count distinct accounts and posts in a moving window for each repeated phrase.
// Only mark new members of overlapping windows, so dense bursts stay linear after sorting.
export function classify(rows) {
  const phrases = new Map(), labels = new Map()
  for (const row of rows) {
    if (row.bot===true) {
      labels.set(row.id,'automation')
      continue
    }
    const text = normalized(row.text)
    if (text.split(' ').length<8) continue
    if (!phrases.has(text)) phrases.set(text,[])
    phrases.get(text).push(row)
  }
  for (const [text,group] of phrases) {
    if (group.length<5) continue
    group.sort((a,b)=>a.time-b.time)
    const label = promotion.test(text) ? 'promotion' : 'prompt'
    const users = new Map(), posts = new Map()
    let left=0, next=0
    for (let right=0; right<group.length; right++) {
      const row = group[right]
      adjust(users,row.user,1)
      adjust(posts,row.post,1)
      while (row.time-group[left].time>600000) {
        const old = group[left++]
        adjust(users,old.user,-1)
        adjust(posts,old.post,-1)
      }
      if (users.size<5 || posts.size<3) continue
      next = Math.max(left,next)
      while (next<=right) labels.set(group[next++].id,label)
    }
  }
  return labels
}

export function integrity(data,i,rules={}) {
  const {start,posts,rows,skipped} = sample(data,i)
  const decisions = {
    automation:'exclude',
    promotion:rules.promotion==='keep' ? 'keep' : 'exclude',
    prompt:rules.prompt==='exclude' ? 'exclude' : 'keep'
  }
  const labels = classify(rows)
  const kept = rows.filter(r=>decisions[labels.get(r.id)]!=='exclude')
  for (const r of kept) posts.get(r.post).filtered.add(r.user)
  // Only invert the ambiguous repeat rule. A separate set preserves a pair
  // with another eligible reply, regardless of either rule's value.
  for (const r of rows) {
    const label = labels.get(r.id)
    if (label==='prompt' ? decisions.prompt==='exclude' : decisions[label]!=='exclude') {
      posts.get(r.post).alternative.add(r.user)
    }
  }
  const perPost = Array.from(posts.values(),p=>({
    date:date(p.at), observed:p.observed.size, filtered:p.filtered.size
  }))
  const total = field => perPost.reduce((sum,p)=>sum+p[field],0)
  const observed = total('observed'), filtered = total('filtered'), removed = observed-filtered
  const groups = Object.keys(decisions).map(id=>{
    const hits = rows.filter(r=>labels.get(r.id)===id)
    const distinct = key => new Set(hits.map(r=>r[key])).size
    let first=Infinity, last=-Infinity
    for (const r of hits) {
      first = Math.min(first,r.time)
      last = Math.max(last,r.time)
    }
    return {id,count:hits.length,accounts:distinct('user'),posts:distinct('post'),
      seconds:hits.length ? Math.ceil((last-first)/1000) : 0,example:hits[0]?.text || ''}
  })
  const summary = {start:date(start),end:date(start+27*DAY),posts:posts.size,
    perPost,observed,filtered,removed,observedRate:posts.size ? observed/posts.size : null,
    rate:posts.size ? filtered/posts.size : null,groups}
  const reason = {automation:'source-marked automation',promotion:'repeated promotion',prompt:'other repeated wording'}
  const trace = {
    inputs:{start:summary.start,end:summary.end,postRecords:data.posts.length,
      replyRecords:data.replies.length,...decisions},
    steps:[
      'Use '+posts.size+' distinct posts in 28 days and each post’s first 168 hours.',
      data.replies.length+' replies − '+skipped.invalid+' invalid − '+skipped.outside+' outside scope − '+
        skipped.self+' self replies − '+skipped.duplicate+' duplicate records = '+rows.length+' eligible replies.',
      'Flag normalized repeats of 8+ words from 5+ accounts across 3+ posts within 10 minutes. English and Romanian promotion terms distinguish ads from possible prompts.',
      ...groups.map(g=>(decisions[g.id]==='exclude'?'Exclude ':'Keep ')+g.count+' replies from '+g.accounts+' accounts across '+g.posts+' posts ('+reason[g.id]+').'),
      rows.length+' eligible replies − '+(rows.length-kept.length)+' excluded = '+kept.length+' kept.',
      'Count each account once per post. '+observed+' observed pairs − '+removed+' removed = '+filtered+' kept.',
      posts.size ? filtered+' ÷ '+posts.size+' posts = '+summary.rate+' responses per post.' : 'No eligible posts. Rate unavailable.'
    ],
    outputs:{eligibleReplies:rows.length,keptReplies:kept.length,posts:posts.size,
      observed,filtered,removed,observedRate:summary.observedRate,rate:summary.rate}
  }
  const alt = Array.from(posts.values()).reduce((n,p)=>n+p.alternative.size,0)
  const alternative = {posts:posts.size,filtered:alt,rate:posts.size ? alt/posts.size : null}
  return {summary,kept,trace,alternative}
}
