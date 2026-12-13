import { randomUUID } from 'node:crypto'
import { Refusal } from './auth.mjs'
import { createEvidence } from './analysis.mjs'
import { identity, privateCareer } from './design.mjs'
import { createMembers } from './members.mjs'
import { createStudio } from './studio.mjs'

const CONSENT_VERSION = 1
const MAX_CHANNELS = 16
const fields = {
  setup: ['consent', 'name', 'craft', 'goal'],
  add: ['platform', 'handle', 'format', 'distribution', 'genres'],
  edit: ['id', 'handle', 'genres', 'sameAccount'],
  primary: ['id'], remove: ['id'], revoke: ['confirm'],
  sample: ['id', 'sample'], import: ['id', 'scenario'], clear: ['id'],
  summary: ['id', 'complete', 'start', 'prior', 'current'],
  local: ['id', 'complete', 'start', 'fictional', 'prior', 'current', 'disclosures'],
  rules: ['id', 'decisions', 'excludeGenerated'],
  visibility: ['listed'],
  design: ['choice'],
}

export function checkShape(value, allowed) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(k => !allowed.includes(k))) {
    throw new Refusal(400, 'Check the fields and try again.')
  }
}

function label(value, field, max = 48, optional = false) {
  const clean = typeof value === 'string' ? value.normalize('NFC').trim() : null
  if (clean == null || (!clean && !optional) || clean.length > max || /[\p{Cc}\p{Cf}<>]/u.test(clean)) {
    throw new Refusal(400, 'Check the ' + field + ' field. Use plain text up to ' + max + ' characters.', { field })
  }
  return clean.replace(/\s+/gu, ' ')
}

const key = s => s.normalize('NFKC').toLowerCase()
function channel(data) {
  const platform = label(data.platform, 'platform', 32)
  const handle = label(data.handle, 'handle', 64)
  const format = label(data.format, 'format', 32)
  const { distribution } = data
  if (!['organic', 'paid'].includes(distribution)) throw new Refusal(400, 'Choose organic or paid distribution.')
  if (!Array.isArray(data.genres) || !data.genres.length || data.genres.length > 8) throw new Refusal(400, 'Choose one to eight genres.')
  const genres = data.genres.map(g => label(g, 'genre', 32))
  if (new Set(genres.map(key)).size !== genres.length) throw new Refusal(400, 'List each genre only once.')
  const account = key(handle).replace(/^@/, '')
  if (!account || /[\s@/]/u.test(account)) throw new Refusal(400, 'Enter a handle, such as @studio.', { field: 'handle' })
  const scope = JSON.stringify([key(platform), account, key(format), distribution])
  return { scope, platform, handle, format, distribution, genres }
}

