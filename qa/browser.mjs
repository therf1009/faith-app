// Optional manual Chrome regression run. Requires a local Playwright JS
// installation, never a package install by the app. No external pages.
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createApp } from '../islands/server.mjs'
import { openStorage } from '../islands/storage.mjs'
import { providerStatus } from '../islands/providers.mjs'

const [task='all',w='1366',h='850',webgl='off',demoDir] = process.argv.slice(2)
const width=Number(w),height=Number(h)
const checks=['me','local','disclosure','looks','edit','discovery','forum','following','analysis','arrival','charts','walkthrough']
if(![...checks,'all'].includes(task) || !['off','on','motion'].includes(webgl) ||
  ![width,height].every(x=>Number.isSafeInteger(x)&&x>=300&&x<=4096)) {
  throw new Error('Use node qa/browser.mjs [all|'+checks.join('|')+'] [width] [height] [off|on|motion]')
}
if (demoDir && task!=='walkthrough') throw Error('A trusted extracted demo path is only valid for walkthrough.')
const {walkthrough}=await import(demoDir ? pathToFileURL(resolve(demoDir,'islands','walkthrough.mjs')).href :
  '../islands/walkthrough.mjs')
const runtime = process.env.FAITH_PLAYWRIGHT_PATH
const { chromium } = await import(runtime ? pathToFileURL(resolve(runtime)).href : 'playwright')
const browser = await chromium.launch({
  channel:process.env.FAITH_BROWSER_CHANNEL || 'chrome',
  headless:true, args:webgl==='off'?['--disable-webgl']:[],
})

function populate(dir){
  const db=openStorage({dir})
  const names=['Ada','Ema','Lili','Luca','Nicola','Ofelia','Tania','Ion','Mara','Sanda','Cezar','Clara','Matei','Anca']
  const crafts=['Printmaker','Musician','Ceramic artist','Gamer','Baker','Skater']
  try{
    for(let i=0;i<38;i++){
      const {id}=db.addUser('demo'+i+'@example.test','!fixture')
      const craft=crafts[i%crafts.length]
      db.workspace.update(id,{revision:0,action:'setup',name:names[i%names.length]+' Studio '+(i+1),craft,consent:true})
      db.workspace.update(id,{revision:1,action:'add',handle:'@studio'+i,format:'Shorts',platform:['Instagram','YouTube','TikTok','Threads'][i%4],distribution:'organic',genres:[craft,'Local']})
      db.workspace.update(id,{revision:2,action:'visibility',listed:true})
    }
  }finally{ db.close() }
}

async function run(mode){
  const dir=mkdtempSync(join(tmpdir(),'faith-browser-'))
  const folder=join('artifacts','browser',[demoDir?'package':mode,width,height,webgl].join('-'))
  mkdirSync(folder,{recursive:true})
  const issues=[]
  let server, page
  try{
    if(mode==='discovery') populate(dir)
    server=mode==='walkthrough' ? walkthrough() : createApp({
      dataDir:dir, cost:{N:1024}, fictionalOnly:!['analysis','charts'].includes(mode),providers:providerStatus({}),
    })
    await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok))
    const url='http://127.0.0.1:'+server.address().port
    page=await browser.newPage({viewport:{width,height},reducedMotion:webgl==='motion'?'no-preference':'reduce'})
    page.setDefaultTimeout(webgl==='off'?18000:65000)
    page.on('pageerror',e=>issues.push(e.message))
    page.on('response',res=>{
      if(res.status()===404 && res.request().resourceType()!=='fetch') issues.push('Missing asset '+res.url().slice(url.length))
    })
    await page.route('**/*',route=>{
      if(new URL(route.request().url()).origin===url) return route.continue()
      issues.push('Unexpected request outside the local app')
      return route.abort()
    })
    const snap=async name=>{
      await page.evaluate(()=>document.fonts.ready)
      await page.waitForTimeout(webgl==='off'?180:600)
      await page.screenshot({path:join(folder,name+'.png')})
      const overflow=await page.evaluate(()=>{
        const nodes=[...document.querySelectorAll('h1,h2,.step,.chip,button,.main,.field-row,p')]
        return {
          page:document.documentElement.scrollWidth>innerWidth,
          elements:nodes.filter(el=>el.offsetWidth>2 && el.scrollWidth>el.clientWidth+4 && !el.classList.contains('sr'))
            .slice(0,6).map(el=>el.tagName+'.'+el.className),
        }
      })
      if(overflow.page || overflow.elements.length) issues.push({mode,name,overflow})
    }
    const click=selector=>page.locator(selector).first().click()
    const fill=(selector,text)=>page.locator(selector).first().fill(text)
    const wait=selector=>page.locator(selector).first().waitFor({state:'visible'})
    const visit=async hash=>{await page.goto(url+'#'+hash);await page.waitForTimeout(140)}
    const register=async(creator=false)=>{
      await page.goto(url+'#create')
      await wait('#email')
      await fill('#email','designer@example.test')
      await fill('#password','a new fictional account')
      if(creator) await click('label:has([value="creator"])')
      await snap('create')
      await click('#auth [type=submit]')
      await wait('#bar .me')
      await page.waitForFunction(()=>!['start','loading','create'].includes(document.body.dataset.stage))
    }
    const check = (await import('./'+mode+'.mjs')).default
    await check({page,url,register,click,fill,wait,visit,snap,assert,folder,webgl})
    assert.deepEqual(issues,[])
    console.log(`PASS ${mode} at ${width}×${height} · ${folder}`)
  }catch(error){
    await page?.screenshot({path:join(folder,'failure.png'),timeout:6000}).catch(()=>{})
    throw error
  }finally{
    await page?.close()
    if(server?.listening) await new Promise(done=>{server.close(done);server.closeAllConnections()})
    rmSync(dir,{recursive:true,force:true,maxRetries:5})
  }
}

try{
  for(const name of task==='all'?checks:[task]) await run(name)
}finally{ await browser.close() }
