import assert from 'node:assert/strict'
import test from 'node:test'
import { randomUUID } from 'node:crypto'
import { join as joinPath } from 'node:path'
import { credentials, local, setup, temporary } from './fixtures.mjs'
import { openStorage, openFile } from './storage.mjs'

const route = '/api/forum'
const post = (who, text, shared = false) => who.send(route, { action: 'post', text, shared })
const list = async (who, query = '') => (await who.send(route + query)).data
const react = (who, id, liked = true) => who.send(route, { action: 'like', id, liked })
const review = (who, id, shared, stars = 4) => who.send(route, { id, action: 'review', shared, stars, text: 'Good idea' })
const erase = (who, id) => who.send(route, { action: 'delete', id })
const visibility = (who, revision, listed) => who.home({ action: 'visibility', revision, listed })
const join = async (who, name) => {
  await who.register(name)
  await who.home({ ...setup, name, revision: 0 })
  await visibility(who, 1, true)
}

test('Forum reactions and private entries persist per account and cannot alter the engine or demo', async t => {
  const app = await local(t)
  const a = app.visitor(), b = app.visitor()
  assert.equal((await post(a, 'before login')).status, 401)
  await a.register('writer')
  await b.register('viewer')
  const baseline = (await a.send('/api/feed')).data
  const demo = baseline.posts[0].id
  for (const text of ['', '    ', 'x'.repeat(281)]) assert.equal((await post(a,text)).status, 400)
  assert.equal((await post(a,'no listing',true)).status, 403)
  const { id } = (await post(a,'A private entry')).data
  assert.ok(id)
  for (const result of [await react(b,id), await review(b,id,false), await erase(b,id), await erase(a,demo)]) assert.equal(result.status, 404)
  assert.equal((await review(a,id,false,0)).status, 400)
  assert.equal((await review(a,demo,true)).status, 400)
  assert.equal((await review(a,id,false)).status, 200)
  await react(a, id)
  await react(a, demo)
  await review(a, demo, false)
  const previous = await list(a)
  assert.equal(previous.items[0].likes, 1)
  assert.equal(previous.items[0].author, null)
  assert.equal(previous.demo[0].review.stars, 4)
  assert.equal((await list(b)).total, 0)
  assert.deepEqual((await list(b)).demo, [])
  assert.deepEqual((await a.send('/api/feed')).data, baseline)
  await app.stop()
  const after = await local(t, { dataDir: app.dataDir })
  const signedIn = after.visitor()
  await signedIn.send('/api/auth/login', credentials('writer'))
  assert.deepEqual(await list(signedIn), previous)
  await signedIn.send(route, { action: 'unreview', id: demo })
  await react(signedIn, demo, false)
  assert.deepEqual((await list(signedIn)).demo, [])
  await erase(signedIn, id)
  assert.equal((await list(signedIn)).total, 0)
})

test('shared member updates require deliberate publication, support filtering and leave with a listing', async t => {
  const app = await local(t)
  const a = app.visitor(), b = app.visitor(), c = app.visitor()
  await join(a, 'Mira')
  await join(b, 'Jay')
  await c.register('other')
  const { id } = (await post(a,'A shared entry',true)).data
  const shared = (await list(b)).items[0]
  assert.deepEqual(Object.keys(shared.author).sort(), ['craft','id','name'])
  assert.equal(shared.author.name, 'Mira')
  assert.equal(shared.mine, false)
  assert.equal((await list(b,'?following=1')).total, 0)
  await b.send('/api/members/follow', { id: shared.author.id, following: true })
  assert.equal((await list(b,'?following=1')).total, 1)
  assert.equal((await erase(b,id)).status, 404)
  assert.equal((await review(b,id,false)).status, 400)
  assert.equal((await review(c,id,true)).status, 403)
  await review(b,id,true)
  await review(b,id,true,3)
  await react(c,id)
  await react(c,id)
  let current = (await list(a)).items[0]
  assert.equal(current.likes, 1)
  assert.equal(current.liked, false)
  assert.equal(current.reviews.length, 1)
  assert.equal(current.reviews[0].author.name, 'Jay')
  assert.equal(current.reviews[0].stars, 3)
  await visibility(b,2,false)
  assert.equal((await list(a)).items[0].reviews.length, 0)
  for (let i = 0; i < 12; i++) await post(a,'Personal ' + i)
  assert.equal((await list(a)).items.length,10)
  assert.equal((await list(a,'?page=2')).items.length,3)
  assert.equal((await list(c)).total,1)
  await visibility(a,2,false)
  assert.equal((await list(b)).total,0)
  assert.equal((await react(c,id)).status,404)
  assert.equal((await list(a)).total,12)
  await a.home({ action: 'revoke', revision: 3, confirm: true })
  assert.equal((await list(a)).total,0)
})

