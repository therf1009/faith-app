import { randomUUID } from 'node:crypto'
import { Refusal } from './auth.mjs'

// The listing is the lifetime of a relationship. Either side can remove
// their listing. SQLite erases that pair's messages and both reviews too.
export const PARTNERSHIP_SQL = `
  CREATE TABLE partnerships (
    id TEXT PRIMARY KEY,
    inviter INTEGER NOT NULL REFERENCES member_cards(user_id) ON DELETE CASCADE,
    recipient INTEGER NOT NULL REFERENCES member_cards(user_id) ON DELETE CASCADE,
    inviter_kind TEXT NOT NULL,
    recipient_kind TEXT NOT NULL,
    fictional INTEGER NOT NULL CHECK (fictional IN (0,1)),
    topic TEXT NOT NULL,
    unit TEXT NOT NULL CHECK (unit IN ('signups','responses','attendees','sales')),
    state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','active','review','renewed','ended')),
    version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
    inviter_review TEXT CHECK (inviter_review IS NULL OR json_valid(inviter_review)),
    recipient_review TEXT CHECK (recipient_review IS NULL OR json_valid(recipient_review)),
    updated_at INTEGER NOT NULL,
    CHECK (inviter <> recipient)
  ) STRICT;
  CREATE INDEX by_inviter ON partnerships(inviter);
  CREATE INDEX by_recipient ON partnerships(recipient);
  CREATE UNIQUE INDEX partnership_pair ON partnerships(min(inviter, recipient), max(inviter, recipient));
  CREATE TABLE partnership_messages (
    id INTEGER PRIMARY KEY,
    partnership_id TEXT NOT NULL REFERENCES partnerships(id) ON DELETE CASCADE,
    from_inviter INTEGER NOT NULL CHECK (from_inviter IN (0,1)),
    body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 280),
    sent_at INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX partnership_thread ON partnership_messages(partnership_id, id);
`

const fold = s => s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().trim().replace(/\s+/gu,' ')
const validKind = kind => ['brand', 'creator', 'artist'].includes(kind)
const count = n => Number.isSafeInteger(n) && n >= 0
const outcome = n => count(n) && n <= 1_000_000_000
const percent = n => Number.isFinite(n) && n >= 0 && n <= 100
const noAccess = () => { throw new Refusal(404, 'This partnership is unavailable.') }
const stale = () => { throw new Refusal(409, 'Reload Collab and check the latest partnership details.') }
const invalid = () => { throw new Refusal(400, 'Check the partnership fields.') }
const fields = {
  invite:['member','topic','unit'], accept:['id','version'], end:['id','version'],
  message:['id','version','text'], review:['id','version','before','after','decision'],
}

// Describe each partner's direction. Summing could hide one partner's loss.
// The two renewal decisions remain independent of these self-reported counts.
function outlook(unit, mine, theirs) {
  if (!mine || !theirs) return null
  const label = { signups:'sign-ups', responses:'responses', attendees:'attendance', sales:'sales' }[unit]
  const direction = n => n > 0 ? 'rose' : n < 0 ? 'fell' : 'stayed flat'
  const high = direction(Math.max(mine.change,theirs.change))
  const low = direction(Math.min(mine.change,theirs.change))
  const change = high === low ? high+' for both partners' : high+' for one partner and '+low+' for the other'
  return 'Reported '+label+' '+change+'. Counts alone cannot establish cause or value after costs.'
}

// A capped discovery heuristic, never published or used for Scout or the
// personal index. Strong potential and recurring responses outweigh reach.
// Recurring viewers and recurring responders are different populations.
function evidence(t) {
  if (!percent(t.potential) || !percent(t.loyalty) || !count(t.returning) ||
      !(t.current?.views > 0 && t.current.posts > 0) || !['rising','steady','falling'].includes(t.trend)) return null
  const views = t.current.views / t.current.posts
  const trend = { rising: 1, steady: .5, falling: 0 }[t.trend]
  const viewers = percent(t.viewerLoyalty) && count(t.returningViewers) ?
    .05 * t.viewerLoyalty / 100 + .05 * t.returningViewers / (t.returningViewers + 10) : 0
  return .45 * t.potential / 100 + .2 * t.loyalty / 100 + .1 * t.returning / (t.returning + 10)
    + .1 * trend + .05 * views / (views + 1000) + viewers
}

