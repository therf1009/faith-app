// One report for one series. An anonymous pair count cannot supply identities,
// reply-level filters, traffic, return rates or opportunities.
import { DAY } from '../cases.mjs'
import { analyze } from '../engine.mjs'
import { performance, potential } from '../potential.mjs'
import { scenarioError } from '../scenario.mjs'
import { Refusal } from './auth.mjs'

const date = ms => new Date(ms).toISOString().slice(0, 10)
const count = n => Number.isSafeInteger(n) && n >= 0 && n <= 1e9

function period(start, rows) {
  if (!Array.isArray(rows) || rows.length > 256 || !rows.every(pair =>
    Array.isArray(pair) && pair.length === 2 && pair.every(count) && pair[1] <= pair[0])) {
    throw new Refusal(400, 'Enter observed and reviewed counts for each post. Reviewed cannot exceed observed.')
  }
  const perPost = rows.map(([observed, filtered]) => ({ observed, filtered }))
  const sum = key => perPost.reduce((a, p) => a + p[key], 0)
  const posts = perPost.length
  const observed = sum('observed'), filtered = sum('filtered')
  return {
    start: date(start), end: date(start + 27 * DAY), perPost, posts, observed, filtered, removed: observed - filtered,
    observedRate: posts ? observed / posts : null, rate: posts ? filtered / posts : null,
  }
}

export function summary(data, now = Date.now()) {
  if (data.complete !== true) throw new Refusal(400, 'Confirm permission and complete first-week counts for comparable posts.')
  const start = typeof data.start === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.start) ? Date.parse(data.start + 'T00:00:00Z') : NaN
  if (!(start >= 0) || date(start) !== data.start || start + 63 * DAY > now) {
    throw new Refusal(400, 'Use a valid UTC start date with 56 publication days and seven complete follow-up days.')
  }
  const prior = period(start, data.prior)
  const current = period(start + 28 * DAY, data.current)
  const { trace, ...result } = potential(prior, current)
  return {
    ...result, prior, current, loyalty: null, promptSensitivity: null, activity: [], marketGrowth: null, unfilteredGrowth: null,
    options: [], suggested: null, advice: null, rules: null, excludeGenerated: null,
    guidance: guidance(result),
  }
}

function guidance(r) {
  if (r.score == null) return { caution: r.reason, next: 'Collect a complete comparable period before using a direction.' }
  if (r.promptSensitivity?.directionChanged) return {
    caution: 'How you count shared wording changes the direction of the result.',
    next: 'Review the context of repeated phrases before treating this as a trend.',
  }
  if (r.promptSensitivity?.score === null) return {
    caution: 'The other wording rule leaves too little history to compare.',
    next: 'Gather more comparable posts before drawing a conclusion.',
  }
  if (r.disclosureCheck?.score === null) return {
    caution: 'Setting aside disclosed AI-assisted replies leaves too little history to compare.',
    next: 'Keep both periods complete and gather more comparable posts before drawing a conclusion.',
  }
  if (r.disclosureCheck?.directionChanged) return {
    caution: 'The direction changes when replies with a disclosure are set aside.',
    next: 'Compare both readings before changing strategy. Unmarked replies have unknown authorship.',
  }
  if (r.fragile) return {
    caution: r.sensitivity.undefinedChecks ? 'One post supplies the entire earlier baseline.' : 'One post can change the direction of this comparison.',
    next: 'Repeat the measurement across more posts before changing strategy.',
  }
  return {
    caution: 'These figures describe the supplied posts only.',
    next: 'Repeat the comparison with the same format and distribution.',
  }
}

function countBuckets(rows, promotion, prompt) {
  if (!Array.isArray(rows) || rows.length > 256 || !rows.every(row =>
    Array.isArray(row) && row.length === 5 && row.every(count))) {
    throw new Refusal(400, 'Use the five anonymous pair counts for each post.')
  }
  const buckets = [0,0,0,0,0]
  const pairs = rows.map(row => {
    row.forEach((value,i) => { buckets[i] += value })
    const [regular, automation, ads, shared, both] = row
    const observed = regular + automation + ads + shared + both
    const kept = regular + (promotion ? ads : 0) + (prompt ? shared : 0) + (promotion || prompt ? both : 0)
    return [observed, kept]
  })
  if (buckets.reduce((n,value) => n + value, 0) > 5000) throw new Refusal(400, 'A local reply file has at most 5,000 replies per period.')
  return { pairs, buckets }
}

