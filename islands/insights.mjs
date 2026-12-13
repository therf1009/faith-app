// Two adjacent 28-day publishing windows, first 168 hours per post. Topics
// partition posts within one comparable series. An account can occur in many
// topics, so never sum their distinct responders, viewers or overlap.
import { DAY } from '../cases.mjs'
export { insights } from '../topic-insights.mjs'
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