function bestTopic(a, b, required) {
  if (a.fictional !== b.fictional || (a.kind === 'brand' && b.kind === 'brand')) return null
  let best = null
  // Inspect each pair because two distinct spellings can fold to the same key.
  for (const t of a.topics) for (const other of b.topics) {
    const key = fold(t.name)
    if (!key || key !== fold(other.name) || (required && key !== fold(required))) continue
    const points = []
    if (a.kind !== 'brand') points.push(evidence(t))
    if (b.kind !== 'brand') points.push(evidence(other))
    if (points.includes(null)) continue
    const score = points.reduce((s,n) => s + n, 0) / points.length
    if (!best || score > best.score || (score === best.score && key < best.key)) best = { topic:t.name, key, score }
  }
  return best
}

// getProfile is a synchronous, consent-gated lookup of reviewed summaries.
// The caller wraps change and clear in the same transaction as consent edits.
export function createPartnerships(db, now, getProfile) {
  const cards = db.prepare('SELECT user_id, id, card FROM member_cards')
  const card = db.prepare('SELECT user_id, id, card FROM member_cards WHERE user_id = ?')
  const links = db.prepare('SELECT * FROM partnerships WHERE inviter = ? OR recipient = ? ORDER BY updated_at DESC, rowid DESC')
  const erase = db.prepare('DELETE FROM partnerships WHERE inviter = ? OR recipient = ?')
  const messages = db.prepare('SELECT from_inviter, body, sent_at FROM partnership_messages WHERE partnership_id = ? ORDER BY id')
  const send = db.prepare('INSERT INTO partnership_messages (partnership_id, from_inviter, body, sent_at) VALUES (?,?,?,?)')
  const invite = db.prepare(`INSERT INTO partnerships
    (id,inviter,recipient,inviter_kind,recipient_kind,fictional,topic,unit,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?)`)
  const update = db.prepare(`UPDATE partnerships SET version = version + 1, state = ?, updated_at = ?,
    inviter_review = ?, recipient_review = ? WHERE id = ? AND version = ?`)

  function member(row) {
    if (!row) return null
    const p = getProfile(row.user_id)
    if (!p || !validKind(p.kind) || typeof p.fictional !== 'boolean') return null
    const { name } = JSON.parse(row.card)
    return { user:row.user_id, display:{ id:row.id, name, kind:p.kind }, profile:p }
  }

  function partner(me, link) {
    const incoming = link.recipient === me.user
    const other = member(card.get(incoming ? link.inviter : link.recipient))
    // Never bridge changed identities, or fictional and real participation.
    if (!other || me.profile.fictional !== Boolean(link.fictional) || me.profile.fictional !== other.profile.fictional ||
      me.profile.kind !== (incoming ? link.recipient_kind : link.inviter_kind) ||
      other.profile.kind !== (incoming ? link.inviter_kind : link.recipient_kind)) return null
    return other
  }

  function matches(me, existing) {
    const skip = new Set([me.user])
    for (const row of existing) { skip.add(row.inviter); skip.add(row.recipient) }
    const ranked = []
    for (const row of cards.iterate()) {
      if (skip.has(row.user_id)) continue
      const other = member(row)
      if (!other) continue
      const best = bestTopic(me.profile, other.profile)
      if (!best) continue
      const interests = new Set(other.profile.interests.map(fold))
      const mine = new Map(me.profile.interests.map(i => [fold(i), i]))
      const common = [...mine].filter(([key]) => key && interests.has(key)).map(([,label]) => label)
      // Three shared interests reach the cap. No unshared labels leave the service.
      const rank = .85 * best.score + .15 * Math.min(1, common.length / 3)
      ranked.push({ rank, other, match:{ ...other.display, topic:best.topic, common } })
    }
    return ranked.sort((a,b) => b.rank - a.rank || a.match.id.localeCompare(b.match.id)).slice(0,12)
  }

  function read(user) {
    const me = member(card.get(user))
    if (!me) return { available:false, fictional:false, matches:[], partnerships:[] }
    const rows = links.all(user,user)
    const partnerships = []
    for (const row of rows) {
      const other = partner(me, row)
      if (!other) continue
      const { id, version, topic, unit, state } = row
      const incoming = row.recipient === user
      const thread = messages.all(id).map(m => ({
        mine: Boolean(m.from_inviter) !== incoming, text:m.body, at:m.sent_at,
      }))
      const mine = JSON.parse(incoming ? row.recipient_review : row.inviter_review)
      const theirs = JSON.parse(incoming ? row.inviter_review : row.recipient_review)
      partnerships.push({
        id, version, partner:other.display, topic, unit, state, incoming, messages:thread,
        mine, theirs, outlook:outlook(unit, mine, theirs),
      })
    }
    return { available:true, fictional:me.profile.fictional, matches:matches(me, rows).map(r => r.match), partnerships }
  }

  function change(user, data) {
    if (typeof data?.action !== 'string' || !Object.hasOwn(fields, data.action)) invalid()
    const { action, version, id } = data
    if (Object.keys(data).length !== fields[action].length + 1 || !fields[action].every(k => Object.hasOwn(data,k))) invalid()
    const me = member(card.get(user))
    if (!me) throw new Refusal(403, 'List your profile and opt into Collab first.')
    const rows = links.all(user,user)
    if (action === 'invite') {
      if (typeof data.member !== 'string' || typeof data.topic !== 'string' ||
        !['signups','responses','attendees','sales'].includes(data.unit)) invalid()
      // Recompute the same private shortlist before authorizing a request.
      const match = matches(me,rows).find(p => p.match.id === data.member && p.match.topic === data.topic)
      if (!match) stale()
      invite.run(randomUUID(), user, match.other.user, me.profile.kind, match.other.profile.kind,
        Number(me.profile.fictional), data.topic, data.unit, now())
      return read(user)
    }
    if (typeof id !== 'string' || !Number.isSafeInteger(version) || version < 1) invalid()
    const row = rows.find(r => r.id === id)
    if (!row) noAccess()
    const other = partner(me, row)
    if (!other) noAccess()
    if (row.version !== version || row.state === 'ended') stale()
    const incoming = row.recipient === user
    if (action === 'end') row.state = 'ended'
    if (action === 'accept') {
      if (!incoming) throw new Refusal(403, 'Only the invited member can accept.')
      if (row.state !== 'pending' || !bestTopic(me.profile,other.profile,row.topic)) stale()
      row.state = 'active'
    }
    if (action === 'message') {
      if (row.state === 'pending') stale()
      const text = typeof data.text === 'string' && data.text.normalize('NFC').trim()
      if (!text || text.length > 280 || /[\p{Cc}<>]/u.test(text)) throw new Refusal(400,'Use 1 to 280 characters of plain text.')
      if (messages.all(id).length >= 50) throw new Refusal(409,'This conversation has reached the 50-message limit.')
      send.run(id, Number(!incoming), text, now())
    }
    if (action === 'review') {
      const { before, after, decision } = data
      if (!outcome(before) || !outcome(after) || !['renew','finish'].includes(decision)) invalid()
      const mine = incoming ? 'recipient_review' : 'inviter_review'
      const theirs = incoming ? row.inviter_review : row.recipient_review
      if (!['active','review'].includes(row.state) || row[mine] != null) stale()
      row[mine] = JSON.stringify({ before, after, change:after-before, decision })
      row.state = !theirs ? 'review' :
        decision === 'renew' && JSON.parse(theirs).decision === 'renew' ? 'renewed' : 'ended'
    }
    if (!update.run(row.state, now(), row.inviter_review, row.recipient_review, id, version).changes) stale()
    return read(user)
  }

  return { read, change, clear:user => erase.run(user,user) }
}
