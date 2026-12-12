// Shared pure code. The local browser reducer and FAITH engine must agree.
const hasKey = value => Number.isFinite(value) || (typeof value==='string' && value.trim()!=='')
const normalized = text => text.normalize('NFC').toLowerCase()
  .replace(/ş/g,'ș').replace(/ţ/g,'ț').replace(/https?:\/\/\S+/gu,'link')
  .replace(/[^\p{L}\p{N}\p{M}]+/gu,' ').trim()
const promotion = /(?:^| )(?:followers|promotion|giveaway|follow back|urm[ăa]ritori|promovare|promo[țt]ie|abona[țt]i gratis)(?: |$)/u

// Scope the denominator and the events together. Never read the creator's media.
export function sampleAt(data, start, DAY) {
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