test('a retried post belongs to its author, cannot change its audience and stays deleted', async t => {
  const app = await local(t)
  const a=app.visitor(), b=app.visitor()
  await join(a,'amy')
  await join(b,'bea')
  const requestId = randomUUID()
  const draft = {action:'post',text:'My new print',shared:true,requestId}
  const create = (p, patch={}) => p.send(route,{...draft,...patch})
  const [first,again] = await Promise.all([create(a), create(a)])
  assert.deepEqual(first,again)
  assert.equal(first.status,200)
  assert.equal((await list(a)).total,1)
  assert.ok(!JSON.stringify(await list(b)).includes(requestId))
  assert.equal((await create(a,{shared:false})).status,409)
  assert.equal((await create(a,{text:'Something else'})).status,409)
  for(const key of [null,{},'old','a'.repeat(100)]) assert.equal((await create(a,{requestId:key})).status,400)
  const theirs=await create(b)
  assert.equal(theirs.status,200)
  assert.notEqual(theirs.data.id,first.data.id)
  const another=await create(a,{requestId:randomUUID()})
  assert.notEqual(another.data.id,first.data.id)
  await app.stop()
  const after = await local(t,{dataDir:app.dataDir})
  const reader=after.visitor()
  await reader.send('/api/auth/login',credentials('amy'))
  assert.deepEqual(await create(reader),first)
  await erase(reader,first.data.id)
  assert.equal((await create(reader)).status,409)
  assert.equal((await list(reader)).total,2)
  await reader.home({action:'revoke',revision:2,confirm:true})
  const db=openFile(joinPath(app.dataDir,'faith.sqlite'))
  try {
    assert.equal(db.prepare('SELECT count(*) n FROM forum_receipts').get().n,1)
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[])
  } finally { db.close() }
})

test('all reviews inform a member rating while the displayed set stays bounded to twenty', t => {
  const store=openStorage({dir:temporary()})
  try {
    function maker(n) {
      const {id}=store.addUser('creator-'+n+'@example.test','invalid')
      store.workspace.update(id,{...setup,name:'Maker '+n,revision:0})
      store.workspace.update(id,{action:'visibility',listed:true,revision:1})
      return id
    }
    const a=maker(0)
    const {id}=store.forum.change(a,{action:'post',text:'A new idea',shared:true})
    const item = user=>store.forum.list(user,new URLSearchParams()).items[0]
    assert.equal(item(a).reviewStats.average,null)
    const users=Array.from({length:25},(_,i)=>maker(i+1))
    const rate=(user,stars)=>store.forum.change(user,{id,action:'review',shared:true,stars,text:'A signed review'})
    users.forEach((user,i)=>rate(user,i===0?1:5))
    const mine=item(users[0])
    assert.equal(mine.reviews.length,20)
    assert.equal(mine.reviews[0].mine,true)
    assert.equal(mine.reviewStats.count,25)
    assert.equal(mine.reviewStats.average,121/25)
    assert.equal(rate(users[0],4).reviewStats.average,124/25)
    const removed=store.forum.change(users[0],{id,action:'unreview'})
    assert.equal(removed.reviewStats.average,5)
    assert.equal(removed.reviewStats.count,24)
    assert.equal(item(a).reviewStats.count,24)
    store.workspace.update(users[1],{action:'visibility',listed:false,revision:2})
    assert.equal(item(a).reviewStats.count,23)
    assert.equal(item(a).reviews.length,20)
  } finally { store.close() }
})
