// Reads and checks the fictional roster before anything reaches the database. Nothing is
// loaded until loadSeed() is called, and that happens once per data folder.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PLACES } from './places.mjs'

const SEED_DIR = fileURLToPath(new URL('../data/synthetic-creators/', import.meta.url))

export const checksum = text => createHash('sha256').update(text).digest('hex')
/** Git may write these files with Windows line ends. The stored copy is the same everywhere. */
export const readText = path => readFileSync(path, 'utf8').replaceAll('\r\n', '\n')

function check(ok, message) {
  if (!ok) throw new Error('The fictional roster could not be imported. ' + message)
}
const words = value => typeof value === 'string' && value.trim() !== ''

function checkCreator(p) {
  check(p && typeof p === 'object' && /^[a-z0-9-]+$/.test(p.id), 'A creator has no usable id.')
  check(p.fictional === true, `${p.id} is not marked as fictional.`)
  for (const key of ['name', 'role', 'platform', 'city', 'format', 'series', 'background', 'product', 'event', 'goal']) check(words(p[key]), `${p.id} has no ${key}.`)
  check(Number.isSafeInteger(p.followers) && p.followers >= 0, `${p.id} has no valid follower count.`)
  check(Array.isArray(p.topics) && p.topics.length && p.topics.every(words), `${p.id} has no topics.`)
  check(/^datasets\/[a-z0-9-]+\.json$/.test(p.dataset), `${p.id} points outside the datasets folder.`)
}

/** Only the shape is checked. Duplicates, late replies and gaps are part of the cases. */
function checkLog(p, log) {
  check(log?.fictional === true && log.id === 'demo', `The event log of ${p.id} is not a fictional log.`)
  check(log.name === p.name && log.role === p.role && log.goal === p.goal && log.topic === p.series && log.format === `${p.platform} ${p.format}`, `The event log of ${p.id} describes somebody else.`)
  check(words(log.medium) && Array.isArray(log.options) && log.options.every(Array.isArray), `The event log of ${p.id} has no list of offers.`)
  check(Array.isArray(log.periods) && log.periods.length === 2, `The event log of ${p.id} needs two periods.`)
  for (const period of log.periods) {
    check(Number.isFinite(period?.start) && period.traffic && typeof period.traffic === 'object', `A period of ${p.id} is incomplete.`)
    for (const key of ['posts', 'replies', 'feed']) check(Array.isArray(period[key]), `A period of ${p.id} has no ${key}.`)
  }
}

/** Everything the database needs, in map order, or an error that names the problem. */
export function loadSeed(dir = SEED_DIR) {
  const text = readText(join(dir, 'creators.json'))
  const roster = JSON.parse(text)
  check(Array.isArray(roster) && roster.length, 'The roster is empty.')
  roster.forEach(checkCreator)
  const ids = new Set(roster.map(p => p.id))
  check(ids.size === roster.length, 'Two creators share an id.')
  check(new Set(roster.map(p => p.dataset)).size === roster.length, 'Two creators share an event log.')

  const islands = new Map(Object.entries(PLACES).flatMap(([region, list]) => list.map((id, position) => [id, { region, position, theme: id }])))
  for (const id of islands.keys()) check(ids.has(id), `The island of ${id} has no creator.`)

  const creators = roster.map(p => {
    const raw = readText(join(dir, p.dataset))
    checkLog(p, JSON.parse(raw))
    return { roster: p, log: raw, checksum: checksum(raw), island: islands.get(p.id) ?? null }
  })
  return { creators, checksum: checksum(text + creators.map(c => c.checksum).join()) }
}
