// One folder holds everything the app remembers: faith.sqlite and, later, local pictures.
// Nothing else in the project opens the database.
import { chmodSync, mkdirSync, realpathSync } from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { analyze } from '../engine.mjs'
import { MIGRATIONS } from './migrations.mjs'
import { PLACES } from './places.mjs'
import { checksum, loadSeed, readText } from './seed.mjs'
import { createWorkspace } from './workspace.mjs'
import { createForum } from './forum.mjs'

const PUBLIC = fileURLToPath(new URL('./public/', import.meta.url))
export const DB_FILE = 'faith.sqlite'
export const DEFAULT_DIR = fileURLToPath(new URL('../faith-data/', import.meta.url))
/** The controls a review starts with. The filters in the directory describe these results. */
export const DEFAULTS = { consent: true, decisions: { promotion: 'exclude', prompt: 'keep' }, excludeGenerated: true }

export const inside = (parent, path) => {
  const way = relative(resolve(parent), resolve(path))
  return way === '' || (way !== '..' && !way.startsWith('..' + sep) && !isAbsolute(way))
}

/** Opens the file. A rollback journal keeps the database in one file whenever the app is stopped. */
export function openFile(path) {
  const db = new DatabaseSync(path, { timeout: 5000 })
  db.exec('PRAGMA foreign_keys = ON; PRAGMA trusted_schema = OFF; PRAGMA journal_mode = DELETE; PRAGMA synchronous = FULL; PRAGMA secure_delete = ON;')
  return db
}

export function transact(db, work) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = work()
    db.exec('COMMIT')
    return result
  } catch (error) {
    if (db.isTransaction) db.exec('ROLLBACK')
    throw error
  }
}

function migrate(db, now) {
  transact(db, () => {
    db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at INTEGER NOT NULL) STRICT')
    const done = new Set(db.prepare('SELECT version FROM schema_migrations').all().map(r => r.version))
    if ([...done].some(v => !MIGRATIONS.some(m => m.version === v))) throw new Error('This data folder was written by a newer version of FAITH. Update the app first.')
    for (const { version, name, sql } of MIGRATIONS) {
      if (done.has(version)) continue
      db.exec(sql)
      db.prepare('INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)').run(version, name, now())
    }
  })
}

