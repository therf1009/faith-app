import assert from 'node:assert/strict'
import test from 'node:test'
import { feed } from './feed.mjs'
import { creators, directory } from './creators.mjs'
import { real, reports } from './real.mjs'
import * as channel from './public/channel.js'
import { article, entry } from './public/forum.js'

const text = html => html.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const state = () => ({ people: [...directory, ...real], feed, open: new Set() })
const draw = post => article(state(), post)[0]
/** The figures only. What fans and creators wrote keeps its own words. */
const figures = post => text(draw(post).split('<footer')[0].split('class="copy"')[1].replace(/^[\s\S]*?<\/p>/, ''))

test('the figures of a post speak of accounts and filters, not of people and spam', () => {
  assert.equal(feed.posts.length, creators.length)
  for (const post of feed.posts) {
    assert.doesNotMatch(figures(post), /\b(people|person|persons|spam|real)\b/i, post.by)
    for (const s of post.stats) {
      if (s.kind === 'crowd') assert.match(figures(post), /passed the filters.*left out/, post.by)
      if (s.kind === 'ask') assert.match(figures(post), /accounts? asked/, post.by)
    }
  }
})

test('one account or one response is not written as several', () => {
  const post = { id: 'x', by: 'sorina', at: 'Now', text: 'x', likes: 0, reviews: [], stats: [
    { kind: 'ask', text: 'When?', accounts: 1 }, { kind: 'crowd', people: 1, noise: 1 }, { kind: 'index', score: 100 },
  ] }
  const seen = figures(post)
  assert.match(seen, /1 account asked/)
  assert.doesNotMatch(seen, /1 accounts|1 responses/)
  assert.match(seen, /1 response passed the filters, and 1 more was left out/)
})

test('scripted likes and reviews say so, and a post of the visitor does not', () => {
  for (const post of feed.posts) assert.match(draw(post), /Example likes and reviews/, post.by)
  assert.doesNotMatch(entry(state(), { id: 'mine-1', at: 0, text: 'Mine', mine: true, shared: false, author: null, likes: 0, liked: false, reviews: [], reviewStats: { count: 0, average: null } }), /Example likes/)
})

test('the real channel counts accounts, because nobody checked who is behind them', () => {
  const s = { result: reports.notocto, photos: {} }
  for (const { id } of channel.STEPS) {
    const page = channel[id](s, real[0])
    // What YouTube Studio measures is about viewers, so that line keeps its words.
    let said = (text(page) + [...page.matchAll(/(?:data-tip|aria-label)="([^"]*)"/g)].map(m => m[1]).join(' ')).replaceAll('how many people chose to watch', '')
    // The titles of the uploads are the channel owner’s, word for word.
    for (const u of reports.notocto.uploads) said = said.replaceAll(u.title.replace(/\s*#[^\s#]+/g, '').trim() || u.title, '')
    assert.doesNotMatch(said, /\b(people|person)\b/i, id)
  }
})