// Each pair can lose types of replies but cannot gain any. An ordinary
// pair can become any other group. A pair with both repeat types can become
// either type. Removing all non-automatic replies can leave automation only.
// Check every upper set of that ordering, not just the current filter choice.
const possibilities = [[0], [0,4], [0,4,2], [0,4,3], [0,4,2,3], [0,4,2,3,1]]
const sumAt = (row, keys) => keys.reduce((n, k) => n + row[k], 0)
function disclosureCheck(input, report, ads, wording, now) {
  const d = input.disclosures
  const invalid = () => { throw new Refusal(400, 'Use matching anonymous disclosure counts for each original post.') }
  if (!d || typeof d !== 'object' || Array.isArray(d) || Object.keys(d).length !== 2) invalid()
  function one(name) {
    const original = input[name]
    if (!Array.isArray(d[name]) || original.length !== d[name].length) invalid()
    let marked = 0
    const remaining = d[name].map((row, i) => {
      if (!Array.isArray(row) || row.length !== 6 || !row.every(count)) invalid()
      const [tagged, ...rest] = row
      const before = original[i]
      const moved = before.reduce((n, value, k) => n + Math.max(0, value - rest[k]), 0)
      if (tagged < moved || tagged > report[name].perPost[i].observed ||
          possibilities.some(keys => sumAt(rest,keys) > sumAt(before,keys))) invalid()
      marked += tagged
      return rest
    })
    return { marked, pairs:countBuckets(remaining, ads, wording).pairs }
  }
  const prior = one('prior'), current = one('current')
  if (!prior.marked && !current.marked) invalid()
  const other = summary({ ...input, prior:prior.pairs, current:current.pairs }, now)
  const period = (name, marked) => ({
    marked, removed:report[name].filtered - other[name].filtered,
    filtered:other[name].filtered, rate:other[name].rate,
  })
  return {
    prior:period('prior',prior.marked), current:period('current',current.marked),
    score:other.score, filteredGrowth:other.filteredGrowth, reason:other.reason, fragile:other.fragile,
    directionChanged:report.score == null || other.score == null ? null :
      Math.sign(report.filteredGrowth) !== Math.sign(other.filteredGrowth),
  }
}

// For one account on one post a single remaining reply is enough to count.
// The overlap bucket is added once even when both optional groups are kept.
export function localReport(input, now, controls = {}) {
  if (typeof input.fictional !== 'boolean') throw new Refusal(400,'Say whether these are fictional observations.')
  const { decisions = {} } = controls
  if (!decisions || Array.isArray(decisions) || typeof decisions !== 'object' ||
      Object.entries(decisions).some(([k,v])=>!['promotion','prompt'].includes(k) || !['keep','exclude'].includes(v)) ||
      controls.excludeGenerated !== undefined) throw new Refusal(400,'Choose only the two reply rules for local counts.')
  const rules = { automation:'exclude', promotion:'exclude', prompt:'keep', ...decisions }
  const ads = rules.promotion === 'keep', wording = rules.prompt === 'keep'
  const prior = countBuckets(input.prior, ads, wording)
  const current = countBuckets(input.current, ads, wording)
  if (prior.pairs.length + current.pairs.length === 0) throw new Refusal(400, 'Include at least one post.')
  const report = summary({ ...input, prior:prior.pairs, current:current.pairs }, now)
  report.prior.buckets = prior.buckets
  report.current.buckets = current.buckets
  report.rules = rules
  const other = rows => {
    const { pairs } = countBuckets(rows, ads, !wording)
    const filtered = pairs.reduce((sum,pair) => sum+pair[1],0)
    return { posts:pairs.length, filtered, rate:pairs.length ? filtered/pairs.length : null }
  }
  const alt = performance(other(input.prior),other(input.current))
  report.promptSensitivity = {
    alternative: wording ? 'exclude' : 'keep', ...alt,
    directionChanged: report.score==null || alt.score==null ? null : Math.sign(report.filteredGrowth)!==Math.sign(alt.filteredGrowth),
  }
  if (input.disclosures !== undefined) report.disclosureCheck = disclosureCheck(input, report, ads, wording, now)
  report.guidance = guidance(report)
  return compare(report)
}

// Describe the effect of the review, never a fraction of people classified as AI.
export function compare(result) {
  const { observedGrowth, score, filteredGrowth } = result
  const observedIndex = observedGrowth == null ? null : 100 * result.current.observedRate / result.prior.observedRate
  const reviewGap = filteredGrowth == null || observedGrowth == null ? null : observedGrowth - filteredGrowth
  return { ...result, observedIndex: score == null ? null : observedIndex, reviewGap }
}

