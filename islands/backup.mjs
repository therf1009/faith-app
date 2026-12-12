// Makes a copy of the data folder that can be moved to another computer:
//   node islands/backup.mjs [new folder]
// It is safe while the app is running. Open sessions stay behind, accounts and data come along.
import { copyFileSync, existsSync, mkdirSync, readdirSync, realpathSync, renameSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { backup as copy, DatabaseSync } from 'node:sqlite'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { DB_FILE, DEFAULT_DIR, inside, openFile } from './storage.mjs'

const BACKUPS = fileURLToPath(new URL('../faith-backups/', import.meta.url))
const PUBLIC = fileURLToPath(new URL('./public/', import.meta.url))

function verify(db) {
  const answer = db.prepare('PRAGMA integrity_check').all().map(r => r.integrity_check)
  if (answer.join() !== 'ok') throw new Error('The copy is damaged: ' + answer[0])
  if (db.prepare('PRAGMA foreign_key_check').all().length) throw new Error('The copy has records that point at nothing.')
}

/** Pictures are named relative to the data folder. Anything that leads out of it is refused. */
function takeMedia(db, from, to) {
  const missing = []
  for (const { preview_path: path } of db.prepare('SELECT DISTINCT preview_path FROM creator_islands WHERE preview_path IS NOT NULL').all()) {
    const source = resolve(from, path)
    if (path === '' || !inside(from, source) || source === resolve(from, DB_FILE)) throw new Error(`The picture ${path} is not inside the data folder.`)
    if (!existsSync(source)) {
      missing.push(path)
      continue
    }
    if (!inside(realpathSync(from), realpathSync(source))) throw new Error(`The picture ${path} is not inside the data folder.`)
    mkdirSync(dirname(join(to, path)), { recursive: true })
    copyFileSync(source, join(to, path))
  }
  return missing
}

export async function makeBackup({ from = DEFAULT_DIR, to }) {
  const source = join(from, DB_FILE)
  const target = resolve(to)
  if (!existsSync(source)) throw new Error(`There is no FAITH data in ${from}`)
  if (existsSync(target) && readdirSync(target).length) throw new Error(`${target} already has something in it. Choose a new folder. Nothing was changed.`)
  if (inside(from, target) || inside(PUBLIC, target)) throw new Error('Choose a folder outside the data folder and the public files.')

  // The work happens next to the target, so an interrupted copy never looks like a finished one.
  const draft = `${target}.unfinished-${process.pid}`
  mkdirSync(draft, { recursive: true, mode: 0o700 })
  try {
    const live = new DatabaseSync(source, { timeout: 5000 })
    try { await copy(live, join(draft, DB_FILE)) } finally { live.close() }
    const db = openFile(join(draft, DB_FILE))
    let result
    try {
      verify(db)
      // VACUUM rewrites the file, so nothing of the sessions is left in unused pages.
      db.exec('DELETE FROM sessions; VACUUM;')
      verify(db)
      const count = table => db.prepare(`SELECT count(*) AS n FROM ${table}`).get().n
      result = { folder: target, creators: count('creators'), accounts: count('users'), missing: takeMedia(db, from, draft) }
    } finally {
      db.close()
    }
    if (existsSync(target)) rmSync(target, { recursive: true })
    renameSync(draft, target)
    return result
  } catch (error) {
    rmSync(draft, { recursive: true, force: true })
    throw error
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const stamp = new Date().toISOString().slice(0, 19).replace('T', '-').replaceAll(':', '')
  const [to = join(BACKUPS, 'faith-data-' + stamp)] = process.argv.slice(2)
  try {
    const { folder, creators, accounts, missing } = await makeBackup({ from: process.env.FAITH_DATA_DIR ? resolve(process.env.FAITH_DATA_DIR) : undefined, to })
    console.log(`Backup ready: ${folder}\n${creators} creators, ${accounts} account${accounts === 1 ? '' : 's'}, no open sessions. The copy passed its checks.`)
    for (const path of missing) console.warn(`Not found, so not included: ${path}`)
    console.log('It holds email addresses and password hashes. Keep it private.')
  } catch (error) {
    console.error('No backup was made. ' + error.message)
    process.exitCode = 1
  }
}
