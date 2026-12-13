import { reduceActivity } from '../islands/public/local-activity.js'
export default async ({page,url,register,click,fill,wait,snap,assert})=>{
 await register(true)
 await wait('[data-space=setup]')
 await fill('#own-name','Mira Wood')
 await fill('#own-craft','Illustrator')
 await click('[name=consent]')
 await click('[data-space=setup] button[type=submit]')
 await click('[data-do="space:add"]')
 await fill('#own-platform','YouTube')
 await fill('#own-handle','@miraprints')
 await fill('#own-format','Shorts')
 await fill('#own-genres','Printmaking, Design')
 await click('[data-space=add] button[type=submit]')
 await wait('[data-do="space:activity"]')
 const sample=await (await page.request.get(url+'/reply-disclosure-example.json')).json()
 const requests=[]
 page.on('request',req=>requests.push([req.url(),req.postData()]))
 const submit=async(file)=>{
   file.posts[0].replies[1].text='PRIVATE_DISCLOSURE_SENTINEL'
   await click('[data-do="space:activity"]')
   await click('summary:has-text("Check my replies")')
   await wait('a[download][href="/reply-disclosure-example.json"]')
   await page.locator('[name=replies]').setInputFiles({
      name:'PRIVATE_STORE.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(file)),
   })
   await click('[data-space=local] [name=complete]')
   const saved=page.waitForResponse(r=>r.request().method()==='POST'&&r.url()===url+'/api/workspace')
   await click('[data-space=local] button[type=submit]')
   const response=await saved
   assert.equal(response.status(),200)
   await wait('.space-score')
   await page.locator('#info[open]').waitFor({state:'detached'})
   const {revision,id,...body}=response.request().postDataJSON()
   assert.deepEqual(body,{action:'local',complete:true,...reduceActivity(file)})
   assert.doesNotMatch(JSON.stringify(requests),/PRIVATE_|reader-|print-|reply-\d+|T12:|T13:|disclosedAI|automated notice/)
   return (await response.json()).accounts[0].result
 }
 const result=await submit(structuredClone(sample))
 assert.equal(result.score,125)
 assert.equal(result.disclosureCheck.score,100)
 await wait('.disclosed:has-text("Index 100")')
 assert.match(await page.locator('.disclosed').innerText(),/direction changes/i)
 await page.locator('.disclosed').scrollIntoViewIfNeeded()
 await snap('comparison')
 await click('[name=prompt]')
 await click('[data-space=review] button[type=submit]')
 await wait('[data-do="space:keep"]')
 assert.equal(await page.locator('.disclosed').count(),1)
 await click('[data-do="space:restore"]')
 const insufficient=structuredClone(sample)
 insufficient.posts[0].replies[0].disclosedAI=true
 assert.equal((await submit(insufficient)).disclosureCheck.score,null)
 await wait('.disclosed:has-text("Index unavailable")')
 await page.locator('.disclosed').scrollIntoViewIfNeeded()
 await snap('withheld')
 const all=structuredClone(sample)
 for(const p of all.posts.slice(5))for(const r of p.replies)r.disclosedAI=true
 assert.equal((await submit(all)).disclosureCheck.score,0)
 await wait('.disclosed:has-text("Index 0")')
 const overlap=structuredClone(sample)
 for (const p of overlap.posts.slice(5)){
   p.replies[0].disclosedAI=false
   p.replies.at(-1).disclosedAI=true
 }
 const check=(await submit(overlap)).disclosureCheck
 assert.equal(check.current.marked,5)
 assert.equal(check.current.removed,0)
 await wait('.disclosed:has-text("Index 125")')
 const rows=page.locator('.disclosed tbody tr')
 assert.equal(await rows.nth(0).locator('td').last().innerText(),'5')
 assert.equal(await rows.nth(1).locator('td').last().innerText(),'0')
 await page.locator('.disclosed').scrollIntoViewIfNeeded()
 await snap('overlap')
 await submit(await (await page.request.get(url+'/reply-example.json')).json())
 await page.locator('.disclosed').waitFor({state:'detached'})
}
