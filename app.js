'use strict'
// Single-screen review and a read-only inspector for the most recent successful run.
const app=document.querySelector('#app')
const info=document.querySelector('#info')
const statusBox=document.querySelector('#message')
const safe=s=>String(s??'').replace(/[<>&"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const num=n=>n==null?'—':n.toLocaleString('en-US',{maximumFractionDigits:1})
const pct=n=>n==null?'—':(n>0?'+':'')+num(n)+'%'
const day=s=>new Date(s+'T00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})
const dates=p=>day(p.start)+' – '+day(p.end)+' '+p.end.slice(0,4)
const pretty=o=>safe(JSON.stringify(o,null,2))
const btn=(action,text,cls='outline',extra='')=>`<button class="${cls}" data-action="${action}" ${extra}>${text}</button>`
const inspect=(id,text='Inspect ↗')=>btn('inspect:'+id,text,'link')
const toggle=(field,label,detail,checked)=>`<label class="control"><span><strong>${label}</strong><small>${detail}</small></span>
  <input type="checkbox" role="switch" aria-label="${label}" id="${field}" ${checked?'checked':''}></label>`

let data, scenario, run=0, selected=null, approved=false, page='report', engine='integrity'
let busy=false, retry=null, testText='Când mai cântați la Cluj?', intentResult=null
const defaults={promotion:'exclude',prompt:'keep'}
async function api(url,body) {
  const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(body),signal:AbortSignal.timeout(12000)})
  const payload=await response.json()
  if(!response.ok) throw new Error(payload.error)
  return payload
}
function notice(text='',again=null) {
  retry=again
  statusBox.innerHTML=safe(text)+(retry?btn('retry','Retry','link'):'')
}
async function calculate(decisions=defaults,excludeGenerated=true,source=scenario) {
  if(busy) return
  const focus=document.activeElement?.id
  busy=true
  app.inert=true
  notice('Running six engines…')
  try {
    const next=await api('/api/analyze',{id:'demo',consent:true,decisions,excludeGenerated,scenario:source||undefined})
    if(!Array.isArray(next.debug))throw Error('Restart the updated Node server.')
    data=next
    run++
    scenario=source
    selected=data.suggested
    approved=false
    notice()
    info.close()
    draw()
  } catch(err) {
    if(data) draw()
    const msg=err.message || 'Check the local server.'
    if(info.open) info.querySelector('[role=alert]').textContent=msg
    else notice(msg,()=>calculate(decisions,excludeGenerated,source))
  } finally {
    busy=false
    app.inert=false
    if(focus) document.getElementById(focus)?.focus({preventScroll:true})
  }
}

function report() {
  const {prior:a,current:b,reason,rules,excludeGenerated,advice}=data
  const potentialTrace=data.debug.find(t=>t.id==='potential').outputs
  const attributes=[
    ['ENG','Engagement','Reviewed responses per post, scaled to 20.'],
    ['RET','Retention','Returning audience rate.'],
    ['QLT','Quality','Share of observed responses kept after review.'],
    ['EVD','Evidence','Coverage of the minimum sample requirements.'],
    ['STA','Stability','Resistance to one-post changes in growth direction.']
  ]
  const group=id=>b.groups.find(g=>g.id===id)
  const flags=data.activity.filter(m=>m.flag)
  const m=b.market
  return `<div class="grid">
    <article class="card score potential-card" aria-label="Creator potential rating and performance attributes">
      <div class="line"><h2>Creator potential</h2><span class="card-meta">1–99 rating</span></div>
      <div class="metric"><strong>${data.creator.potential==null?'—':data.creator.potential}</strong>
        <span>Potential<small>50 = unchanged · 99 = capped growth</small></span></div>
      <p>${safe(reason)||'Based on reviewed responses per post across the two periods. Not a forecast.'}</p>
      <dl class="rating-grid">
        ${attributes.map(([code,label,description])=>`<div title="${description}" aria-label="${code}: ${label}">
          <dt>${code}<span>${label}</span></dt><dd>${data.creator.ratings[code]??'—'}</dd>
        </div>`).join('')}
      </dl>
      ${potentialTrace.fragile?'<p class="potential-caution">Caution: removing one post changes the direction of growth.</p>':''}
      <div class="line label"><span>How the index is calculated</span>${inspect('potential','View calculation ↗')}</div>
    </article>
    <article class="card">
      <div class="line"><h2>Review filters</h2>${btn('restore','Restore defaults','link')}</div>
      <p>${num(b.filtered)} of ${num(b.observed)} responses kept. ${group('automation').count} service replies always excluded.</p>
      ${toggle('promotion','Set aside repeated ads',group('promotion').count+' replies · '+group('promotion').posts+' posts',rules.promotion==='exclude')}
      ${toggle('prompt','Set aside shared phrases',group('prompt').count+' possible fan prompts',rules.prompt==='exclude')}
      ${toggle('generated','Hide disclosed AI works','External trend only · '+num(m.generated)+' works',excludeGenerated)}
      <details><summary>Review examples</summary>${b.groups.map((g,i)=>`<p><b>${['Source automation','Repeated ads','Shared phrases'][i]}</b><br>
        ${g.count?safe(g.example)+'<br>'+g.accounts+' accounts · '+g.posts+' posts · '+g.seconds+'s':'No matches.'}</p>`).join('')}
        <p>Shared wording can come from real fans. Decisions apply to both periods.</p>
        ${inspect('integrity','Review calculation ↗')}</details>
    </article>
  </div>
  <div class="grid secondary">
    <article class="card">
      <div class="line"><h2>External trend</h2>${inspect('market')}</div>
      <div class="side-value">${pct(data.marketGrowth)} <span>${a.market.selected} → ${m.selected} works</span></div>
      <p>${num(m.posts)} posts · ${num(m.works)} distinct works · ${num(m.excluded)} excluded. Personal score unaffected.</p>
      <details><summary>Where the trend comes from</summary>
        <p>${m.generated} disclosed as generated, ${m.assisted} assisted, ${m.documented} documented and ${m.unknown} unknown. All works changed by ${pct(data.unfilteredGrowth)}.</p>
        <p>${m.requests} requesting accounts in this view · ${m.allRequests} in the full discussion.</p>
        ${m.disclosure?`<p>Publisher · “${safe(m.disclosure)}”</p>`:''}
        ${m.reply?`<p>Audience · “${safe(m.reply)}”</p>`:''}
      </details>
    </article>
    <article class="card">
      <div class="line"><h2>Traffic</h2>${inspect('traffic')}</div>
      <div class="side-value warn">${flags.length} <span>signals to review</span></div>
      <p>${safe(flags.map(m=>m.name).join(' · ')||'No thresholds crossed')}. Traffic flags never remove views.</p>
      <details><summary>Compare traffic</summary>
        <table><thead><tr><th>Metric</th><th>Earlier</th><th>Current</th></tr></thead><tbody>
          ${data.activity.map(m=>`<tr class="${m.flag?'warn':''}"><th>${m.name}${m.flag?' *':''}</th><td>${num(m.prior)}</td><td>${num(m.current)}</td></tr>`).join('')}
        </tbody></table>
        ${flags.map(m=>'<p>* '+safe(m.reason)+'</p>').join('')}
        <p>Watch time is in seconds. A dash means unavailable.</p>
      </details>
    </article>
  </div>
  <article class="card action">
    <div class="line"><h2>Next step</h2>${inspect('faith','Why this suggestion? ↗')}</div>
    <h3>${safe(advice.title)}</h3><p>${safe(advice.rationale)} ${safe(advice.caution)}</p>
    <p>${safe(advice.next)}</p>
    <div class="tools">${btn('options','Review opportunities →','primary')}${inspect('matching','Matching details ↗')}</div>
  </article>`
}

const engineSummaries=()=>({
  integrity:num(data.current.filtered)+' kept',
  traffic:data.activity.filter(a=>a.flag).length+' flagged',
  market:num(data.current.market.selected)+' works',
  potential:'Index '+num(data.score),
  matching:data.suggested==null?'No suggestion':safe(data.options[data.suggested].topic),
  faith:safe(data.advice.quality)
})
function probe() {
  return `<form id="probe"><label for="sentence">Test a fictional comment</label>
    <div class="tools"><input type="text" id="sentence" value="${safe(testText)}" required maxlength="500">
      <button class="primary" type="submit">Classify</button></div>
    <small>English or Romanian. Tests request intent only. Your report stays unchanged.</small>
    <div id="probeResult" role="status">${modelResult()}</div></form>`
}
function modelResult(){
  const m=intentResult
  return !m?'':`<p><b>${safe(m.label)}</b> · ${safe(m.reason)}</p><p>Known terms · ${safe(m.features.join(', ')||'None')}<br>
    Log odds ${m.logOdds.toFixed(3)} → request score ${m.score.toFixed(3)} (uncalibrated)</p>`
}
function debugPanel(){
  const t=data.debug.find(t=>t.id===engine)
  const badges=engineSummaries()
  return `<div class="console"><aside>
    ${data.debug.map((m,i)=>btn('inspect:'+m.id,`<span>0${i+1} &nbsp; ${safe(m.name)}</span><small>${badges[m.id]}</small>`,'engine',engine===m.id?'aria-current="true"':'')).join('')}
    ${btn('save','Save trace ↓','outline')}
    </aside>
    <article class="card trace"><div class="line"><h2>${safe(t.name)}</h2><span class="label">Run ${run} / 06 engines</span></div>
    ${engine==='matching'?probe():''}
    <h4>Inputs</h4><pre>${pretty(t.inputs)}</pre>
    <h4>Calculations</h4><ol>${t.steps.map(s=>'<li>'+safe(s)+'</li>').join('')}</ol>
    <h4>Outputs</h4><pre>${pretty(t.outputs)}</pre></article></div>`
}

function draw(){
  if(!data) return
  const debug=page==='debug'
  app.innerHTML=`<header><div class="wrap bar">
    <strong class="logo">FAITH <span>ENGINE</span></strong>
    <nav aria-label="Workspace">${btn('report','Report','tab',!debug?'aria-current="page"':'')}
      ${btn('debug','Debug console','tab',debug?'aria-current="page"':'')}</nav>
    <div class="source"><span class="dot"></span>${scenario?'Custom fictional data':'Fictional data'}</div>
    </div></header>
    <main class="wrap"><div class="top"><div>
      <h1 tabindex="-1">${debug?'Debug console':'Audience review'}</h1>
      <p>${safe(data.topic)} · ${dates(data.prior)} vs ${dates(data.current)}</p></div>
      <div class="tools">${btn('input','Data','outline')}${btn('run','Run again ↻','primary')}</div>
    </div>${debug?debugPanel():report()}
    <footer>Run ${run} · Supervised prototype · No live accounts · No AI authorship verdict</footer></main>`
}
function openDialog(markup){
  info.innerHTML=btn('close','Close ×','link close')+markup+'<p class="error" role="alert"></p>'
  if(!info.open)info.showModal()
  info.scrollTop=0
}
function showInput(){
  openDialog(`<h2 id="info-title">Scenario data</h2>
    <p>One fictional event log, two 28-day periods. Each post has a seven-day reply window.</p>
    <p>Edit the JSON template to change posts, replies, traffic, external works or opportunities. Use synthetic data only. The local server discards it after each request.</p>
    <a class="link" href="/api/template" download="faith-scenario.json">Download template ↓</a>
    <form id="load"><label for="file">Load fictional JSON · up to 1 MiB</label>
      <input id="file" type="file" accept=".json,application/json" required>
      <label class="agree"><input id="fiction" type="checkbox" required> I confirm this file contains only fictional test data.</label>
      <div class="tools"><button class="primary" type="submit">Run file</button>${btn('reset','Use built-in sample','outline','type="button"')}</div>
    </form>`)
}
function optionsDialog(){
  openDialog(`<h2 id="info-title">Choose an opportunity</h2>
    <p>${safe(data.advice.rationale)} Counts below reflect your current filters.</p>
    ${data.options.map(o=>`<label class="option"><input type="radio" name="offer" value="${o.index}"
      ${o.index===selected?'checked':''} ${o.blocked?'disabled':''}>
      <span><b>${safe(o.title)}</b> ${o.index===data.suggested?' · Suggested':''}
      <small>${safe(o.partner)}</small>
      ${o.blocked?'Blocked · '+safe(o.blocked):
        num(o.own.accounts)+' own accounts on '+o.own.posts+' posts · '+o.external+' external<br>'+
        (o.own.example?'“'+safe(o.own.example)+'”<br>':'')+safe(o.caution)}
      </span></label>`).join('') || '<p>No offers in this file.</p>'}
    <label class="agree"><input type="checkbox" id="approved" ${approved?'checked':''} ${selected==null?'disabled':''}>
    I reviewed the filters and selected offer.</label>
    ${btn('brief','Preview brief →','primary',!approved?'disabled':'')}`)
}
function brief(){
  const o=data.options[selected]
  if(!approved||!o||o.blocked)return
  const {prior:a,current:b,rules}=data
  openDialog(`<article class="paper">
    <div class="label">FAITH ENGINE / Fictional data / Run ${run}</div>
    <h2 id="info-title">${safe(o.title)}</h2>
    <p>${safe(o.partner)} · ${dates(b)}</p>
    <h4>Audience evidence</h4>
    <p>${o.own.accounts} accounts asked about ${safe(o.topic)} on ${o.own.posts} posts. ${safe(data.advice.strength)}
    ${num(b.rate)} reviewed responses per post, compared with ${num(a.rate)} in ${dates(a)}.</p>
    <h4>External context</h4>
    <p>${o.external} external accounts expressed interest. ${safe(data.advice.context)}
    Disclosed generated works ${data.excludeGenerated?'excluded':'included'}.</p>
    <h4>Experiment</h4><p><strong>${safe(o.action)}</strong> ${safe(o.caution)} ${safe(data.advice.caution)}</p>
    <small>First 7 days · One response per account and post · Service replies excluded · Repeated ads ${rules.promotion==='keep'?'included':'excluded'} · Shared phrases ${rules.prompt==='keep'?'included':'excluded'}. No verified human count or sales forecast.</small>
    </article>
    <div class="tools">${btn('options','← Options')}${btn('print','Print / Save PDF','primary')}</div>`)
}
function saveTrace(){
  const payload={run,fictional:true,engines:data.debug}
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}))
  link.download='faith-run-'+run+'.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
