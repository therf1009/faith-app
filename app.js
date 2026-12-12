'use strict'
// A deliberately small client. The server owns every calculation and recommendation.
const app = document.querySelector('#app')
const info = document.querySelector('#info')
const message = document.querySelector('#message')
const pages = ['Performance','Review','Market','Opportunities','Brief']
const titles = ['Your audience','Check the signals','Outside your feed','Choose a move','Your action brief']
const num = n => n==null ? '—' : n.toLocaleString('en-US',{maximumFractionDigits:1})
const pct = n => n==null ? 'Unavailable' : (n>0?'+':'')+num(n)+'%'
const two = n => String(n).padStart(2,'0')
const day = d => new Date(d+'T00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})
const period = s => day(s.start)+' – '+day(s.end)
const escapeText = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
let people = [], person, result, step = -1, pick = null, reviewed = false, pending, sequence = 0
let retry = null, errorText = '', consent = false
const arrow = '<svg width="26" height="20" viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M1 10H23M15 2l8 8-8 8"/></svg>'
const star = '<svg class="star" viewBox="0 0 48 48" stroke="currentColor" stroke-width="7" aria-hidden="true"><path d="M24 0v48M0 24h48M7 7l34 34M41 7 7 41"/></svg>'
const icons = [
  '<circle cx="23" cy="23" r="18" fill="currentColor"/><circle cx="23" cy="23" r="13" stroke="var(--swatch)" fill="none"/><circle cx="23" cy="23" r="9" stroke="var(--swatch)" fill="none"/><circle cx="23" cy="23" r="4" fill="var(--swatch)"/>',
  '<path fill="currentColor" d="M4 23h38a19 19 0 0 1-38 0Z"/><path d="M14 18c-6-4 5-7 0-12m9 12c-6-4 5-7 0-12m9 12c-6-4 5-7 0-12" fill="none" stroke="currentColor" stroke-width="3"/>',
  '<path fill="currentColor" d="M5 10h36v25H30v-5H16v5H5Z"/><path fill="var(--swatch)" d="M13 16h4v4h4v4h-4v4h-4v-4H9v-4h4zm16 6h4v4h-4zm5-5h4v4h-4z"/>'
]
const icon = i => `<svg aria-hidden="true" class="avatar av${i}" viewBox="0 0 46 46">${icons[i]}</svg>`
const button = (label,action,cls='primary',disabled=false) =>
  `<button class="${cls}" data-action="${action}" ${disabled?'disabled':''}>${label}</button>`
const next = (label,n) => button(label+arrow,'step-'+n)
const header = () => `<header>
  <div class="brand">FAITH ENGINE<sup>✳</sup></div>
  <div class="head-links"><span class="sample"><i></i> Fictional data</span>
    ${step<0?button('How it works ↗','help','text-btn'):button('Switch creator ↗','reset','text-btn')}
  </div></header>`

function entry() {
  const noise=['@u_26177  nice post','@mixclub  link in bio','@u_1882  follow for follow','@audios  love this!!','@u_3173  anyone home?','@u_37919  keep it up','@u_77312  first!','@u_3571  amazing work','@soundx  this is the one','@u_62828  nice post','@u_1882  follow for follow','@mixclub  link in bio','@u_7381  banger','@u_4767  follow back?','@u_83213  legend']
  return `<main class="poster">
    <div class="art">
      <div class="art-type" aria-hidden="true">FULL.</div>
      <div class="noise" aria-hidden="true">${noise.map((text,i)=>`<span style="left:${[2,36,72,17,54,6,40,73,28,58,14,47,83,4,43][i]}%;top:${[2,5,0,13,17,26,34,41,46,54,62,69,18,80,87][i]}%;transform:rotate(${(i*7)%17-8}deg)">${text}</span>`).join('')}</div>
      <div class="note"><strong>I made this<br>on a Tuesday.</strong><span>Posted by a person · 3 views</span></div>
    </div>
    <div class="pitch"><h1>The feed is full. Who’s really here?</h1>
      <p>Separate audience response from automated activity.<br class="wide"> Find your next move.</p></div>
    <section class="ticket" aria-labelledby="pick-title">
      <div class="eyebrow"><span>Creator review &nbsp;/&nbsp; ${two(people.indexOf(person)+1)}–${two(people.length)}</span>${star}</div>
      <h2 id="pick-title">Choose a creator</h2>
      <div class="people">${people.map((p,i)=>`<button data-action="person-${i}" class="person" aria-pressed="${p===person}">${icon(i)}
        <span><b>${p.name}</b><small>${p.role}</small></span><i></i></button>`).join('')}</div>
      <p class="goal">${person.goal}</p>
      <label class="check"><input id="consent" type="checkbox" ${consent?'checked':''}><span>I confirm simulated consent to review this fictional account and its replies.</span></label>
      ${button('Start review'+arrow,'start','primary full',!consent)}
    </section>
  </main>
  <div class="tapes" aria-hidden="true"><div>${'POSTED 40 TIMES TODAY &nbsp;×&nbsp; '.repeat(11)}</div><div>${'HELLO? &nbsp;×&nbsp; ANYONE HOME? &nbsp;×&nbsp; '.repeat(10)}</div></div>`
}

const bar = (label,value,max,style='')=>`<div class="bar ${style}"><div><span>${label}</span><b>${num(value)}</b></div>
  <div class="track"><div style="width:${100*value/(max||1)}%"></div></div></div>`
const summary = (s,label) => `<tr><th>${label} <small>${period(s)}</small></th><td>${s.posts}</td><td>${s.observed}</td><td>${s.removed}</td><td>${s.filtered}</td><td>${num(s.rate)}</td></tr>`
function performanceView() {
  const {prior:a,current:b,score,reason,filteredGrowth,observedGrowth,fragile}=result
  const max=Math.max(a.observedRate,b.observedRate)
  return `<section class="split">
    <div class="score panel">
      <div class="eyebrow">FAITH score &nbsp;/&nbsp; Filtered</div>
      ${score==null?`<h2 class="no-score">Building your baseline</h2><p>${reason}</p>`:
        `<div class="big-number">${num(score)}</div><p class="strong">${pct(filteredGrowth)} vs your previous rate</p>
        <p>Previous rate = 100. Your audience left ${num(b.rate)} qualifying responses per post, compared with ${num(a.rate)}.</p>`}
      <div>${button('View calculation ↗','formula','text-btn')}</div>
    </div>
    <div class="panel"><div class="eyebrow">Responses per post</div>
      <h2>${period(b)} <small>2026</small></h2>
      ${bar('Observed',b.observedRate,max,'outline')}${bar('Filtered',b.rate,max)}
      <hr><h3>${period(a)} <small>2026</small></h3>
      ${bar('Observed',a.observedRate,max,'outline')}${bar('Filtered',a.rate,max)}
    </div>
  </section>
  <div class="callout">${star}<div><b>${score==null?'Limited history':('Growth changed from '+pct(observedGrowth)+' to '+pct(filteredGrowth)+' after filtering.')}</b>
    <p>${b.removed} of ${b.observed} responses set aside this period. ${fragile?'One post changes the direction of growth. Treat this result cautiously.':'A response counts once per account per post.'}</p></div></div>`
}

const groupInfo={
  automation:['Source-marked automation','The fictional source identified service replies. These are always excluded.'],
  promotion:['Repeated promotion','A promotional phrase repeated across posts in under ten minutes. Check for coordination.'],
  prompt:['Possible fan prompt','Repeated wording could come from a fan challenge. A shared phrase alone does not establish AI use.']
}
function review() {
  const {prior,current,rules,activity}=result
  return `<p class="sub">Fictional account export · Check wording and timing. A choice applies to both periods.</p>
    <section class="groups">${current.groups.map((g,i)=>`<article class="panel">
      <div class="eyebrow">Group ${two(i+1)} &nbsp; / &nbsp; ${g.count} replies</div>
      <h3>${groupInfo[g.id][0]}</h3>
      <blockquote>“${g.example}”</blockquote>
      <p>${g.accounts} accounts · ${g.posts} posts · ${g.seconds<600?g.seconds+'s':'across the period'}<br>Previous period · ${prior.groups[i].count} replies</p>
      <p>${groupInfo[g.id][1]}</p>
      ${i===0?'<b class="locked">× &nbsp; Always set aside</b>':`<div class="switch" role="group" aria-label="${groupInfo[g.id][0]}">
        ${['keep','exclude'].map(v=>`<button aria-pressed="${rules[g.id]===v}" data-action="rule-${g.id}-${v}">${v==='keep'?'Keep':'Set aside'}</button>`).join('')}</div>`}
      </article>`).join('')}</section>
      <div class="row"><b aria-live="polite">Filtered score ${result.score==null?'pending':num(result.score)} · ${current.filtered} responses kept</b>
      ${button('Restore defaults','defaults','text-btn')}</div>
    <details class="activity" open><summary>Traffic and other signals</summary>
      <div class="traffic">${activity.map(m=>`<div class="${m.flag?'flag':''}"><span>${m.name}${m.flag?' *':''}</span><b>${num(m.current)}${m.key==='seconds'?'s':''}</b><small>Prev. ${num(m.prior)}</small></div>`).join('')}</div>
      ${activity.filter(m=>m.flag).map(m=>`<p class="warn">* ${m.reason}</p>`).join('')}
      <p>Aggregate counts cannot verify individual views. Flags leave the score and platform totals intact.</p>
    </details>`
}

function market() {
  const {prior,current,excludeGenerated,marketGrowth,unfilteredGrowth,topic,medium}=result
  const [a,b]=[prior.market,current.market],max=Math.max(a.works,b.works)
  return `<div class="row market-head"><strong>${topic} / ${medium}</strong>
    <label class="check"><input type="checkbox" id="exclude" ${excludeGenerated?'checked':''}>Exclude disclosed AI works</label></div>
    <section class="split">
      <div class="panel score"><div class="eyebrow">External trend growth</div>
        <div class="big-number growth">${pct(marketGrowth)}</div>
        <p class="strong">${a.selected} to ${b.selected} distinct works</p>
        <p>Overall change across all works was ${pct(unfilteredGrowth)}. This measures content supply in the sample. Your personal score stays separate.</p>
      </div>
      <div class="panel"><div class="eyebrow">Distinct works in this view</div>
        ${bar(period(prior),a.selected,max,'outline')}${bar(period(current),b.selected,max)}
        <hr><h3>Current sample</h3>
        <p>${b.publishers} other accounts · ${b.posts} posts · ${b.works} distinct works · ${b.posts-b.works} reposts</p>
        <p>${b.generated} disclosed as fully generated · ${b.assisted} assisted · ${b.unknown} unknown. Assisted and unknown works remain visible.</p>
      </div>
    </section>
    <div class="callout">${star}<div><b>${b.requests} accounts made requests here · ${b.allRequests} across the full discussion.</b>
    <p>Replies under generated works can be genuine. Filtering uses the supplied ${medium} disclosures, without scanning the creator’s work.</p></div></div>
    ${b.disclosure?`<details class="activity"><summary>Inspect a disclosed work</summary>
       <p>Publisher · “${escapeText(b.disclosure)}”</p>
       <p>Audience request · “${escapeText(b.reply)}”</p>
       <p>${excludeGenerated?'This work is set aside. The request remains in the full discussion.':'This work and request are in the current sample.'} Neither enters your personal score.</p>
     </details>`:''}`
}

function opportunities() {
  const {options,suggested}=result
  return `<p class="sub">${person.goal} &nbsp; Prioritise repeated requests on your own posts. Use the market to break ties.</p>
    <div class="groups options">${options.map(o=>`<article class="panel ${o.index===pick?'chosen':''}">
      <div class="eyebrow">${o.blocked?'Unavailable':o.index===suggested?'Suggested':'Alternative'}</div>
      <h3>${o.title}</h3><span>${o.partner}</span>
      ${o.blocked?`<p>${o.blocked}</p>`:`
        <blockquote>${o.own.example?'“'+o.own.example+'”':'No matching request.'}</blockquote>
        <p><b>${o.own.accounts} accounts</b> asked across ${o.own.posts} of your posts. ${o.external} requested this in the external sample.</p>
        <p>${o.caution}</p>`}
      <button data-action="pick-${o.index}" class="primary" aria-pressed="${pick===o.index}" ${o.blocked?'disabled':''}>${o.blocked?'Blocked':o.index===pick?'✓ Selected':'Choose option'}</button>
    </article>`).join('')}</div>
    <label class="check confirm"><input id="confirm" type="checkbox" ${reviewed?'checked':''} ${pick==null?'disabled':''}>I’ve checked the filters, evidence and selected opportunity with the creator.</label>`
}

function brief() {
  const {prior:a,current:b,options,excludeGenerated,marketGrowth,filteredGrowth,rules}=result
  const o=options[pick]
  return `<article class="paper">
    <div class="eyebrow"><span>FAITH Engine &nbsp;/&nbsp; ${person.name}</span><span>Fictional data</span></div>
    <h2>${o.title}</h2><h3>${o.partner}</h3>
    <p>${person.role} · ${person.format} · ${period(b)} 2026</p>
    <hr><h4>What the audience asked for</h4>
    <p>${o.own.accounts} accounts requested ${o.topic} across ${o.own.posts} posts. Overall, ${num(b.rate)} qualifying responses per post remained after review. ${filteredGrowth==null?'There is too little history to measure growth.':pct(filteredGrowth)+' compared with '+num(a.rate)+' during '+period(a)+' 2026.'}</p>
    <h4>External context</h4><p>${o.external} accounts expressed related interest in the surrounding sample. Volume of distinct works changed by ${pct(marketGrowth)} ${excludeGenerated?'without disclosed generated works':'including disclosed generated works'}. This is separate from the creator’s audience.</p>
    <h4>What to test next</h4><p><strong>${o.action}</strong> ${o.caution}</p>
    <hr><small>Supervised demo · Fictional source · First 7 days of each post · One response per account per post. Source-marked automation excluded. Promotion ${rules.promotion==='keep'?'kept':'excluded'}. Possible fan prompt ${rules.prompt==='keep'?'kept':'excluded'}. No verified human count or sales forecast.</small>
  </article>`
}

function content() {
  const locked=pick==null || !reviewed
  const screen=[performanceView,review,market,opportunities,brief][step]
  return `<main class="workspace">
    <nav aria-label="Review steps">${pages.map((p,i)=>`<button data-action="step-${i}" aria-label="${two(i+1)} ${p}" ${step===i?'aria-current="step"':''} ${i===4&&locked?'disabled':''}><span>${two(i+1)}</span> <b>${p}</b></button>`).join('')}</nav>
    <div class="page-title"><h1 tabindex="-1">${titles[step]}</h1>
      <div class="identity">${icon(people.indexOf(person))}<div><b>${person.name}</b><small>${person.format}</small></div></div></div>
    ${screen()}
    <footer>${button(step===0?'← Change case':'← '+pages[step-1],step===0?'reset':'step-'+(step-1),'text-btn')}
    ${step===4?button('Print / Save PDF ↗','print'):step===3?button('Preview brief'+arrow,'step-4','primary',locked):next(['Review signals','Explore market','See opportunities'][step],step+1)}</footer>
  </main>`
}

function draw(move=false) {
  const focusKey=document.activeElement?.dataset.action
  const focusId=document.activeElement?.id
  app.className=step<0?'landing':'inside'
  app.innerHTML=header()+(step<0?(person?entry():'<main class="loading">Opening cases…</main>'):content())
  if(move) {
    window.scrollTo(0,0)
    app.querySelector('h1')?.focus({preventScroll:true})
  } else if(focusKey || focusId) {
    const target=focusKey?app.querySelector('[data-action="'+focusKey+'"]'):document.getElementById(focusId)
    target?.focus({preventScroll:true})
  }
  notice()
}

function notice() {
  message.innerHTML=errorText?`<span>${escapeText(errorText)}</span>${button('Retry','retry','text-btn')}`:pending?'Updating…':''
  for(const control of app.querySelectorAll('main button,main input')) {
    if(control.dataset.action==='reset'||control.dataset.action?.startsWith('person-')) continue
    if(pending&&!control.disabled) {control.disabled=true;control.dataset.wait='1'}
    if(!pending&&control.dataset.wait) {control.disabled=false;delete control.dataset.wait}
  }
}
function modal(kind) {
  const {prior:a,current:b}=result||{}
  info.innerHTML=button('Close ×','close','text-btn')+(kind==='help'?
    `<h2 id="info-title">How it works</h2><p>Choose a fictional creator. Together, check which replies count, separate external AI disclosures from audience demand and pick one action to test.</p><p>FAITH compares each creator only with their own history. It uses reviewable rules on sample data. No social accounts, AI detection service or real identities are connected.</p><p>Switching creator clears your decisions. Nothing is sent to a partner.</p>`:
    `<h2 id="info-title">The calculation</h2>
    <p>100 × current filtered responses per post ÷ your earlier rate.</p>
    <div class="table-wrap"><table><thead><tr><th>2026</th><th>Posts</th><th>Seen</th><th>Out</th><th>Kept</th><th>Rate</th></tr></thead>
      <tbody>${summary(a,'Earlier')}${summary(b,'Current')}</tbody></table></div>
    <p>${result.reason||'100 × '+num(b.rate)+' ÷ '+num(a.rate)+' = '+num(result.score)+' (rounded for display).'}</p>
    <p>Two 28-day periods. Each account counts once per post in its first 7 days. Criticism counts. Duplicate records, late replies and creator replies are removed before the observed count.</p>
    <p>Fewer than 5 posts in either period or 20 earlier qualifying responses? We show counts only. This score measures change, not talent or human identity.</p>`)
  info.showModal()
}

async function request(path,body,done) {
  const seq=++sequence
  if(pending) pending.abort()
  const controller=pending=new AbortController()
  const timer=setTimeout(()=>controller.abort(),9000)
  errorText=''; notice()
  try {
    const res=await fetch(path,{signal:controller.signal,...(body?{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
    }:{})})
    const data=await res.json()
    if(seq!==sequence) return
    if(!res.ok) throw Error(data.error)
    pending=null; retry=null
    done(data)
  } catch {
    if(seq!==sequence) return
    pending=null
    retry=()=>request(path,body,done)
    errorText='Could not update. Check that the local server is running.'
    notice()
  } finally {clearTimeout(timer)}
}
function start() {
  request('/api/cases',null,list=>{people=list;person=list[0];draw(true)})
}
function analyze(changes={},opening=false) {
  if(!consent) return
  if(reviewed) {reviewed=false;draw()}
  const {promotion='exclude',prompt='keep'}=result?.rules||{}
  const body={id:person.id,consent,decisions:{promotion,prompt},excludeGenerated:result?.excludeGenerated??true,...changes}
  request('/api/analyze',body,data=>{
    result=data; reviewed=false; pick=data.suggested
    if(opening) step=0
    draw(opening)
  })
}
function clearCase(i=0) {
  sequence++; pending?.abort(); pending=null; errorText='';retry=null
  person=people[i]; consent=false; result=null; reviewed=false;pick=null;step=-1
  draw(true)
}
document.addEventListener('change',e=>{
  if(e.target.id==='consent'){
    consent=e.target.checked
    app.querySelector('[data-action="start"]').disabled=!consent
  } else if(e.target.id==='exclude') {
    e.target.checked=result.excludeGenerated
    analyze({excludeGenerated:!result.excludeGenerated})
  } else if(e.target.id==='confirm') {
    reviewed=e.target.checked
    draw()
  }
})
document.addEventListener('click',e=>{
  const action=e.target.closest('button')?.dataset.action
  if(!action) return
  const [cmd,arg,value]=action.split('-')
  if(cmd==='retry') return retry?.()
  if(cmd==='close') return info.close()
  if(cmd==='help'||cmd==='formula') return modal(cmd)
  if(cmd==='reset') return clearCase()
  if(cmd==='person' && people[+arg]!==person) return clearCase(+arg)
  if(cmd==='start') return analyze({},true)
  if(cmd==='step'){
    if(+arg===4&&(!reviewed||pick==null))return
    step=+arg;errorText='';retry=null;draw(true)
  } else if(cmd==='rule') {
    const {promotion,prompt}=result.rules
    analyze({decisions:{promotion,prompt,[arg]:value}})
  } else if(cmd==='defaults') {
    analyze({decisions:{}})
  } else if(cmd==='pick'&&!result.options[+arg].blocked){
    pick=+arg;reviewed=false;draw()
  } else if(cmd==='print'&&reviewed&&step===4) {
    window.print()
  }
})
start()
