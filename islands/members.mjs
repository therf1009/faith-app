import { Refusal } from './auth.mjs'
import { identity } from './design.mjs'

const fold = s => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim()
const filters = ['id','q','genre','platform','following','limit','page']
const invalid = () => { throw new Refusal(400, 'Check the member filters and page size.') }
const pageNumber = (text, max) => {
  if (!/^[1-9]\d*$/.test(text) || Number(text) > max) invalid()
  return Number(text)
}

const CARD_VERSION = 2
export function createMembers(db, transaction, readyIsland = () => null) {
  // Only rebuild the opt-in projection for a changed profile or card format.
  // This service never reads credentials, goals, handles, counts or event logs.
  const profile = db.prepare('SELECT member_id, name, craft, listed, island_choice FROM workspaces WHERE user_id = ?')
  const sources = db.prepare('SELECT platform, genres FROM channels WHERE user_id = ? ORDER BY rowid')
  const upsert = db.prepare(`INSERT INTO member_cards (id,user_id,sort_key,search,card,card_version) VALUES (?,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET sort_key=excluded.sort_key, search=excluded.search,
      card=excluded.card, card_version=excluded.card_version`)
  const topic = db.prepare('INSERT OR IGNORE INTO member_topics (member_id,platform,genre) VALUES (?,?,?)')

  function refresh(user) {
    const home = profile.get(user)
    if (!home?.listed) {
      db.prepare('DELETE FROM member_cards WHERE user_id = ?').run(user)
      return
    }
    const accounts = sources.all(user).map(a => ({ platform: a.platform, genres: JSON.parse(a.genres) }))
    const { member_id: id, name, craft } = home
    const { platforms, genres, career, island: preview } = identity(home, accounts)
    const island = readyIsland(user) ?? preview
    const search = fold([name, craft, ...platforms, ...genres].join(' '))
    upsert.run(id, user, fold(name), search, JSON.stringify({ id, name, craft, platforms, genres, career, island }), CARD_VERSION)
    db.prepare('DELETE FROM member_topics WHERE member_id = ?').run(id)
    for (const a of accounts) for (const g of a.genres) topic.run(id, fold(a.platform), fold(g))
  }

  function list(user, params) {
    for (const [k,v] of params) {
      if (!filters.includes(k) || v.length > 100 || params.getAll(k).length > 1 || /\p{Cc}/u.test(v)) invalid()
    }
    const page = pageNumber(params.get('page') ?? '1', 1e6)
    const limit = pageNumber(params.get('limit') ?? '12', 20)
    const following = params.get('following') ?? '0'
    if (!['0','1'].includes(following)) invalid()
    const where = [], values = [user]
    if (params.has('id')) {
      where.push('c.id = ?')
      values.push(params.get('id'))
    }
    if (following === '1') where.push('f.member_id IS NOT NULL')
    const terms = fold(params.get('q') ?? '').split(/\s+/).filter(Boolean)
    for (const term of terms) {
      where.push('instr(c.search, ?) > 0')
      values.push(term)
    }
    // A platform and genre must both occur on the same account.
    const topics = []
    for (const key of ['platform','genre']) {
      const term = fold(params.get(key) ?? '')
      if (term) {
        topics.push('t.' + key + ' = ?')
        values.push(term)
      }
    }
    if (topics.length) where.push('EXISTS (SELECT 1 FROM member_topics t WHERE t.member_id = c.id AND ' + topics.join(' AND ') + ')')
    const from = ` FROM member_cards c LEFT JOIN follows f ON f.member_id = c.id AND f.user_id = ?` +
      (where.length ? ' WHERE ' + where.join(' AND ') : '')
    const { total } = db.prepare('SELECT count(*) total' + from).get(...values)
    const rows = db.prepare('SELECT c.user_id, c.card, f.member_id' + from + ' ORDER BY c.sort_key, c.id LIMIT ? OFFSET ?')
      .all(...values, limit, (page - 1) * limit)
    const items = rows.map(r => ({ ...JSON.parse(r.card), mine: r.user_id === user, following: r.member_id != null }))
    return { page, limit, total, items }
  }

  function follow(user, data) {
    if (typeof data?.id !== 'string' || typeof data?.following !== 'boolean' || Object.keys(data).length !== 2) {
      throw new Refusal(400, 'Choose a member and a follow setting.')
    }
    const card = db.prepare('SELECT user_id FROM member_cards WHERE id = ?').get(data.id)
    if (!card) throw new Refusal(404, 'This member is unavailable.')
    if (card.user_id === user) throw new Refusal(400, 'Choose another creator to follow.')
    if (data.following) db.prepare('INSERT OR IGNORE INTO follows(user_id,member_id) VALUES (?,?)').run(user, data.id)
    else db.prepare('DELETE FROM follows WHERE user_id = ? AND member_id = ?').run(user, data.id)
    return { following: data.following }
  }
  // Update in place. A delete/reinsert would cascade to followers and shared
  // Forum activity. Private workspaces have no card and are never selected.
  const stale = db.prepare('SELECT user_id FROM member_cards WHERE card_version < ?')
  if (stale.get(CARD_VERSION)) transaction(() => {
    for (const {user_id} of stale.all(CARD_VERSION)) refresh(user_id)
  })
  return { refresh, list, follow }
}