export function createWorkspace(db, transaction, now, version) {
  const evidence = createEvidence(db, version, now)
  const studio = createStudio(db, now, transaction, evidence, user => members.refresh(user))
  const members = createMembers(db, transaction, studio.readyIsland)
  const owner = db.prepare('SELECT role, revision FROM users WHERE id = ?')
  const workspace = db.prepare('SELECT * FROM workspaces WHERE user_id = ?')
  const channels = db.prepare('SELECT * FROM channels WHERE user_id = ? ORDER BY rowid')
  const samples = db.prepare('SELECT c.id, c.name, c.platform FROM creators c JOIN creator_datasets d ON d.creator_id = c.id ORDER BY c.name, c.id')

  function read(user) {
    const { role, revision } = owner.get(user)
    const home = workspace.get(user)
    const rows = channels.all(user)
    const accounts = rows.map(({ id, platform, handle, format, distribution, genres }) => ({
      id, platform, handle, format, distribution, genres: JSON.parse(genres),
      ...evidence.read(id),
    }))
    const primary = rows.find(row => row.chosen)?.id ?? null
    const design = home ? identity(home, accounts) : null
    const prepared = home && studio.readyIsland(user)
    if (prepared) {
      design.island = prepared
      design.islandOptions[home.island_choice] = prepared
    }
    return {
      role, revision, consentedAt: home?.consented_at ?? null, listed: Boolean(home?.listed),
      islandUnread:studio.unread(user),
      profile: home ? { name: home.name, craft: home.craft, goal: home.goal } : null,
      primary, accounts, samples: samples.all(), island: design?.island ?? null,
      islandChoice: home?.island_choice ?? null, islandOptions: design?.islandOptions ?? [],
      career: design ? privateCareer(design.career, accounts.find(a => a.id === primary), accounts) : null,
    }
  }

  function current(user, data) {
    if (!Number.isSafeInteger(data.revision)) throw new Refusal(400, 'Send the workspace revision.')
    if (owner.get(user).revision !== data.revision) throw new Refusal(409, 'Reload your workspace and try again.')
  }

  function change(user, data) {
    if (typeof data?.action !== 'string' || !Object.hasOwn(fields, data.action)) throw new Refusal(400, 'Choose a workspace action.')
    checkShape(data, ['action', 'revision', ...fields[data.action]])
    current(user, data)
    if (data.action === 'setup') {
      if (data.consent !== true) throw new Refusal(403, 'Allow local processing before saving a creator profile.')
      const name = label(data.name, 'name')
      const craft = label(data.craft, 'craft', 64)
      const goal = label(data.goal === undefined ? '' : data.goal, 'goal', 180, true)
      db.prepare(`INSERT INTO workspaces (user_id, member_id, name, craft, goal, consented_at, consent_version)
        VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET
          name = excluded.name, craft = excluded.craft, goal = excluded.goal`)
        .run(user, randomUUID(), name, craft, goal, now(), CONSENT_VERSION)
      db.prepare("UPDATE users SET role = 'creator' WHERE id = ?").run(user)
      return
    }
    const home = workspace.get(user)
    if (!home) throw new Refusal(403, 'Complete creator setup and grant permission first.')
    if (data.action === 'design') {
      if (![0,1,2].includes(data.choice)) throw new Refusal(400, 'Choose one of the three island looks.')
      db.prepare('UPDATE workspaces SET island_choice=? WHERE user_id=?').run(data.choice,user)
      return
    }
    if (data.action === 'visibility') {
      if (typeof data.listed !== 'boolean') throw new Refusal(400, 'Choose whether to list your profile.')
      db.prepare('UPDATE workspaces SET listed = ? WHERE user_id = ?').run(Number(data.listed), user)
      return
    }
    if (data.action === 'revoke') {
      if (data.confirm !== true) throw new Refusal(400, 'Confirm removal of your creator profile and activity.')
      db.prepare('DELETE FROM workspaces WHERE user_id = ?').run(user)
      db.prepare("UPDATE users SET role = 'explorer' WHERE id = ?").run(user)
      return
    }
    const rows = channels.all(user)
    if (data.action === 'add') {
      if (rows.length >= MAX_CHANNELS) throw new Refusal(400, 'You can save up to 16 account series.')
      const { scope, platform, handle, format, distribution, genres } = channel(data)
      if (rows.some(row => row.scope === scope)) throw new Refusal(409, 'This account and format are already in your workspace.')
      db.prepare(`INSERT INTO channels (id, user_id, scope, platform, handle, format, distribution, genres, chosen)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(randomUUID(), user, scope, platform, handle, format, distribution, JSON.stringify(genres), rows.length ? 0 : 1)
      return
    }
    const row = rows.find(row => row.id === data.id)
    if (!row) throw new Refusal(404, 'Account unavailable.')
    if (data.action === 'edit') {
      // Reuse the immutable scope from the owned record. An edit cannot
      // move a measured series between platforms, formats or distributions.
      const {scope,handle,genres} = channel({ ...row, handle:data.handle, genres:data.genres })
      if (data.sameAccount !== undefined && typeof data.sameAccount !== 'boolean') {
        throw new Refusal(400, 'Confirm whether this is the same account.')
      }
      if (scope !== row.scope && data.sameAccount !== true) {
        throw new Refusal(400, 'Confirm this is the same account. Add a new account for a different series.')
      }
      if (rows.some(other=>other.id!==row.id && other.scope===scope)) {
        throw new Refusal(409, 'This account and format are already in your workspace.')
      }
      db.prepare('UPDATE channels SET scope=?,handle=?,genres=? WHERE user_id=? AND id=?')
        .run(scope,handle,JSON.stringify(genres),user,row.id)
    } else if (data.action === 'primary') {
      db.prepare('UPDATE channels SET chosen = 0 WHERE user_id = ?').run(user)
      db.prepare('UPDATE channels SET chosen = 1 WHERE user_id = ? AND id = ?').run(user, row.id)
    } else if (data.action === 'remove') {
      db.prepare('DELETE FROM channels WHERE user_id = ? AND id = ?').run(user, row.id)
      if (row.chosen) db.prepare('UPDATE channels SET chosen = 1 WHERE user_id = ? AND id = (SELECT id FROM channels WHERE user_id = ? ORDER BY rowid LIMIT 1)').run(user, user)
    } else evidence.update(row.id, data)
  }

  function update(user, data) {
    return transaction(() => {
      const before = studio.context(user)
      change(user, data)
      studio.afterWorkspace(user, before, data)
      if (['visibility', 'setup', 'add', 'edit', 'remove', 'design'].includes(data.action)) members.refresh(user)
      db.prepare('UPDATE users SET revision = revision + 1 WHERE id = ?').run(user)
      return read(user)
    })
  }
  function review(user, data) {
    checkShape(data, ['revision', 'id', 'decisions', 'excludeGenerated'])
    current(user, data)
    if (!workspace.get(user)) throw new Refusal(403, 'Allow local processing first.')
    const row = channels.all(user).find(row => row.id === data.id)
    if (!row) throw new Refusal(404, 'Account unavailable.')
    return evidence.review(row.id, data)
  }
  return { read, update, review, members, studio }
}
