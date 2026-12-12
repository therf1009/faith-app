import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

test('a fresh demo never imports the historical adapter, including when a hidden route is requested', async t => {
  const history = new URL('./real.mjs', import.meta.url).href
  let attempts=0
  const hook=registerHooks({
    resolve(specifier, context, next) {
      const result = next(specifier,context)
      if (result.url===history) { attempts++; throw Error('This demo has no historical module.') }
      return result
    },
  })
  t.after(()=>hook.deregister())
  const {walkthrough} = await import('./walkthrough.mjs')
  const instance=walkthrough()
  await new Promise(resolve=>instance.listen(0,'127.0.0.1',resolve))
  t.after(()=>new Promise(resolve=>{instance.close(resolve);instance.closeAllConnections()}))
  const address='http://127.0.0.1:'+instance.address().port
  for (const route of ['/api/channel/notocto','/reports/notOcto.pdf','/reports/notOcto-trends.pdf','/real.mjs']) {
    assert.equal((await fetch(address+route)).status,404)
  }
  assert.equal((await fetch(address+'/api/cases')).status,401)
  assert.equal(attempts,0)
})
