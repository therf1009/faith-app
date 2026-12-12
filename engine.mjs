import { cases, windows, DAY } from './cases.mjs'

const unique = items => new Set(items).size
const normalize = text => text.toLowerCase().replace(/https?:\/\/\S+/g,'link')
  .replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const growth = (a,b) => a && b!=null ? 100*(b-a)/a : null
const sign = (a,b) => Math.sign(b-a)
const date = ms => new Date(ms).toISOString().slice(0,10)

export function eligible({posts,replies},period) {
  const starts = new Map(posts.map(p=>[p.id,p.at]))
  const seen = new Set()
  return replies.filter(r=>{
    const start=starts.get(r.post)
    if (start==null || start<windows[period] || start>=windows[period]+28*DAY ||
        r.time<start || r.time>=start+7*DAY || r.user==='creator' ||
        !r.user || !r.text.trim() || seen.has(r.id)) return false
    seen.add(r.id)
    return true
  })
}

// Group exact long repeats in an actual rolling ten-minute window. A fast
// discussion with different wording or a short cheer never qualifies by itself.
export function classify(rows) {
  const byText=new Map(), labels=new Map()
  for (const r of rows) {
    if (r.bot) { labels.set(r.id,'automation'); continue }
    const key=normalize(r.text)
    if (key.split(' ').length<8) continue
    if (!byText.has(key)) byText.set(key,[])
    byText.get(key).push(r)
  }
  for(const [text,group] of byText) {
    group.sort((a,b)=>a.time-b.time)
    for(let i=0,left=0;i<group.length;i++) {
      while(group[i].time-group[left].time>600000) left++
      if(i-left<4) continue
      const block=group.slice(left,i+1)
      if(unique(block.map(r=>r.post))<3 || unique(block.map(r=>r.user))<5) continue
      const label=/\b(followers|promotion|giveaway|follow back)\b/.test(text)?'promotion':'prompt'
      block.forEach(r=>labels.set(r.id,label))
    }
  }
  return labels
}

const isRequest=(text,topic)=>{
  const t=normalize(text)
  return t.includes(normalize(topic)) && /\b(can|please|bring|show|join|host|try|play|review)\b/.test(t)
    && !/\b(no|not|never|wouldn t|don t)\b/.test(t)
}
function requests(replies,topic) {
  const hits=replies.filter(r=>isRequest(r.text,topic))
  return {accounts:unique(hits.map(r=>r.user)),posts:unique(hits.map(r=>r.post)),example:hits[0]?.text}
}

function evaluatePeriod(data,i,decisions,excludeGenerated) {
  const rows=eligible(data,i)
  const labels=classify(rows)
  const kept=rows.filter(r=>decisions[labels.get(r.id)]!=='exclude')
  const perPost=data.posts.filter(p=>p.at>=windows[i] && p.at<windows[i]+28*DAY).map(({id,at})=>{
    const pairs = list => unique(list.filter(r=>r.post===id).map(r=>r.user))
    return {date:date(at), observed:pairs(rows), filtered:pairs(kept)}
  })
  const total = field => perPost.reduce((a,p)=>a+p[field],0)
  const filtered=total('filtered'), observed=total('observed')
  const groups = Object.keys(decisions).map(id=>{
    const hits=rows.filter(r=>labels.get(r.id)===id)
    const times=hits.map(r=>r.time)
    return {id,count:hits.length,accounts:unique(hits.map(r=>r.user)),posts:unique(hits.map(r=>r.post)),
      seconds:hits.length ? Math.ceil((Math.max(...times)-Math.min(...times))/1000) : 0,
      example:hits[0]?.text||''}
  })
  const works=new Map(), retained=[], wider=[]
  for(const item of data.feed) {
    if(item.publisher==='creator') continue
    works.set(item.id,item.origin)
    for(const request of item.requests) {
      wider.push(request)
      if(!excludeGenerated || item.origin!=='generated') retained.push(request)
    }
  }
  const tally=origin=>[...works.values()].filter(o=>o===origin).length
  const generated=tally('generated')
  const outside=data.feed.filter(item=>item.publisher!=='creator')
  const example=outside.find(item=>item.origin==='generated' && item.requests.length)
  const market={posts:outside.length,publishers:unique(outside.map(item=>item.publisher)),
    disclosure:example?.disclosure,reply:example?.requests[0].text,
    works:works.size,generated,unknown:tally('unknown'),
    assisted:tally('assisted'),selected:works.size-(excludeGenerated?generated:0),
    allRequests:unique(wider.map(r=>r.user)),requests:unique(retained.map(r=>r.user))}
  const summary={start:date(windows[i]),end:date(windows[i]+27*DAY),posts:perPost.length,
    perPost,observed,filtered,removed:observed-filtered,observedRate:perPost.length?observed/perPost.length:null,
    rate:perPost.length?filtered/perPost.length:null,market,traffic:data.traffic,groups}
  return {summary,kept,retained}
}