/** Runs once. The marker is written with the rows, so edits and deletions are never undone later. */
function seed(db, dir, now) {
  const seeded = () => db.prepare("SELECT 1 FROM seeds WHERE name = 'creators'").get()
  if (seeded()) return
  const source = loadSeed(dir)
  transact(db, () => {
    if (seeded()) return
    const creator = db.prepare('INSERT INTO creators (id, name, role, platform, city, followers, format, roster_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    const dataset = db.prepare('INSERT INTO creator_datasets (creator_id, log_json, seed_checksum) VALUES (?, ?, ?)')
    const island = db.prepare('INSERT INTO creator_islands (creator_id, region_key, position, theme_key) VALUES (?, ?, ?, ?)')
    for (const { roster: p, log, checksum: sum, island: at } of source.creators) {
      creator.run(p.id, p.name, p.role, p.platform, p.city, p.followers, p.format, JSON.stringify(p))
      dataset.run(p.id, log, sum)
      if (at) island.run(p.id, at.region, at.position, at.theme)
    }
    db.prepare("INSERT INTO seeds (name, checksum, completed_at) VALUES ('creators', ?, ?)").run(source.checksum, now())
  })
}

/** Changes whenever the calculation or the default controls do. */
function engineVersion() {
  const files = ['engine', 'integrity', 'traffic', 'market', 'potential', 'matching', 'faith']
  const paths = [...files.map(name => `../${name}.mjs`), './public/reply-rules.js', './analysis.mjs', '../scenario.mjs']
  return checksum(paths.map(path => readText(fileURLToPath(new URL(path, import.meta.url)))).join('\0') + JSON.stringify(DEFAULTS)).slice(0, 16)
}

const CREATOR = `SELECT c.*, i.region_key FROM creators c LEFT JOIN creator_islands i ON i.creator_id = c.id`

/** What the directory and the engine both know about a creator. Edited columns win over the import. */
function describe(row) {
  const { age, series, topics, background, product, event, goal } = JSON.parse(row.roster_json)
  return {
    name: row.name, role: row.role, format: `${row.platform} ${row.format}`, goal, topic: series, id: row.id, region: row.region_key,
    age, city: row.city, platform: row.platform, followers: row.followers, series, episodes: topics, background, product, event,
  }
}

/** Every event log calls itself "demo", so the id of the roster is applied after it. */
function profileOf(db, id) {
  const row = db.prepare(CREATOR + ' WHERE c.id = ?').get(id)
  const data = db.prepare('SELECT log_json FROM creator_datasets WHERE creator_id = ?').get(id)
  return row && data ? { ...JSON.parse(data.log_json), ...describe(row) } : null
}

/** Analyses again only what has changed since the last time, on any version of the engine. */
function refreshSummaries(db) {
  const version = engineVersion()
  const known = new Map(db.prepare('SELECT creator_id, input_checksum, engine_version FROM creator_summaries').all().map(r => [r.creator_id, r]))
  const fresh = []
  for (const { creator_id: id, log_json: log } of db.prepare('SELECT creator_id, log_json FROM creator_datasets').iterate()) {
    const sum = checksum(log)
    const old = known.get(id)
    if (old?.input_checksum === sum && old.engine_version === version) continue
    fresh.push({ id, sum })
  }
  if (!fresh.length) return
  transact(db, () => {
    const save = db.prepare(`INSERT INTO creator_summaries (creator_id, posts, quality, traffic_review, input_checksum, engine_version) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT (creator_id) DO UPDATE SET posts = excluded.posts, quality = excluded.quality, traffic_review = excluded.traffic_review, input_checksum = excluded.input_checksum, engine_version = excluded.engine_version`)
    for (const { id, sum } of fresh) {
      try {
        const profile = profileOf(db, id)
        const { advice, activity } = analyze({ id, ...DEFAULTS }, [profile])
        save.run(id, profile.periods.reduce((n, p) => n + p.posts.length, 0), advice.quality, activity.some(item => item.flag) ? 1 : 0, sum, version)
      } catch (error) {
        // One damaged log must not keep the other creators away. It stays in the list without a result.
        db.prepare('DELETE FROM creator_summaries WHERE creator_id = ?').run(id)
        console.warn(`The event log of ${id} could not be analysed: ${error.message}`)
      }
    }
  })
}

export function openStorage({ dir = DEFAULT_DIR, seedDir, now = Date.now } = {}) {
  if (inside(PUBLIC, dir)) throw new Error('The data folder cannot be inside the public files.')
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  if (inside(realpathSync(PUBLIC), realpathSync(dir))) throw new Error('The data folder cannot be inside the public files.')
  const path = join(dir, DB_FILE)
  const db = openFile(path)
  let workspace
  try {
    // Only this user may read the file. Windows uses the rights of the folder instead.
    chmodSync(path, 0o600)
    migrate(db, now)
    seed(db, seedDir, now)
    refreshSummaries(db)
    workspace = createWorkspace(db, work => transact(db, work), now, engineVersion())
    db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now())
  } catch (error) {
    db.close()
    throw error
  }

  const regions = Object.keys(PLACES)
  const rank = r => (regions.includes(r.region_key) ? regions.indexOf(r.region_key) : Infinity)
  const all = db.prepare(`SELECT c.*, i.region_key, i.position, s.posts, s.quality, s.traffic_review FROM creators c
    LEFT JOIN creator_islands i ON i.creator_id = c.id LEFT JOIN creator_summaries s ON s.creator_id = c.id ORDER BY i.position, c.id`)
  const q = {
    addUser: db.prepare('INSERT INTO users (email, password_hash, created_at, role) VALUES (?, ?, ?, ?) ON CONFLICT (email) DO NOTHING'),
    user: db.prepare('SELECT id, email, password_hash FROM users WHERE email = ?'),
    addSession: db.prepare('INSERT INTO sessions (digest, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'),
    session: db.prepare('SELECT u.id, u.email, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.digest = ? AND s.expires_at > ?'),
    dropSession: db.prepare('DELETE FROM sessions WHERE digest = ?'),
    dropStale: db.prepare('DELETE FROM sessions WHERE expires_at <= ?'),
  }

  return {
    workspace,
    forum: createForum(db, now, work => transact(db,work)),
    /** The list, in map order. A creator without an island comes last and is never left out. */
    directory: () => all.all().sort((a, b) => (rank(a) === rank(b) ? 0 : rank(a) - rank(b)))
      .map(row => ({ ...describe(row), posts: row.posts, quality: row.quality, trafficReview: row.traffic_review === 1 })),
    profile: id => profileOf(db, id),
    /** Null when the address is already taken. */
    addUser: (email, hash, role = 'explorer') => {
      const { changes, lastInsertRowid } = q.addUser.run(email, hash, now(), role)
      return changes ? { id: lastInsertRowid, email } : null
    },
    user: email => q.user.get(email),
    addSession(digest, userId, expiresAt) {
      q.dropStale.run(now())
      q.addSession.run(digest, userId, now(), expiresAt)
    },
    session: digest => q.session.get(digest, now()),
    dropSession: digest => q.dropSession.run(digest),
    close: () => db.isOpen && db.close(),
  }
}
