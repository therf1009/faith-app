// Two adjacent 28-day publishing windows, first 168 hours per post. Topics
// partition posts within one comparable series. An account can occur in many
// topics, so never sum their distinct responders, viewers or overlap.
import { DAY } from '../cases.mjs'
import { performance } from '../potential.mjs'
import { Refusal } from './auth.mjs'

const count = n => Number.isSafeInteger(n) && n >= 0 && n <= 1e12
const check = (ok, message) => { if (!ok) throw new Refusal(400, message) }

function shape(value, required, optional = []) {
  check(value && typeof value === 'object' && !Array.isArray(value) &&
    required.every(key => Object.hasOwn(value, key)) &&
    Object.keys(value).every(key => required.includes(key) || optional.includes(key)),
  'Check the fields in the topic report. Use null for unavailable measurements.')
}

// Equal-sized slots in two arms of the same experiment. Only one view per
// slot. Disjoint allocation and randomization are owner attestations. Never
// project the difference onto unrelated or untested views.
function readSplit(split,views) {
  shape(split,['randomized','disjoint','segments'])
  check(split.randomized === true && split.disjoint === true &&
    Array.isArray(split.segments) && split.segments.length >= 1 && split.segments.length <= 8,
  'Confirm randomized allocation and one to eight disjoint, predefined segments.')
  let total = 0
  const segments = Array.from(split.segments,row=>{
    shape(row,['slotsPerArm','withAI','control'])
    const { slotsPerArm,withAI,control } = row
    check(count(slotsPerArm) && slotsPerArm > 0 && count(withAI) && count(control) &&
      withAI <= slotsPerArm && control <= slotsPerArm,
    'Use equal positive group sizes and at most one view per slot in each group.')
    total += withAI + control
    return { slotsPerArm,withAI,control }
  })
  check(total <= views,'Both groups must fit within the observed view total.')
  return { randomized:true,disjoint:true,segments }
}

function readPeriod(data) {
  shape(data, ['posts', 'views', 'viewers', 'responses', 'responders', 'supporters', 'aiAdded', 'aiLost'], ['basis','split'])
  const { posts, views, viewers, responses, responders, supporters, aiAdded, aiLost, basis = null } = data
  check(count(posts) && posts <= 256 && count(responses) && count(responders) &&
    [views, viewers, supporters, aiAdded, aiLost].every(n => n === null || count(n)),
  'Use 0–256 posts and nonnegative whole counts up to one trillion per topic and period.')
  check(posts || ![views, viewers, responses, responders, supporters, aiAdded, aiLost].some(Boolean),
    'A period without posts cannot have activity.')
  check(responders <= responses && responses <= posts * responders,
    'Count each responding account at most once per post and once in the period total.')
  check(supporters === null || supporters <= responders,
    'Count only responding accounts with a documented support action.')
  // The platform may measure views separately from discussion. Do not equate
  // a replying account with a measured viewer, even for the same topic.
  check(views === null || viewers === null || viewers <= views,
    'The number of distinct viewers cannot exceed views.')
  const supplied = aiAdded !== null || aiLost !== null
  if (Object.hasOwn(data,'split')) {
    check(!supplied && basis === 'experiment' && views !== null && posts > 0,
      'Use experiment groups with measured views and leave both view estimates null.')
    return { posts,views,viewers,responses,responders,supporters,aiAdded,aiLost,basis,split:readSplit(data.split,views) }
  }
  check(supplied ? views !== null && ['platform', 'experiment'].includes(basis) : basis === null,
    'For a supplied AI estimate, include views and its platform or experiment basis. Otherwise omit the basis.')
  check(aiAdded === null || aiAdded <= views, 'Estimated added views cannot exceed observed views.')
  return { posts, views, viewers, responses, responders, supporters, aiAdded, aiLost, ...(supplied ? { basis } : {}) }
}

function overlap(value, a, b) {
  check(value === null || (count(value) && a !== null && b !== null && value <= Math.min(a, b)),
    'Returning accounts need both period totals and cannot exceed either total.')
  return value
}

export function validateEvidence(input, now = Date.now()) {
  shape(input, ['start', 'fictional', 'topics'])
  const { start, fictional } = input
  check(typeof fictional === 'boolean', 'Indicate whether these observations are fictional.')
  const first = typeof start === 'string' && /^\d{4}-\d\d-\d\d$/.test(start) ? Date.parse(start + 'T00:00:00Z') : NaN
  check(Number.isFinite(now) && first >= 0 && new Date(first).toISOString().slice(0, 10) === start &&
    first + 63 * DAY <= now, 'Use a valid UTC start date with 56 publication days and seven complete follow-up days.')
  check(Array.isArray(input.topics) && input.topics.length >= 1 && input.topics.length <= 8,
    'Supply one to eight topics. Assign each post to only one topic.')
  const seen = new Set()
  const topics = Array.from(input.topics, row => {
    shape(row, ['name', 'prior', 'current', 'returning'], ['returningViewers'])
    const label = typeof row.name === 'string' ? row.name.normalize('NFKC') : ''
    const name = label.trim().replace(/ +/g, ' ')
    check(name && name.length <= 48 && !/[\p{C}\p{Zl}\p{Zp}<>]/u.test(label),
      'Use a plain topic name of 1–48 characters.')
    const key = name.toLowerCase()
    check(!seen.has(key), 'Use distinct topic names.')
    seen.add(key)
    const prior = readPeriod(row.prior), current = readPeriod(row.current)
    const returning = overlap(row.returning, prior.responders, current.responders)
    const returningViewers = overlap(row.returningViewers ?? null, prior.viewers, current.viewers)
    return { name, prior, current, returning, returningViewers }
  })
  return { start, fictional, topics }
}

