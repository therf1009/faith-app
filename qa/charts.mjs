export default async ({page,url,register,click,wait,visit,snap,assert})=>{
 await register()
 await visit('notocto')
 await click('[data-do=start]')
 const r=await (await page.request.get(url+'/api/channel/notocto')).json()
 const days=new Map()
 for(const u of r.uploads){
   const key=new Date(u.at).toISOString().slice(0,10)
   days.set(key,(days.get(key)??0)+1)
 }
 let summaries=0, checkedDays=false
 for(const [i,name] of ['channel','shorts','comments','change','test'].entries()){
   if (i)await click('[data-do="step:'+i+'"]')
   await wait('[data-step='+name+']')
   const sections=page.locator('#view details.data')
   const n=await sections.count()
   if(i<4)assert.ok(n>0,name)
   for(let j=0;j<n;j++){
     const table=sections.nth(j)
     const summary=table.locator('summary')
     await summary.focus()
     if(!await table.evaluate(el=>el.open))await page.keyboard.press('Enter')
     await table.locator('table').waitFor({state:'visible'})
     await page.keyboard.press('Tab')
     assert.ok(await table.locator('[role=region]').evaluate(el=>el.matches(':focus')))
     const rows=table.locator('tbody tr')
     assert.ok(await rows.count()>0)
     if(i===0&&await table.locator('[aria-label="Uploads by day"]').count()){
       checkedDays=true
       assert.equal(await rows.count(),days.size)
       const count=await rows.locator('td:last-child').allTextContents()
       assert.equal(count.reduce((n,value)=>n+Number(value),0),r.uploads.length)
     }
     await snap(name+'-'+j)
     summaries++
     await page.keyboard.press('Shift+Tab')
     assert.ok(await summary.evaluate(el=>el.matches(':focus')))
     await page.keyboard.press('Space')
     assert.ok(!await table.evaluate(el=>el.open))
   }
 }
 assert.equal(summaries,10)
 assert.equal(checkedDays,true)
 console.log('PASS '+summaries+' keyboard tables across all five report pages')
}
