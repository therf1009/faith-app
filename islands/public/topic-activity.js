// Browser-only import. Keep aliases, timestamps, text and flags here.
// Stable aliases across both windows are necessary to measure overlap.
import { reduceActivity } from './local-activity.js'
import { classify, sampleAt } from './reply-rules.js'

const DAY = 86_400_000
const check = (ok, message) => { if (!ok) throw new Error(message) }
const record = x => x && typeof x === 'object' && !Array.isArray(x)

function validate(input, now) {
  check(Number.isFinite(now) && record(input) && Array.isArray(input.posts) && input.posts.length <= 512,
    'Use a FAITH reply file with at most 256 posts per period.')
  let extended = false, total = 0
  // Remove only the new fields. Any unexpected key left in the original
  // format must still be rejected by the existing local file validator.
  const posts = Array.from(input.posts, p => {
    check(record(p) && Array.isArray(p.replies) && (total += p.replies.length) <= 10000,
      'Use a replies array per post and at most 5,000 replies per period.')
    const { topic, views, replies, ...base } = p
    if (Object.hasOwn(p, 'topic') || Object.hasOwn(p, 'views')) extended = true
    check(views == null || (Number.isSafeInteger(views) && views >= 0 && views <= 1e12),
      'Use a nonnegative first-week view count or leave views out.')
    base.replies = Array.from(replies, row => {
      check(record(row), 'Check each reply in the topic file.')
      const { supportive, ...reply } = row
      if (Object.hasOwn(row, 'supportive')) {
        extended = true
        check(typeof supportive === 'boolean', 'Use true or false for a documented support action, or omit it if unknown.')
      }
      return reply
    })
    return base
  })
  reduceActivity({ ...input, posts }, now)
  return extended
}

function topicLabel(text) {
  const raw = typeof text === 'string' ? text.normalize('NFKC') : ''
  const name = raw.trim().replace(/ +/g, ' ')
  check(name && name.length <= 48 && !/[\p{C}\p{Zl}\p{Zp}<>]/u.test(raw),
    'Give every post one plain topic name of 1–48 characters.')
  return name
}

const bucket = () => ({
  posts: 0, views: 0, viewsComplete: true, responses: 0,
  responders: new Set(), supporters: new Set(), supportComplete: true,
})

function review(period, byPost) {
  // A promotion can span several subjects. Classify the complete period
  // before assigning replies to topics, just as the default FAITH review does.
  const { rows, posts } = sampleAt(period, period.start, DAY)
  const labels = classify(rows)
  for (const row of rows) {
    const label = labels.get(row.id)
    if (label === 'automation' || label === 'promotion') continue
    const group = byPost.get(row.post)
    const seen = posts.get(row.post).filtered
    if (!seen.has(row.user)) group.responses++
    seen.add(row.user)
    group.responders.add(row.user)
    if (row.supportive === true) group.supporters.add(row.user)
    if (row.supportive === undefined) group.supportComplete = false
  }
}

function counts(group) {
  return {
    posts: group.posts, views: group.posts && group.viewsComplete ? group.views : null, viewers: null,
    responses: group.responses, responders: group.responders.size,
    // A fully observed period with no responders has zero supporting
    // responders. A missing support label on any kept reply remains unknown.
    supporters: group.posts && group.supportComplete ? group.supporters.size : null,
    aiAdded: null, aiLost: null,
  }
}

export function reduceTopics(input, now = Date.now()) {
  const extended = validate(input, now)
  const { start, fictional } = input
  const first = Date.parse(start + 'T00:00:00Z')
  const periods = [first, first + 28 * DAY].map(start => ({ start, posts: [], replies: [] }))
  const groups = new Map(), byPost = new Map()
  for (const p of input.posts) {
    const name = extended ? topicLabel(p.topic) : 'All posts'
    const key = name.toLowerCase()
    if (!groups.has(key)) {
      check(groups.size < 8, 'Use up to eight distinct topics in one file.')
      groups.set(key, { name, windows: [bucket(), bucket()] })
    }
    const at = Date.parse(p.at)
    const window = at < periods[1].start ? 0 : 1
    const group = groups.get(key).windows[window]
    group.posts++
    if (p.views == null) group.viewsComplete = false
    else group.views += p.views
    check(group.views <= 1e12, 'Use at most one trillion views per topic and period.')
    byPost.set(p.id, group)
    periods[window].posts.push({ id: p.id, at })
    for (const row of p.replies) {
      periods[window].replies.push({ ...row, time: Date.parse(row.time), post: p.id })
    }
  }
  for (const period of periods) review(period, byPost)
  const topics = Array.from(groups.values(), ({ name, windows: [a, b] }) => {
    let returning = 0
    for (const account of a.responders) if (b.responders.has(account)) returning++
    return { name, prior: counts(a), current: counts(b), returning: a.posts && b.posts ? returning : null, returningViewers: null }
  })
  return { start, fictional, topics }
}
