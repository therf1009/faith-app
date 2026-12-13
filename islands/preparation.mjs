import { createHash } from 'node:crypto'
import { Refusal } from './auth.mjs'
import { identity } from './design.mjs'

// One current request per consenting owner. The route contains indices into
// the private source, never a second copy of profile or evidence text.
export const PREPARATION_SQL = `
  CREATE TABLE island_preparations (
    user_id INTEGER PRIMARY KEY REFERENCES workspaces(user_id) ON DELETE CASCADE,
    source_hash TEXT NOT NULL,
    requested_at INTEGER NOT NULL,
    state TEXT NOT NULL CHECK(state IN ('queued','preparing','ready','failed','cancelled')),
    completed_at INTEGER,
    unread INTEGER NOT NULL DEFAULT 0 CHECK(unread IN (0,1) AND (unread=0 OR state='ready')),
    route TEXT CHECK(route IS NULL OR json_valid(route)),
    island TEXT CHECK(island IS NULL OR json_valid(island)),
    CHECK((state IN ('preparing','ready')) = (route IS NOT NULL)),
    CHECK((state = 'ready') = (island IS NOT NULL)),
    CHECK((state IN ('ready','failed','cancelled')) = (completed_at IS NOT NULL))
  ) STRICT;
  CREATE INDEX pending_islands ON island_preparations(requested_at, user_id)
    WHERE state IN ('queued','preparing');
`

function fingerprint({ home, accounts, leader, fictional }) {
  const sources = accounts.map(a => [a.platform, a.genres])
  const inputs = [1, home.member_id, home.name, home.craft, home.island_choice, sources, leader, fictional]
  return createHash('sha256').update(JSON.stringify(inputs)).digest('hex')
}

const labels = ({ home, accounts, leader }) => [home.craft, ...accounts.flatMap(a => a.genres), leader]
const fold = text => text.normalize('NFKD').replace(/\p{M}/gu, '').trim().toLowerCase()

// Begin with the craft and finish with the leading topic, if supported.
// Intermediate genres follow the profile's order, not an inferred ranking.
function plan(input) {
  const pool = labels(input)
  const subject = input.leader && fold(input.leader)
  const craft = fold(pool[0])
  if (subject === craft) return [0]
  const seen = new Set([craft, subject])
  const path = [0]
  for (let i = 1; i < pool.length - 1 && path.length < 4; i++) {
    const key = fold(pool[i])
    if (!seen.has(key)) path.push(i)
    seen.add(key)
  }
  if (subject) path.push(pool.length - 1)
  return path
}

function render(input, path) {
  // Focus the existing local motif classifier on the evidence leader when
  // available. Keep the creator's chosen variation in either case. A separate
  // seed leaves the instant preview untouched, including after cancellation.
  const profile = {
    member_id: 'prepared-v1/' + input.home.member_id, name: '',
    craft: input.leader ? path.at(-1) : input.home.craft,
    island_choice: input.home.island_choice,
  }
  return identity(profile, input.leader ? [] : input.accounts).island
}

const pending = state => state === 'queued' || state === 'preparing'

function pathFor(input, route) {
  if (!route) return []
  const pool = labels(input)
  return JSON.parse(route).map(i => pool[i])
}

function nextStep(input, job) {
  try {
    if (job.state === 'queued') return ['preparing', JSON.stringify(plan(input))]
    const island = render(input, pathFor(input, job.route))
    if (island) return ['ready', job.route, JSON.stringify(island)]
  } catch {
    // Keep an invalid local design from breaking the instant preview.
    // Let storage errors propagate separately to roll back the transaction.
  }
  return ['failed']
}

// The caller serialises reads and commands inside its existing transaction.
// A status poll performs one bounded local step. Passive projections can
// read(user, false). No clock-based progress, worker or external API is used.
export function createPreparation(db, now, getInput) {
  const find = db.prepare('SELECT * FROM island_preparations WHERE user_id=?')
  const remove = db.prepare('DELETE FROM island_preparations WHERE user_id=?')
  const queue = db.prepare(`INSERT INTO island_preparations(user_id,source_hash,requested_at,state)
    VALUES(?,?,?,'queued') ON CONFLICT(user_id) DO UPDATE SET source_hash=excluded.source_hash,
    requested_at=excluded.requested_at, state='queued', completed_at=NULL, unread=0, route=NULL, island=NULL`)
  const save = db.prepare(`UPDATE island_preparations SET state=?,completed_at=?,unread=?,route=?,island=?
    WHERE user_id=? RETURNING *`)
  const seen = db.prepare('UPDATE island_preparations SET unread=0 WHERE user_id=?')

  function clear(user) {
    remove.run(user)
  }

  function current(user) {
    const job = find.get(user)
    if (!job) return null
    const input = getInput(user)
    if (!input || fingerprint(input) !== job.source_hash) {
      clear(user)
      return null
    }
    return { job, input }
  }

  function start(user) {
    const input = getInput(user)
    if (!input) throw new Refusal(403, 'Set up your creator profile and allow processing first.')
    const key = fingerprint(input)
    const job = find.get(user)
    if (job?.source_hash === key && pending(job.state)) return
    queue.run(user, key, now())
  }

  function transition(job, state, route = null, island = null) {
    const at = pending(state) ? null : Math.max(job.requested_at, now())
    return save.get(state, at, Number(state === 'ready'), route, island, job.user_id)
  }

  function cancel(user) {
    const row = current(user)
    if (!row || row.job.state === 'cancelled') return
    if (!pending(row.job.state)) throw new Refusal(409, 'Preparation already finished. Refresh your island.')
    transition(row.job, 'cancelled')
  }

  function dismiss(user) {
    const row = current(user)
    if (!row || row.job.state !== 'ready') throw new Refusal(409, 'There is no completed island to acknowledge.')
    if (row.job.unread) seen.run(user)
  }

  function read(user, advance = true) {
    const row = current(user)
    if (!row) return null
    let { input, job } = row
    if (advance && pending(job.state)) job = transition(job, ...nextStep(input, job))
    return {
      state: job.state, requestedAt: job.requested_at, completedAt: job.completed_at,
      unread: Boolean(job.unread), island: job.island ? JSON.parse(job.island) : null,
      path: pathFor(input, job.route), fictional: input.fictional,
    }
  }

  return { start, cancel, dismiss, read, clear }
}
