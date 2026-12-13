// Shared Phase 3 calculations. Inputs are validated aggregates, reviewed
// fictional series or explicitly incomplete historical windows.
import { performance } from './potential.mjs'

// The original full fictional engine records a distinct responder cohort.
// Anonymous Phase 2 totals cannot be inverted to reconstruct that cohort.
export function seriesEvidence(r) {
  if (!r?.loyalty || typeof r.topic !== 'string' || !r.topic.trim() ||
      r.topic.length > 48 || /[\p{C}<>]/u.test(r.topic)) return null
  const side = (p, responders) => ({
    posts:p.posts, responses:p.filtered, responders, viewers:null,
    // Legacy traffic counters have no per-release observation window.
    views:null,
    supporters:null, aiAdded:null, aiLost:null,
  })
  return { start:r.prior.start, fictional:true, topics:[{
    name:r.topic.trim(), prior:side(r.prior,r.loyalty.previous), current:side(r.current,r.loyalty.current),
    returning:r.loyalty.returning, returningViewers:null,
  }] }
}

const period = p => ({ posts: p.posts, filtered: p.responses, rate: p.posts ? p.responses / p.posts : null })
// Components are bounded by one. Correct a binary rounding error at an
// exact half tenth, e.g. 0.7 × 0.75 + 0.3 × 0.625 = 0.7125.
const points = fraction => Math.round(1000 * (fraction + Number.EPSILON)) / 10

function evaluate(topic, artist) {
  const { name, prior, current, returning, returningViewers } = topic
  const notes = []
  // The archive has counts at capture only. Even a busy publication
  // window cannot supply a response rate without first-week timestamps.
  const missing = prior.responses == null || current.responses == null
  const { score: index, filteredGrowth: growth, reason } = missing
    ? { score:null, filteredGrowth:null, reason: (prior.posts < 5 || current.posts < 5
      ? 'At least five posts in both periods are needed. ' : '') + 'First-week responses are unavailable.' }
    : performance(period(prior), period(current))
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