function calculate(log, controls = {}) {
  const error = scenarioError(log)
  if (error) throw new Refusal(400, error)
  let result
  try {
    result = analyze({ id: 'demo', consent: true, decisions: controls.decisions, excludeGenerated: controls.excludeGenerated }, [log])
  } catch {
    throw new Refusal(400, 'Check the review settings and fictional event log.')
  }
  // The trace is available for the original sample in the Phase 1 analysis.
  // Never send a complete event log, private account keys or synthetic identities here.
  const { debug, id, ...report } = result
  return compare(report)
}

export function createEvidence(db, version, now) {
  const table = db.prepare('SELECT * FROM channel_evidence WHERE channel_id = ?')
  const seed = db.prepare('SELECT d.log_json FROM creator_datasets d WHERE d.creator_id = ?')
  const save = db.prepare(`INSERT INTO channel_evidence(channel_id,source,saved_at,input_json,result_json,revision_key)
    VALUES(?,?,?,?,?,?) ON CONFLICT(channel_id) DO UPDATE SET source=excluded.source, saved_at=excluded.saved_at,
    input_json=excluded.input_json, result_json=excluded.result_json, revision_key=excluded.revision_key`)
  const key = 'account-v4-' + version

  function report(source, input, at, controls = input.controls) {
    if (source !== 'summary') return calculate(input.scenario, controls)
    if (input.kind === 'local') return localReport(input, at, controls)
    return compare(summary(input, at))
  }

  function adjustable(row) {
    const input = row && JSON.parse(row.input_json)
    if (!row || (row.source === 'summary' && input.kind !== 'local')) {
      throw new Refusal(400, 'A reply-level review requires a local reply file or fictional event log.')
    }
    return input
  }

  // A named sample is an explicit snapshot. Store the exact input with the
  // result so a later edit to the demo roster cannot silently change a review.
  function update(id, data) {
    if (data.action === 'clear') return db.prepare('DELETE FROM channel_evidence WHERE channel_id = ?').run(id)
    // Both kinds of anonymous counts fit the existing summary record. Mark
    // the local sub-type explicitly without migrating or storing raw events.
    const source = data.action === 'import' ? 'fictional' : data.action === 'local' ? 'summary' : data.action
    let input
    if (data.action === 'rules') {
      const row = table.get(id)
      input = adjustable(row)
      const { decisions, excludeGenerated } = data
      if (!decisions || !Object.hasOwn(decisions,'promotion') || !Object.hasOwn(decisions,'prompt') ||
        (input.kind !== 'local' && typeof excludeGenerated !== 'boolean')) {
        throw new Refusal(400, 'Save both reply choices and the applicable market setting.')
      }
      input.controls = { decisions, excludeGenerated }
      // Changing review rules cannot change the age of the source data.
      const result = report(row.source, input, row.saved_at)
      save.run(id, row.source, row.saved_at, JSON.stringify(input), JSON.stringify(result), key)
      return
    }
    if (source === 'sample') {
      const row = typeof data.sample === 'string' && seed.get(data.sample)
      if (!row) throw new Refusal(404, 'Select an available fictional sample.')
      input = { sample: data.sample, scenario: JSON.parse(row.log_json) }
    } else if (source === 'summary') {
      const { complete, start, prior, current } = data
      input = { complete, start, prior, current }
      if (data.action === 'local') Object.assign(input,{ kind:'local', fictional:data.fictional, disclosures:data.disclosures })
    } else {
      input = { scenario: data.scenario }
    }
    const at = now()
    const result = report(source, input, at)
    save.run(id, source, at, JSON.stringify(input), JSON.stringify(result), key)
  }

  function read(id) {
    const row = table.get(id)
    if (!row) return { source: 'empty', sample: null, updatedAt: null, result: null }
    const { source, saved_at: updatedAt } = row
    const input = JSON.parse(row.input_json)
    let result
    if (row.revision_key === key) result = JSON.parse(row.result_json)
    else {
      result = report(source, input, updatedAt)
      save.run(id, source, updatedAt, row.input_json, JSON.stringify(result), key)
    }
    return { source, updatedAt, sample: input.sample ?? null, result,
      ...(input.kind === 'local' ? { source:'local', fictional:input.fictional } : {}) }
  }

  function review(id, data) {
    const row = table.get(id)
    const input = adjustable(row)
    return report(row.source,input,row.saved_at,data)
  }

  return { read, update, review }
}