document.addEventListener('click',e=>{
  const action=e.target.closest('button')?.dataset.action
  if(!action||busy)return
  const [cmd,arg]=action.split(':')
  const {promotion,prompt}=data?.rules||defaults
  if(cmd==='retry')return retry?.()
  if(cmd==='close')return info.close()
  if(cmd==='input')return showInput()
  if(cmd==='reset')return calculate(defaults,true,null)
  if(cmd==='restore')return calculate()
  if(cmd==='run')return calculate({promotion,prompt},data.excludeGenerated)
  if(cmd==='options')return optionsDialog()
  if(cmd==='brief')return brief()
  if(cmd==='print'&&approved&&info.querySelector('.paper'))return window.print()
  if(cmd==='save')return saveTrace()
  if(cmd==='inspect')engine=arg
  page=cmd==='report'?'report':'debug'
  draw()
  window.scrollTo(0,0)
  app.querySelector('h1').focus({preventScroll:true})
})
document.addEventListener('change',e=>{
  const el=e.target
  if(el.name==='offer'){
    selected=Number(el.value)
    approved=false
    const box=document.querySelector('#approved')
    box.checked=box.disabled=false
    info.querySelector('[data-action="brief"]').disabled=true
  }else if(el.id==='approved'){
    approved=el.checked
    info.querySelector('[data-action="brief"]').disabled=!approved
  }else if(['promotion','prompt','generated'].includes(el.id)){
    const {promotion,prompt}=data.rules
    const rules={promotion,prompt}
    if(el.id!=='generated')rules[el.id]=el.checked?'exclude':'keep'
    calculate(rules,el.id==='generated'?el.checked:data.excludeGenerated)
  }
})
document.addEventListener('submit',async e=>{
  e.preventDefault()
  const form=e.target
  if(busy)return
  if(form.id==='load'){
    const file=form.querySelector('#file').files[0]
    const warning=form.querySelector('#fiction')
    if(!warning.checked||!file)return
    const alert=info.querySelector('[role=alert]')
    if(file.size>1048576){alert.textContent='File exceeds 1 MiB.';return}
    const submit=form.querySelector('button')
    submit.disabled=true
    try {
      const parsed=JSON.parse(await file.text())
      if(!form.isConnected||!info.open)return
      if(parsed?.fictional!==true){alert.textContent='Use the fictional template.';return}
      await calculate(defaults,true,parsed)
    } catch {alert.textContent='Could not read the file. Check the JSON syntax.'}
    finally{submit.disabled=false}
  }
  if(form.id==='probe'){
    const text=form.querySelector('#sentence').value.trim()
    const out=form.querySelector('#probeResult')
    const submit=form.querySelector('button')
    submit.disabled=true
    out.textContent='Classifying…'
    try {
      const result=await api('/api/intent',{fictional:true,text})
      if(!form.isConnected||form.querySelector('#sentence').value.trim()!==text)return
      testText=text
      intentResult=result
      out.innerHTML=modelResult()
    } catch(err){out.textContent=err.message}
    finally{submit.disabled=false}
  }
})
document.addEventListener('input',e=>{
  if(e.target.id==='sentence'){
    document.querySelector('#probeResult').textContent=''
    intentResult=null
    testText=e.target.value
  }
})
calculate()
