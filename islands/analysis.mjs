// One report for one series. An anonymous pair count cannot supply identities,
// reply-level filters, traffic, return rates or opportunities.
import { DAY } from '../cases.mjs'
import { analyze } from '../engine.mjs'
import { potential } from '../potential.mjs'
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
  }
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
  const key = 'account-v1-' + version

  // A named sample is an explicit snapshot. Store the exact input with the
  // result so a later edit to the demo roster cannot silently change a review.
  function update(id, data) {
    if (data.action === 'clear') return db.prepare('DELETE FROM channel_evidence WHERE channel_id = ?').run(id)
    const source = data.action === 'import' ? 'fictional' : data.action
    let input
    if (source === 'sample') {
      const row = typeof data.sample === 'string' && seed.get(data.sample)
      if (!row) throw new Refusal(404, 'Select an available fictional sample.')
      input = { sample: data.sample, scenario: JSON.parse(row.log_json) }
    } else if (source === 'summary') {
      const { complete, start, prior, current } = data
      input = { complete, start, prior, current }
    } else {
      input = { scenario: data.scenario }
    }
    const result = source === 'summary' ? compare(summary(input, now())) : calculate(input.scenario)
    save.run(id, source, now(), JSON.stringify(input), JSON.stringify(result), key)
  }

  function read(id) {
    const row = table.get(id)
    if (!row) return { source: 'empty', sample: null, updatedAt: null, result: null }
    const { source, saved_at: updatedAt } = row
    const input = JSON.parse(row.input_json)
    let result
    if (row.revision_key === key) result = JSON.parse(row.result_json)
    else {
      result = source === 'summary' ? compare(summary(input, updatedAt)) : calculate(input.scenario)
      save.run(id, source, updatedAt, row.input_json, JSON.stringify(result), key)
    }
    return { source, updatedAt, sample: input.sample ?? null, result }
  }

  function review(id, data) {
    const row = table.get(id)
    if (!row || row.source === 'summary') throw new Refusal(400, 'A reply-level review requires a fictional event log.')
    return calculate(JSON.parse(row.input_json).scenario, data)
  }

  return { read, update, review }
}
