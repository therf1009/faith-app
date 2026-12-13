// Run only with a trusted checkout or a trusted extracted FAITH project.
// Start two isolated browser contexts. Use temporary sign-ins only on loopback.
import assert from 'node:assert/strict'
import { mkdirSync,readFileSync } from 'node:fs'
import { dirname,join,resolve } from 'node:path'
import { fileURLToPath,pathToFileURL } from 'node:url'

const [widthArg='1366',heightArg='850',path,mode='off'] = process.argv.slice(2)
if (!['off','on'].includes(mode)) throw new Error('Use off or on for WebGL.')
const width=Number(widthArg),height=Number(heightArg)
if (![width,height].every(x=>Number.isSafeInteger(x)&&x>=300&&x<=4096)) throw new Error('Supply viewport dimensions in pixels.')
const base=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const root=path && path!=='-' ? resolve(path) : base
const { pairedWalkthrough } = await import(pathToFileURL(join(root,'islands','walkthrough.mjs')).href)
const driver=process.env.FAITH_PLAYWRIGHT_PATH
const {chromium}=await import(driver?pathToFileURL(resolve(driver)).href:'playwright')
const folder=join(base,'artifacts','browser','studio-'+width+'-'+height+(root!==base?'-package':'')+(mode==='on'?'-gl':''))
mkdirSync(folder,{recursive:true})
const {server,pair}=await pairedWalkthrough()
let browser
try {
  await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok))
  const url='http://127.0.0.1:'+server.address().port
  browser=await chromium.launch({channel:process.env.FAITH_BROWSER_CHANNEL || 'chrome',headless:true,args:mode==='off'?['--disable-webgl']:[]})
  const issues=[],uploads=[]
  async function newPage() {
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
    page.setDefaultTimeout(15000)
    page.on('pageerror',err=>issues.push(err.message))
    await page.route('**/*',route=>{
      const req=route.request()
      if (new URL(req.url()).origin!==url) {
        issues.push('Unexpected nonlocal request')
        return route.abort()
      }
      if (req.method()==='POST' && req.url()===url+'/api/studio') {
        const input=req.postDataJSON()
        if (input.action==='import') uploads.push(input)
      }
      return route.continue()
    })
    return page
  }
  async function login(person) {
    const page=await newPage()
    await page.goto(url+'/#signin')
    await page.locator('#email').fill(person.email)
    await page.locator('#password').fill(person.password)
    await page.locator('#auth button[type=submit]').click()
    await page.locator('[data-do="space:visibility"]').waitFor()
    return page
  }
  const [a,b]=await Promise.all(pair.map(login))
  const body=p=>p.locator('#view').innerText()
  const read=async(p,path)=>{
    const response=await p.request.get(url+'/api/'+path)
    assert.equal(response.status(),200,path)
    return response.json()
  }
  const check=async(p,name)=>{
    await p.evaluate(()=>document.fonts.ready)
    await p.waitForTimeout(140)
    const overflow=await p.evaluate(()=>{
      const nodes=Array.from(document.querySelectorAll('h1,h2,h3,p,label,button,a,main'))
      return [document.documentElement.scrollWidth>innerWidth,...nodes.filter(n=>
        n.clientWidth>3 && n.scrollWidth>n.clientWidth+4 && !n.classList.contains('sr') &&
        getComputedStyle(n).overflowX!=='auto').map(n=>n.tagName+'.'+n.className)]
    })
    if (overflow[0] || overflow.length>1) issues.push({name,overflow})
    assert.doesNotMatch(await p.locator('#view').innerText(),/\b(NaN|Infinity|undefined)\b/)
    await p.screenshot({path:join(folder,name+'.png')})
  }
  const click=(page,selector)=>page.locator(selector).first().click()
  const wait=(page,selector)=>page.locator(selector).first().waitFor({state:'visible'})
  const visit=async(page,route)=>{await page.goto(url+'/#'+route);await page.waitForTimeout(150)}
  // A browser click can silently scroll to a buried link. Check its
  // position and hit target before moving focus or scrolling the page.
  const checkEntry=async page=>{
    const link=page.locator('[data-key=open-tools]')
    assert.equal(await link.count(),1)
    if(width<320 || height<720) return
    await page.evaluate(()=>document.fonts.ready)
    const visible=await link.evaluate(el=>{
      const {top,right,bottom,left}=el.getBoundingClientRect()
      return top>=0 && bottom<=innerHeight && left>=0 && right<=innerWidth &&
        el.contains(document.elementFromPoint((left+right)/2,(top+bottom)/2))
    })
    assert.ok(visible,'Creator tools must be visible and clickable without scrolling')
  }
  await check(a,'owner')
  await checkEntry(a)
  await checkEntry(b)
  assert.equal((await read(a,'studio')).kind,'artist')
  assert.equal((await read(b,'studio')).kind,'brand')
  assert.equal((await read(a,'collab')).matches.length,1)
  assert.equal((await read(b,'collab')).partnerships.length,0)

  // Compare exact values with the API, including opposing changes in two groups.
  const studio=await read(a,'studio')
  const art=studio.report.topics.find(t=>t.name==='Art')
  assert.deepEqual([art.potential,art.scout,art.comparison.coveredViews],[67.8,64.4,1340])
  await a.locator('[data-key=open-tools]').press('Enter')
  await wait(a,'#topic-title')
  assert.equal(await a.locator('#topic-title').textContent(),'Art')
  assert.deepEqual(await a.locator('.gauge b').allTextContents(),['67.8','64.4'])
  for (const value of ['+120','−40','+80','1,420','1,340 of 1,500','Leaving one out']) assert.ok((await body(a)).includes(value),value)
  await check(a,'art')
  await a.locator('.gauges').scrollIntoViewIfNeeded()
  await check(a,'loyalty')
  await click(a,'[data-key="topic-1"]')
  assert.equal(await a.locator('#topic-title').textContent(),'Music')
  assert.match(await body(a),/−20%/)
  assert.match(await body(a),/Unknown does not mean zero/)
  await check(a,'music')
  await click(a,'[data-key=tool-settings]')
  await wait(a,'[data-tools=settings]')
  await check(a,'settings')

  // Leave the notice unread, return through My space and dismiss it once.
  await click(a,'[data-key=tool-island]')
  await click(a,'[data-do="tools:send:prepare"]')
  await wait(a,'.genre-path')
  assert.equal((await read(a,'workspace')).islandUnread,true)
  assert.deepEqual(await a.locator('.genre-path li').allTextContents(),['Printmaker','Illustration','Art'])
  await check(a,'prepared')
  await visit(a,'me')
  await wait(a,'.ready-note')
  await checkEntry(a)
  await click(a,'[data-key=open-tools]')
  await wait(a,'.genre-path')
  await click(a,'[data-do="tools:send:dismiss"]')
  await a.locator('[data-do="tools:send:dismiss"]').waitFor({state:'hidden'})
  assert.equal((await read(a,'workspace')).islandUnread,false)

  // Invite a brand. No participant can send a message until the brand accepts.
  await click(b,'[data-key=open-tools]')
  await wait(b,'[data-do="tools:dialog:evidence"]')
  assert.doesNotMatch(await body(b),/\bScout\b/)
  await click(a,'[data-key=tool-collab]')
  const invite='.matches [data-do^="tools:dialog:invite:"]'
  await wait(a,invite)
  await check(a,'match')
  await click(a,invite)
  await a.locator('#unit').selectOption('attendees')
  const submit=(page,name)=>click(page,'form[data-tools='+name+'] button[type=submit]')
  await submit(a,'invite')
  await wait(a,'.is-pending')
  assert.equal(await a.locator('[data-tools=message]').count(),0)
  await click(b,'[data-key=tool-collab]')
  await wait(b,'.is-pending')
  await check(b,'invited')
  await click(b,'[data-do^="tools:link:accept:"]')
  await wait(b,'.is-active')
  const refresh=(page)=>click(page,'[data-do="tools:refresh"]')
  await refresh(a)
  await wait(a,'.is-active')
  const note='Shall we compare attendance after the show?'
  await a.locator('[data-tools=message] textarea').fill(note)
  await submit(a,'message')
  await wait(a,'.messages li')
  await refresh(b)
  await wait(b,'.messages li')
  assert.ok((await body(b)).includes(note))
  await check(b,'message')

  // Two independent decisions can agree even if the outcomes differ.
  async function review(page,after) {
    await click(page,'[data-do^="tools:dialog:review:"]')
    if(page===a) {
      await page.locator('#r-before').fill('1,5')
      await page.locator('#r-after').fill('16')
      await page.locator('[name=decision][value=renew]').check()
      await page.locator('[name=sure]').check()
      await submit(page,'review')
      await wait(page,'[data-tools=review] .problem:not(:empty)')
      assert.equal((await read(page,'collab')).partnerships[0].mine,null)
    }
    await page.locator('#r-before').fill('10')
    await page.locator('#r-after').fill(after)
    await page.locator('[name=decision][value=renew]').check()
    await page.locator('[name=sure]').check()
    await submit(page,'review')
  }
  await review(a,'16')
  await wait(a,'.is-review')
  await refresh(b)
  await wait(b,'.is-review')
  await review(b,'8')
  await wait(b,'.is-renewed')
  await refresh(a)
  await wait(a,'.is-renewed')
  for (const p of [a,b]) {
    const results=await p.locator('.outcomes').innerText()
    assert.match(results,/\+6/)
    assert.match(results,/−2/)
    assert.match(await body(p),/rose for one partner and fell for the other/)
  }
  await a.locator('.outcomes').scrollIntoViewIfNeeded()
  await check(a,'renewal')

  // Reject malformed totals before sending. Reduce a real-format fictional file locally.
  await click(a,'[data-key=tool-topics]')
  await wait(a,'#topic-title')
  await click(a,'[data-do="tools:dialog:evidence"]')
  await a.locator('details').filter({has:a.locator('form[data-tools=import]')}).locator('summary').click()
  const file=a.locator('form[data-tools=import] [name=evidence]')
  await a.locator('form[data-tools=import] [name=complete]').check()
  const pathToPosts=join(root,'islands','public','topic-example.json')
  const fixture=JSON.parse(readFileSync(pathToPosts,'utf8'))
  assert.ok(fixture.posts.length>0)
  const invalid=await read(a,'studio/example')
  invalid.topics[0].current.views=[{text:'Keep this local'}]
  await file.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(invalid))})
  await submit(a,'import')
  await wait(a,'[data-tools=import] .problem:not(:empty)')
  assert.equal(uploads.length,0,'A malformed count must not leave the browser')
  await file.setInputFiles(pathToPosts)
  await submit(a,'import')
  await a.locator('#info').waitFor({state:'hidden'})
  await wait(a,'.gauges')
  assert.equal(uploads.length,1)
  assert.deepEqual(Object.keys(uploads[0].evidence).sort(),['fictional','start','topics'])
  assert.doesNotMatch(JSON.stringify(uploads),/"(text|author|replies|actor|handle|id)"\s*:/)
  assert.equal(uploads[0].evidence.fictional,true)
  const topic=(await read(a,'studio')).report.topics.find(t=>t.name==='Art')
  assert.deepEqual([topic.potential,topic.scout,topic.viewerLoyalty],[71.3,70.6,null])
  await click(a,'[data-key=topic-0]')
  assert.equal(await a.locator('#topic-title').textContent(),'Art')
  assert.deepEqual(await a.locator('.gauge b').allTextContents(),['71.3','70.6'])
  await check(a,'imported')

  // Closing a renewed relationship should preserve both original decisions.
  await click(a,'[data-key=tool-collab]')
  await wait(a,'.is-renewed')
  await click(a,'[data-do^="tools:dialog:end:"]')
  await submit(a,'end')
  await wait(a,'.is-ended')
  assert.doesNotMatch(await body(a),/did not both choose/)
  assert.equal(await a.locator('[data-tools=message]').count(),0)
  await visit(a,'me')
  await click(a,'[data-do="space:visibility"]')
  await click(a,'[data-space=visibility] button[type=submit]')
  await a.locator('#info').waitFor({state:'hidden'})
  assert.equal((await read(a,'workspace')).listed,false)
  assert.equal((await read(b,'collab')).partnerships.length,0)
  // Simulate a connection failure just after removal. Old messages must not reappear.
  await a.route('**/api/studio',route=>route.abort())
  await visit(a,'studio/collab')
  await wait(a,'.tool-error')
  assert.equal(await a.locator('.messages li, .outcomes').count(),0)
  assert.ok(!(await body(a)).includes(note))
  // The other side also cannot confirm continued access when offline.
  await b.route('**/api/studio',route=>route.abort())
  await refresh(b)
  await wait(b,'.tool-error')
  assert.equal(await b.locator('.messages li, .outcomes').count(),0)
  assert.ok(!(await body(b)).includes(note))
  await b.unroute('**/api/studio')
  await refresh(b)
  await b.locator('.tool-error').waitFor({state:'hidden'})
  assert.equal(await b.locator('.messages li, .outcomes').count(),0)

  // A new creator gets the same tools without any preconfigured account.
  const c=await newPage()
  await visit(c,'create')
  await c.locator('#email').fill('creator@example.invalid')
  await c.locator('#password').fill('A temporary demo profile')
  await click(c,'label:has([value="creator"])')
  await click(c,'#auth [type=submit]')
  await wait(c,'[data-space=setup]')
  assert.equal((await read(c,'workspace')).consentedAt,null)
  await c.locator('#own-name').fill('Sample print studio')
  await c.locator('#own-craft').fill('Printmaker')
  await c.locator('[name=consent]').check()
  await click(c,'[data-space=setup] button[type=submit]')
  await click(c,'[data-do="space:add"]')
  await c.locator('#own-platform').fill('YouTube')
  await c.locator('#own-handle').fill('@example_studio')
  await c.locator('#own-format').fill('Shorts')
  await c.locator('#own-genres').fill('Printmaking, Design')
  await click(c,'[data-space=add] button[type=submit]')
  await wait(c,'[data-do="space:activity"]')
  await click(c,'[data-key=open-tools]')
  await click(c,'[data-do="tools:dialog:evidence"]')
  await submit(c,'example')
  await wait(c,'#topic-title')
  assert.deepEqual(await c.locator('.gauge b').allTextContents(),['67.8'])
  await click(c,'[data-key=tool-settings]')
  assert.equal(await c.locator('[data-key=collab]').isDisabled(),true)
  await c.locator('[data-key=kind-artist]').check()
  await c.locator('#interests').fill('Illustration')
  await Promise.all([c.waitForResponse(r=>r.url()===url+'/api/studio'&&r.request().method()==='POST'&&r.ok()),submit(c,'settings')])
  await click(c,'[data-key=tool-topics]')
  await wait(c,'.gauge:nth-child(2)')
  assert.deepEqual(await c.locator('.gauge b').allTextContents(),['67.8','64.4'])
  assert.equal((await read(c,'workspace')).listed,false)
  assert.equal((await read(c,'studio')).collab,false)
  await check(c,'unlisted')

  // Listing alone must never opt someone into matching.
  await visit(c,'me')
  await click(c,'[data-do="space:visibility"]')
  await click(c,'[data-space=visibility] button[type=submit]')
  await c.locator('#info').waitFor({state:'hidden'})
  assert.equal((await read(c,'workspace')).listed,true)
  assert.equal((await read(c,'studio')).collab,false)
  await visit(c,'studio/settings')
  await c.locator('[data-key=collab]').check()
  await Promise.all([c.waitForResponse(r=>r.url()===url+'/api/studio'&&r.request().method()==='POST'&&r.ok()),submit(c,'settings')])
  await click(c,'[data-key=tool-collab]')
  await wait(c,invite)
  assert.ok((await read(c,'collab')).matches.some(m=>m.kind==='brand'&&m.topic==='Art'))
  await click(c,'[data-key=tool-settings]')
  await c.locator('[data-key=collab]').uncheck()
  await submit(c,'settings')
  await submit(c,'stop')
  await c.locator('#info').waitFor({state:'hidden'})
  assert.equal((await read(c,'studio')).collab,false)
  assert.equal((await read(c,'workspace')).listed,true)
  assert.deepEqual(issues,[])
  console.log('PASS creator journey with two isolated logins and a new creator at '+width+'×'+height+', WebGL '+mode)
} finally {
  await browser?.close()
  await new Promise(done=>{server.close(done);server.closeAllConnections()})
}