const period = p => ({ posts: p.posts, filtered: p.responses, rate: p.posts ? p.responses / p.posts : null })
// Components are bounded by one. Correct a binary rounding error at an
// exact half tenth, e.g. 0.7 × 0.75 + 0.3 × 0.625 = 0.7125.
const points = fraction => Math.round(1000 * (fraction + Number.EPSILON)) / 10

function evaluate(topic, artist) {
  const { name, prior, current, returning, returningViewers } = topic
  const notes = []
  const { score: index, filteredGrowth: growth, reason } = performance(period(prior), period(current))
  if (reason) notes.push(reason)
  const retention = (both, earlier) => both != null && earlier > 0 && current.posts > 0 ? 100 * both / earlier : null
  const loyalty = retention(returning, prior.responders)
  const viewerLoyalty = retention(returningViewers, prior.viewers)

  // Compare *rates*. Cross-multiplication keeps equal rates equal when
  // publication volume changes. A measured drop to zero is still a change.
  const comparable = prior.posts >= 5 && current.posts >= 5 && prior.views > 0 && current.views !== null
  const base = prior.views * current.posts
  const viewGrowth = comparable ? ((current.views * prior.posts - base) / base) * 100 : null
  const trend = viewGrowth === null ? 'unknown' : viewGrowth > 0 ? 'rising' : viewGrowth < 0 ? 'falling' : 'steady'
  if (!comparable) notes.push('View trends need five posts in each period, both view totals and positive earlier views.')

  // These are transparent design weights, not fitted probabilities of success.
  // Scores need enough *distinct* earlier responders as well as a valid FAITH
  // comparison. Twenty responses from one account do not meet that requirement.
  let potential = null, scout = null
  if (loyalty === null || prior.responders < 20) {
    notes.push('Potential needs a measured overlap and at least 20 distinct earlier responding accounts.')
  } else if (index !== null) {
    const repeat = loyalty / 100
    const momentum = Math.min(1, index / 200) // Flat = 0.5. Doubling or higher = 1.
    const audience = viewerLoyalty !== null && prior.viewers >= 20
      ? 0.60 * repeat + 0.10 * viewerLoyalty / 100
      : 0.70 * repeat
    potential = points(audience + 0.30 * momentum)
    if (artist === true) {
      if (prior.supporters === null || current.supporters === null) {
        notes.push('Scout needs measured support actions in both periods.')
      } else {
        // Use the lower support count relative to the starting cohort size.
        // This is support breadth, not overlap of specific supporters.
        const support = Math.min(prior.supporters, current.supporters) / prior.responders
        const continuity = Math.min(1, current.responders / prior.responders)
        scout = points(0.60 * repeat + 0.25 * support + 0.10 * continuity + 0.05 * momentum)
      }
    }
  }

  // The server can check arithmetic and declared provenance only. No causal
  // estimate is learned from views, replies, repeated wording or anomaly flags.
  let { aiAdded: added, aiLost: lost } = current
  let comparison
  if (current.split) {
    const groups = current.split.segments
    const deltas = groups.map(s=>s.withAI-s.control)
    added = deltas.reduce((sum,d)=>sum+Math.max(0,d),0)
    lost = deltas.reduce((sum,d)=>sum+Math.max(0,-d),0)
    const coveredViews = groups.reduce((sum,s)=>sum+s.withAI+s.control,0)
    const sensitive = deltas.length < 2 ? null :
      deltas.some(d=>Math.sign(added-lost-d) !== Math.sign(added-lost))
    comparison = {segments:groups.length,coveredViews,sensitive}
    notes.push('The reported experiment covers '+coveredViews+' of '+current.views+
      ' views. Differences between equal groups can arise by chance.')
    if (sensitive) notes.push('Removing one segment changes the direction of the view comparison.')
  }
  const net = added !== null && lost !== null ? added - lost : null
  const diagnosis = { added, lost, net, adjusted: net === null ? null : current.views - net }
  if (!comparison && (added !== null || lost !== null)) notes.push('View effects are supplied estimates. FAITH cannot verify the attribution.')
  if (net === null) notes.push('A net AI effect needs both added and lost view estimates.')
  return { name, prior, current, ...(comparison ? {comparison}:{}), returning, returningViewers: returningViewers ?? null, index, growth,
    loyalty, viewerLoyalty, viewGrowth, trend, potential, scout, diagnosis, notes }
}

/** Pass the private output of validateEvidence. The leader is the single
 * fastest positive change in views per post. Ties and declines have no leader. */
export function insights(evidence, artist = false) {
  const topics = evidence.topics.map(topic => evaluate(topic, artist))
  const highest = Math.max(0, ...topics.map(t => t.viewGrowth ?? 0))
  const winners = topics.filter(t => t.viewGrowth === highest)
  return { topics, leader: highest > 0 && winners.length === 1 ? winners[0].name : null }
}
