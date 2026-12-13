// Run only on a trusted, freshly extracted FAITH demo built from the project.
// No data directory, configuration, Git or browser dependency is required.
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'

if (process.argv.length!==3) throw Error('Use node qa/verify-demo.mjs <extracted FAITH-Demo folder>')
const root=resolve(process.argv[2])
const files=readdirSync(root,{recursive:true}).map(s=>s.replaceAll('\\','/'))
assert.ok(files.includes('DEMO.md') && files.includes('start-faith-demo.cmd') && files.includes('start-faith-pair.cmd'))
for (const name of ['studio.js','studio.css','collab.js','collab.css','topic-activity.js','topic-example.json']) {
  assert.ok(files.includes('islands/public/'+name),'Missing creator tool '+name)
}
for(const name of files) assert.doesNotMatch(name,/(^|\/)(?:\.env|env$|\.git|faith-data|faith-backups|youtube|faces|notocto|real\.mjs)|\.(?:sqlite|pdf|key|pem)/i)
const {walkthrough}=await import(pathToFileURL(join(root,'islands','walkthrough.mjs')).href)
const server=walkthrough()
await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok))
try {
  const origin='http://127.0.0.1:'+server.address().port
  let cookie=''
  const get=path=>fetch(origin+path,{headers:{cookie}})
  const post=(path,input)=>fetch(origin+path,{
    method:'POST',headers:{origin,cookie,'content-type':'application/json','x-faith-request':'1'},body:JSON.stringify(input),
  })
  const registered=await post('/api/auth/register',{role:'creator',email:'fiction@example.test',password:'Disposable fictional details'})
  assert.equal(registered.status,201)
  cookie=registered.headers.get('set-cookie').split(';')[0]
  assert.match(cookie,/^faith-demo=/)
  const cases=await (await get('/api/cases')).json()
  assert.equal(cases.length,20)
  const members=new Set()
  for (let page=1;page<=4;page++) {
    const data=await (await get('/api/members?page='+page)).json()
    assert.equal(data.total,38)
    if(page===1)assert.equal(new Set(data.items.slice(0,6).map(p=>p.island.motif)).size,6)
    assert.equal(data.items.length,page===4?2:12)
    for (const p of data.items) {
      assert.equal(p.island.method,'local')
      members.add(p.id)
    }
  }
  assert.equal(members.size,38)
  let scored=0
  for (const c of cases) {
    assert.ok(!c.real)
    const res=await post('/api/analyze',{id:c.id,consent:true})
    assert.equal(res.status,200)
    const report=await res.json()
    assert.equal(report.phase3.index,report.score)
    assert.equal(report.phase3.loyalty,report.loyalty.returnRate)
    assert.equal(report.phase3.scout,null)
    if(report.score!=null) {
      assert.ok(Number.isFinite(report.phase3.potential))
      scored++
    } else assert.equal(report.phase3.potential,null)
    if (c.id==='sorina') assert.equal(report.phase3.potential,43.1)
  }
  assert.equal(scored,18)
  const owner=await post('/api/workspace',{action:'setup',revision:0,consent:true,name:'Cloud Museum',craft:'Photographer'})
  assert.equal(owner.status,200)
  const home=await owner.json()
  assert.equal(home.islandOptions.length,3)
  assert.ok(home.providers.every(p=>!p.live&&!p.configured))
  assert.equal((await post('/api/workspace',{action:'design',revision:1,choice:2})).status,200)
  const updated=await post('/api/workspace',{action:'add',revision:2,platform:'YouTube',handle:'@cloud',format:'Shorts',genres:['Art'],distribution:'organic'})
  assert.equal(updated.status,200)
  const artist=await post('/api/studio',{action:'settings',revision:3,kind:'artist',interests:['Printing'],collab:false})
  assert.equal(artist.status,200)
  const sample=await (await post('/api/studio',{action:'example',revision:4})).json()
  assert.equal(sample.fictional,true)
  const art=sample.report.topics[0]
  assert.deepEqual([art.potential,art.scout,art.diagnosis.net,art.comparison.coveredViews],[67.8,64.4,80,1340])
  const job=await (await post('/api/studio',{action:'prepare',revision:5})).json()
  assert.equal(job.job.state,'queued')
  await get('/api/studio')
  const ready=await (await get('/api/studio')).json()
  assert.equal(ready.job.state,'ready')
  assert.equal(ready.job.unread,true)
  assert.equal((await (await get('/api/collab')).json()).available,false)
  for (const resource of ['/api/channel/notocto','/reports/notOcto.pdf','/reports/notOcto-trends.pdf','/real.mjs']) {
    assert.equal((await get(resource)).status,404)
  }
  const assets=files.filter(path=>path.startsWith('islands/public/') && /\.(?:css|js|html|json|woff2|webp)$/.test(path))
  for (const file of assets) {
    const path=file.slice('islands/public'.length)
    const response=await get(path)
    assert.equal(response.status,200,path)
    assert.ok((await response.arrayBuffer()).byteLength>0,path)
  }
  console.log('PASS 20 fictional cases, 18 indices, 38 members, 3 choices, creator tools, '+assets.length+' assets and no historical archive.')
} finally {
  await new Promise(resolve=>{server.close(resolve);server.closeAllConnections()})
}
