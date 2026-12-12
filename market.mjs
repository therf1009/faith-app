import { classifyIntent } from './matching.mjs'

const origins = new Set(['generated','assisted','documented','unknown'])
const present = value => value!=null && String(value).trim()!==''
const accounts = rows => new Set(rows.map(r=>r.user)).size

// The source supplies a component-specific origin label and supporting text.
// Classify a work only after inspecting every repost, independent of order.
function provenance(posts) {
  const labels = new Set(posts.map(p=>origins.has(p.origin)?p.origin:'unknown'))
  if (labels.size>1) return {origin:'unknown',conflict:true}
  const origin = posts[0].origin
  if (origin!=='generated') return {origin:origins.has(origin)?origin:'unknown'}
  const disclosure = posts.find(p=>typeof p.disclosure==='string' && p.disclosure.trim())?.disclosure
  return disclosure ? {origin,disclosure} : {origin:'unknown',missing:true}
}

export function market(data,excludeGenerated=true) {
  const feed = data.feed ?? []
  const outside = feed.filter(p=>present(p.id) && present(p.publisher) && p.publisher!=='creator')
  const works = new Map(), bots = new Set()
  let replies = 0
  for (const post of outside) {
    if (!works.has(post.id)) works.set(post.id,[])
    works.get(post.id).push(post)
    if (post.bot) bots.add(post.publisher)
    for (const r of post.requests ?? []) {
      replies++
      if (r.bot) bots.add(r.user)
    }
  }

  const counts = {generated:0,assisted:0,documented:0,unknown:0}
  const wider = [], retained = []
  let conflicts = 0, missing = 0, duplicates = 0, ignored = 0, uncertain = 0, other = 0
  let disclosure, reply
  for (const posts of works.values()) {
    const evidence = provenance(posts)
    counts[evidence.origin]++
    if (evidence.conflict) conflicts++
    if (evidence.missing) missing++
    const generated = evidence.origin==='generated'
    if (generated) disclosure ??= evidence.disclosure
    const seen = new Set()
    const publishers = new Set(posts.map(p=>p.publisher))
    for (const post of posts) {
      for (const r of post.requests ?? []) {
        if (!present(r.user) || r.user==='creator' || publishers.has(r.user) ||
            bots.has(r.user) || typeof r.text!=='string' || !r.text.trim()) {
          ignored++
          continue
        }
        const key = JSON.stringify([r.user,r.text.trim().toLowerCase().replace(/\s+/g,' ')])
        if (seen.has(key)) { duplicates++; continue }
        seen.add(key)
        const {label} = classifyIntent(r.text)
        if (label==='uncertain') { uncertain++; continue }
        if (label!=='request') { other++; continue }
        wider.push(r)
        if (!excludeGenerated || !generated) retained.push(r)
        if (generated && !reply) {
          disclosure = evidence.disclosure
          reply = r.text
        }
      }
    }
  }
  const excluded = excludeGenerated ? counts.generated : 0
  const metrics = {
    posts:outside.length,publishers:new Set(outside.map(p=>p.publisher)).size,
    works:works.size,reposts:outside.length-works.size,...counts,conflicts,excluded,
    selected:works.size-excluded,coveragePct:works.size?100*(works.size-counts.unknown)/works.size:null,
    requests:accounts(retained),allRequests:accounts(wider)
  }
  const trace = {
    inputs:{feedPosts:feed.length,externalReplyRows:replies,excludeGenerated},
    steps:[
      'Skip '+(feed.length-outside.length)+' own or unidentifiable posts. '+metrics.posts+
        ' outside posts − '+metrics.reposts+' reposts = '+metrics.works+' works.',
      'Keep '+counts.unknown+' unknown works, including '+conflicts+' conflicting labels and '+
        missing+' absent disclosures. Keep '+counts.assisted+' assisted works.',
      metrics.works+' works − '+excluded+' excluded disclosed works = '+metrics.selected+' selected.',
      replies+' replies − '+ignored+' automated, self or invalid − '+duplicates+' duplicates − '+
        uncertain+' uncertain − '+other+' other = '+wider.length+' requests before the market filter.',
      retained.length+' retained requests from '+metrics.requests+' distinct accounts. '+
        metrics.allRequests+' accounts made requests across the full discussion.'
    ],
    outputs:metrics
  }
  return {summary:{...metrics,disclosure,reply},retained,trace}
}
