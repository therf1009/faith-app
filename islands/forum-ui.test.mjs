import assert from 'node:assert/strict'
import test from 'node:test'
import { directory } from './creators.mjs'
import { feed } from './feed.mjs'
import { local, setup } from './fixtures.mjs'
import { NO_FORUM } from './public/forum-data.js'
import * as forum from './public/forum.js'

const example = feed.posts[0]
const state = (more = {}) => ({ people: directory, feed, forum: { ...NO_FORUM }, home: { listed: false }, drafts: new Map(), editing: new Set(), open: new Set(), ...more })
const post = (more = {}) => ({ id: 'p1', at: 1797112800000, text: 'I tried two inks.', mine: true, shared: false, author: null, likes: 0, liked: false, reviews: [], ...more })
const holding = (items, more = {}) => state({ forum: { ...NO_FORUM, items, total: items.length }, ...more })
const plain = html => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

test('a reaction to an example stands beside its scripted numbers and never changes them', () => {
  const before = plain(forum.talk(state(), example))
  const s = state({ forum: { ...NO_FORUM, demo: [{ id: example.id, liked: true, review: { text: 'Mine', stars: 1 } }] } })
  const after = forum.talk(s, example)
  const likes = example.likes.toLocaleString('en-GB')
  assert.ok(plain(after).includes(likes + ' + you'))
  assert.match(after, /aria-pressed="true" aria-label="Like, [\d,]+ example likes and yours"/)
  const rating = /\d\.\d \d+ reviews?/
  assert.equal(plain(after).match(rating)[0], before.match(rating)[0])
  assert.match(plain(after), /Your review .*Mine .*Only you can see this/)
  assert.match(after, /Example likes and reviews/)
})

test('saved posts carry counted likes only, no scripted label and no analysis', () => {
  const page = forum.entry(holding([]), post({ shared: true, mine: false, author: { id: 'm', name: 'Mira', craft: 'Printmaker' }, likes: 2, liked: true }))
  assert.match(page, /aria-label="Like, 2 likes"/)
  assert.match(plain(page), /Mira Member, Printmaker/)
  assert.match(page, /href="#members\/m"/)
  assert.doesNotMatch(forum.entry(holding([]), post()), /href="#members/)
  assert.doesNotMatch(page, /Example|\+ you|Analysis|class="board|Delete post|undefined|null|NaN/)
})

test('who can read a text is said before it is saved, and private is the first choice', () => {
  const alone = forum.feed(state())
  assert.match(plain(alone), /Only you will see this\. To share posts, list your island/)
  assert.doesNotMatch(alone, /name="audience"/)
  const listed = forum.feed(state({ home: { listed: true } }))
  assert.match(listed, /value="me"[^>]* checked/)
  assert.doesNotMatch(listed, /value="all"[^>]* checked/)
  const open = { open: new Set(['p1']) }
  assert.match(forum.entry(state(open), post()), /Only you will see this review/)
  const shared = post({ shared: true, mine: false, author: { id: 'm', name: 'Mira', craft: 'x' } })
  assert.match(forum.entry(state({ ...open, home: { listed: true } }), shared), /Everyone signed in will see this review with your name/)
  assert.doesNotMatch(forum.entry(state(open), shared), /<form/)
})

test('a draft is drawn back into its form, as text', () => {
  const bad = '</textarea><img src=x onerror=alert(1)>'
  const s = state({ home: { listed: true }, drafts: new Map([['', { text: bad, audience: 'all' }], [example.id, { text: bad, stars: '2' }]]), open: new Set([example.id]) })
  const page = forum.feed(s)
  assert.equal(page.split('&lt;/textarea&gt;&lt;img src=x').length, 3)
  assert.ok(!page.includes('<img src=x'))
  assert.match(page, /value="all"[^>]* checked/)
  assert.match(page, /value="2" required checked/)
  const hostile = post({ id: '"><b>', text: bad, shared: true, mine: false, author: { id: '"', name: '<i>', craft: '<i>' }, reviews: [{ mine: false, author: { name: bad }, stars: 3, text: bad }] })
  const drawn = forum.entries(holding([hostile]))
  assert.ok(!/<img src=x|<b>"|"><b>" /.test(drawn) && drawn.includes('&lt;i&gt;'))
})

test('saved posts have pages, and say when they did not load', () => {
  assert.equal(forum.entries(state()), '')
  const pages = forum.entries(state({ forum: { ...NO_FORUM, page: 2, total: 25, items: [post()] } }))
  assert.match(pages, /Page 2 of 3/)
  assert.match(pages, /data-do="page:1".*data-do="page:3"/s)
  assert.doesNotMatch(forum.entries(holding([post()])), /<nav/)
  assert.match(forum.entries(state({ forum: { ...NO_FORUM, lost: 2 } })), /did not load.*data-do="page:2"/s)
})

test('what the server sends is what the page can draw, for two accounts', async t => {
  const app = await local(t)
  const a = app.visitor(), b = app.visitor()
  await a.register('mira'); await b.register('jay')
  await a.home({ ...setup, name: 'Mira', revision: 0 })
  await a.home({ action: 'visibility', revision: 1, listed: true })
  const say = (who, data) => who.send('/api/forum', data)
  const seen = async (who, listed) => forum.entries(state({ home: { listed }, forum: (await who.send('/api/forum?page=1')).data }))
  await say(a, { action: 'post', text: 'For me', shared: false })
  const { id } = (await say(a, { action: 'post', text: 'For members', shared: true })).data
  await say(b, { action: 'like', id, liked: true })
  assert.match(await seen(a, true), /For me[\s\S]*Delete post/)
  const other = await seen(b, false)
  assert.match(other, /For members/)
  assert.match(other, /Mira/)
  assert.match(other, /Like, 1 like"/)
  assert.doesNotMatch(other, /For me<|Delete post|undefined/)
  await a.home({ action: 'visibility', revision: 2, listed: false })
  assert.equal(await seen(b, false), '')
})
