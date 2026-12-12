import { DAY, windows } from './cases.mjs'
import { classify, sampleAt } from './islands/public/reply-rules.js'

export { classify }

const date = ms => new Date(ms).toISOString().slice(0,10)
const sample = (data,i) => sampleAt(data,data.start ?? windows[i],DAY)

export const eligible = (data,i) => sample(data,i).rows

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