function activity(prev,now) {
  const items=[
    ['Views','views',now.views>=prev.views*2 && now.seconds<prev.seconds*.6,
      'Views at least doubled while average watch time fell. Check referrals and paid traffic.'],
    ['Avg. watch','seconds',false,'Average viewing time in seconds.'],
    ['Follows','follows',now.follows>=prev.follows*3,'Large follower increase. Check giveaways and referrals.'],
    ['Shares','shares',now.shares>=prev.shares*3,'Reshares rose quickly. Check reposts before interpreting demand.'],
    ['Link clicks','clicks',now.clicks>=prev.clicks*3 && now.actions<prev.actions*2,
      'Click growth outpaced completed actions. Check referral quality.'],
    ['Sign-ups','actions',false,'Completed opt-ins reported by the fictional source.']
  ]
  return items.map(([name,key,flag,reason])=>({name,key,flag,reason,prior:prev[key],current:now[key]}))
}

export function analyze(input,source=cases) {
  if(!input || input.consent!==true) throw new Error('Confirm simulated permission to continue.')
  const {id,decisions={},excludeGenerated=true}=input
  const profile=source.find(c=>c.id===id)
  if(!profile) throw new Error('Select a fictional creator.')
  if(typeof excludeGenerated!=='boolean'|| !decisions || Array.isArray(decisions) ||
    typeof decisions!=='object' || Object.entries(decisions).some(([k,v])=>
      !['promotion','prompt'].includes(k) || !['keep','exclude'].includes(v)))
    throw new Error('Invalid review controls.')
  const rules={automation:'exclude',promotion:'exclude',prompt:'keep',...decisions}
  const [a,b]=profile.periods.map((d,i)=>evaluatePeriod(d,i,rules,excludeGenerated))
  const prior=a.summary, current=b.summary
  const reason=prior.posts<5||current.posts<5 ? 'At least five posts in both periods are needed.' :
    prior.filtered<20 ? 'The earlier period needs at least 20 qualifying responses.' : ''
  const score=reason?null:100*current.rate/prior.rate
  const fragile=!reason && [prior,current].some((s,i)=>s.perPost.some(p=>{
    const without=(s.filtered-p.filtered)/(s.posts-1)
    return sign(prior.rate,current.rate)!==(i===0?sign(without,current.rate):sign(prior.rate,without))
  }))
  const options=profile.options.map(([topic,title,partner,caution,action,blocked],index)=>{
    const own=requests(b.kept,topic)
    const external=requests(b.retained,topic).accounts
    return {index,topic,title,partner,caution,action,blocked,own,external}
  })
  // A repeated request on several of this creator's own posts has priority.
  // The market breaks ties and can support or contradict that choice.
  const rank=options.filter(o=>!o.blocked).sort((x,y)=>
    Number(y.own.posts>=2)-Number(x.own.posts>=2)||y.own.accounts-x.own.accounts||
    y.external-x.external||x.index-y.index)
  const suggested=rank[0]?.own.accounts>0 && rank[0].own.posts>=2 ? rank[0].index : null
  return {id,topic:profile.topic,medium:profile.medium,prior,current,score,reason,fragile,
    observedGrowth:growth(prior.observedRate,current.observedRate),
    filteredGrowth:reason?null:growth(prior.rate,current.rate),
    activity:activity(prior.traffic,current.traffic),rules,excludeGenerated,
    marketGrowth:growth(prior.market.selected,current.market.selected),
    unfilteredGrowth:growth(prior.market.works,current.market.works),options,suggested}
}
