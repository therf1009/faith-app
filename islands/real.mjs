// Real channels, shown only with their owner's permission. Everything here is read from a
// published snapshot of public pages. Nothing is estimated: what is unknown stays null.
// They never enter the fictional engine cases or the feed.
import { readFile } from 'node:fs/promises'
import { insights } from '../topic-insights.mjs'

const DATA = new URL('../data/youtube/notOcto/2026-12-12/', import.meta.url)
const read = async name => JSON.parse(await readFile(new URL(name, DATA), 'utf8'))
const [a, { uploads }, genreTrends] = await Promise.all([read('analysis.json'), read('uploads.json'), read('genre-trends.json')])

const sum = (list, f) => list.reduce((n, x) => n + f(x), 0)
const months = a.monthlyShorts.map(m => m.month)
const tags = new Map()
for (const u of uploads) for (const tag of new Set(u.title.toLowerCase().match(/#\w+/g))) tags.set(tag, (tags.get(tag) ?? 0) + 1)

const own = sum(uploads, u => u.commentsVisible.creator)
const others = sum(uploads, u => u.commentsVisible.otherMessages)
const pairs = sum(uploads, u => u.commentsVisible.otherAccounts)
const kinds = Object.fromEntries(['request', 'other', 'uncertain'].map(k => [k, sum(Object.values(a.formats), f => f.visibleComments.classifier[k])]))
const shorts = uploads.filter(u => u.format === 'short')
const median = a.formats.short.medianViews
const strong = shorts.filter(u => u.views >= median).length
const { earlierAccounts, laterAccounts, accountsInBoth } = a.faith.activeShorts.commenterOverlap

// Recount releases in all seven archived comparisons. The watch pages
// supply counts at capture, never the first 168 hours of each upload.
function archivedRun(key, format, windows) {
  const [prior,current] = windows.map(({from,through}) => {
    const posts = uploads.filter(u => u.format === format &&
      u.publishedUtc.slice(0,10) >= from && u.publishedUtc.slice(0,10) <= through).length
    return { posts, responses:null, responders:null, views:null, viewers:null,
      supporters:null, aiAdded:null, aiLost:null }
  })
  const topic = { name:format, prior, current, returning:null, returningViewers:null }
  const [result] = insights({topics:[topic]}).topics
  return { key, format, windows, result }
}
const formats = ['short','video','live']
const phase3 = {
  asOf:a.asOf,
  runs:[
    ...formats.map(f=>archivedRun('current',f,a.faith.asOfReleaseWindows)),
    ...formats.map(f=>archivedRun('last-upload',f,a.faith.lastReleaseWindows)),
    archivedRun('active-shorts','short',a.faith.activeShorts.windows),
  ],
  historicalOverlap: {
    earlierAccounts, laterAccounts, accountsInBoth,
    pctOfEarlier:earlierAccounts ? 100*accountsInBoth/earlierAccounts : null,
    windows:a.faith.activeShorts.windows,
    scope:'Visible commenting accounts at capture on two groups of Shorts. First-week replies and viewer overlap are unavailable.'
  }
}

/** What the figures on the island stand for: the counts below, and nothing else. */
const scene = {
  // Towers per month, the Shorts as cards, three kinds of messages, three gates, a ring.
  order: [0, 2, 1, 3, 4],
  rules: { automation: 'exclude', promotion: 'exclude', prompt: 'keep' },
  excludeGenerated: false,
  current: {
    observed: own + others,
    groups: [{ id: 'automation', count: own }, { id: 'promotion', count: others - pairs }],
    perPost: months.map(month => {
      const list = uploads.filter(u => u.publishedUtc.startsWith(month))
      return { observed: sum(list, u => u.commentsVisible.total), filtered: sum(list, u => u.commentsVisible.otherAccounts) }
    }),
    market: { works: shorts.length, generated: 0, assisted: 0, unknown: shorts.length - strong, documented: strong },
  },
  options: [earlierAccounts - accountsInBoth, accountsInBoth, laterAccounts - accountsInBoth].map(accounts => ({ own: { accounts } })),
}

const report = {
  real: true, fictional: a.fictional, asOf: a.asOf, channel: a.channel, formats: a.formats, months: a.monthlyShorts, highlights: a.highlights,
  index: { value: a.faith.index, status: a.faith.status, windows: a.faith.asOfReleaseWindows },
  compare: a.faith.activeShorts, test: a.nextTest, genreTrends, phase3,
  messages: { total: own + others, own, repeats: others - pairs, counted: pairs, kinds },
  tags: [...tags].map(([tag, count]) => ({ tag, count })).sort((x, y) => y.count - x.count).slice(0, 6),
  uploads: uploads.map(u => ({ id: u.id, format: u.format, title: u.title, url: u.url, at: u.publishedUtc, seconds: u.durationSeconds, views: u.views, accounts: u.commentsVisible.otherAccounts })),
  ...scene,
}

export const real = [{
  id: 'notocto', real: true, region: 'center', name: a.channel.name, role: 'Fortnite Shorts', series: a.channel.handle, platform: a.channel.platform,
  city: '', followers: a.channel.subscribers, posts: a.channel.publicUploads, url: a.channel.url, asOf: a.asOf,
  background: 'Ten-second Fortnite clips, ranked grinds on a controller, and keyboard ASMR for falling asleep.',
  goal: 'A real channel, shown with permission.',
}]
export const reports = { notocto: report }
/** The written reports, served next to the page. */
export const papers = new Map([['/reports/notOcto.pdf', new URL('FAITH-notOcto.pdf', DATA)], ['/reports/notOcto-trends.pdf', new URL('FAITH-notOcto-trends.pdf', DATA)]])
