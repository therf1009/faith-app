// The score must have a readable backing while the 3D layer takes over.
// Hold the actual local map module until the first score has been painted.
export default async ({page,url,register,click,wait,visit,snap,webgl,assert})=>{
  const enabled=webgl!=='off'
  let resume
  const gate=new Promise(resolve=>{resume=resolve})
  await page.route(url+'/map.js',async route=>{
    await gate
    await route.fallback()
  })
  const enter=async()=>{
    await visit('sorina')
    await click('[data-do=start]')
    await wait('[data-step=performance] .score')
    assert.match(await page.locator('.score').innerText(),/16%/)
  }
  const cssBacked=()=>page.locator('.score').evaluate(score=>{
    const style=getComputedStyle(score)
    return style.backgroundColor!=='rgba(0, 0, 0, 0)' && style.backgroundColor!=='transparent'
  })
  await register(true)
  await wait('[data-space=setup]')
  try{
    await enter()
    assert.ok(await cssBacked())
    await snap('before')
    if(!enabled){
      await wait('body[data-flat=true]')
      assert.equal(await page.locator('#stage').count(),0)
      return
    }
    await page.evaluate(()=>{
      const stats=window.plateChecks={frames:0,backed:0,uncovered:0}
      const sample=()=>{
        const score=document.querySelector('[data-step=performance] .score')
        if(!score || !score.offsetWidth || !Number(getComputedStyle(score.firstElementChild).opacity)) return
        stats.frames++
        const background=getComputedStyle(score).backgroundColor
        if(background!=='transparent' && background!=='rgba(0, 0, 0, 0)'){
          stats.backed++
          return
        }
        const stage=document.querySelector('#stage')
        if(!stage?.offsetWidth || Number(getComputedStyle(stage).opacity)<.95) stats.uncovered++
      }
      const watch=new MutationObserver(sample)
      watch.observe(document.body,{attributes:true,attributeFilter:['class']})
      const tick=()=>{ sample(); requestAnimationFrame(tick) }
      tick()
    })
  }finally{ resume() }
  const settled=async name=>{
    await page.waitForFunction(()=>{
      const stage=document.querySelector('body.on-map #stage')
      return stage?.offsetWidth && Number(getComputedStyle(stage).opacity)===1
    })
    await page.waitForTimeout(650)
    assert.equal(await cssBacked(),false)
    await snap(name)
  }
  await settled('arrived')
  await visit('me')
  await wait('[data-space=setup]')
  assert.equal(await page.locator('#stage').isVisible(),false)
  await enter()
  await settled('resumed')
  const lost=await page.evaluate(()=>{
    const ext=document.querySelector('#stage').getContext('webgl2').getExtension('WEBGL_lose_context')
    ext?.loseContext()
    return Boolean(ext)
  })
  assert.ok(lost,'Simulated context loss is unavailable in this browser')
  await wait('body[data-flat=true]')
  await wait('[data-step=performance] .score')
  assert.ok(await cssBacked())
  await snap('lost')
  const stats=await page.evaluate(()=>window.plateChecks)
  console.log('Score backing checks',stats)
  assert.ok(stats.frames>1 && stats.backed>0)
  assert.equal(stats.uncovered,0,'A visible score lost its CSS plate before the map was opaque')
}
