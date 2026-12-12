// The Forum stores responses to posts. None of these tables feeds the scoring engine.
import { randomUUID } from 'node:crypto'
import { Refusal } from './auth.mjs'
import { feed } from './feed.mjs'
import { checkShape } from './workspace.mjs'

const demoIds = new Set(feed.posts.map(p => p.id))
const fields = {
  post: ['text', 'shared', 'requestId'], like: ['id', 'liked'], review: ['id', 'stars', 'text', 'shared'],
  unreview: ['id'], delete: ['id'],
}
const unavailable = () => { throw new Refusal(404, 'This post is unavailable.') }
const content = value => {
  const clean = typeof value === 'string' && value.trim().normalize('NFC')
  if (!clean || clean.length > 280 || /[\u0000-\u0008\u000b-\u001f\u007f]/.test(clean)) throw new Refusal(400, 'Write 1 to 280 characters.')
  return clean
}
function author(card) {
  if (!card) return null
  const { id, name, craft } = JSON.parse(card)
  return { id, name, craft }
}

export function createForum(db, now, transaction) {
  const listing = db.prepare('SELECT id FROM member_cards WHERE user_id = ?')
  const existing = db.prepare('SELECT user_id, member_id FROM forum_posts WHERE id = ? AND (user_id = ? OR member_id IS NOT NULL)')
  const currentDemo = db.prepare('SELECT 1 FROM creators WHERE id = ?')
  const liked = db.prepare('SELECT 1 FROM forum_likes WHERE post_id = ? AND user_id = ?')
  const votes = db.prepare('SELECT count(*) n FROM forum_likes WHERE post_id = ?')
  const allRatings = db.prepare('SELECT count(*) AS count, avg(stars) AS average FROM forum_reviews WHERE post_id = ?')
  const receipt = db.prepare(`SELECT r.post_id, p.body, p.member_id
    FROM forum_receipts r LEFT JOIN forum_posts p ON p.id=r.post_id AND p.user_id=r.user_id
    WHERE r.user_id=? AND r.request_id=?`)
  const receiptFor = db.prepare('INSERT INTO forum_receipts (user_id,request_id,post_id) VALUES (?,?,?)')
  const reviews = db.prepare(`SELECT r.user_id,r.body,r.stars,c.card FROM forum_reviews r
    LEFT JOIN member_cards c ON c.id = r.member_id WHERE r.post_id = ?
    ORDER BY r.user_id = ? DESC, r.created_at DESC, r.user_id LIMIT 20`)
  const myReview = db.prepare('SELECT body AS text, stars FROM forum_reviews WHERE post_id = ? AND user_id = ?')
  const availableDemo = id => demoIds.has(id) && currentDemo.get(id.slice(3))

  function list(user, params) {
    const page = params.get('page') ?? '1'
    const following = params.get('following') ?? '0'
    if (!/^[1-9]\d{0,5}$/.test(page) || !['0','1'].includes(following) ||
        [...params.keys()].some(k => !['page','following'].includes(k) || params.getAll(k).length > 1)) {
      throw new Refusal(400, 'Choose a Forum page.')
    }
    const limit = 10
    const scope = following === '1' ? 'p.member_id IN (SELECT member_id FROM follows WHERE user_id=?)' :
      '(p.user_id=? OR p.member_id IS NOT NULL)'
    const { total } = db.prepare('SELECT count(*) total FROM forum_posts p WHERE ' + scope).get(user)
    const pageRows = db.prepare(`SELECT p.*,c.card FROM forum_posts p LEFT JOIN member_cards c ON c.id = p.member_id
      WHERE ${scope} ORDER BY p.created_at DESC, p.id LIMIT ? OFFSET ?`).all(user, limit, (Number(page) - 1) * limit)
    const items = pageRows.map(p => ({
      id: p.id, at: p.created_at, text: p.body, mine: user === p.user_id, shared: Boolean(p.member_id), author: author(p.card),
      likes: votes.get(p.id).n, liked: Boolean(liked.get(p.id, user)),
      reviewStats: allRatings.get(p.id),
      reviews: reviews.all(p.id, user).map(r => ({
        mine: r.user_id === user, author: author(r.card), stars: r.stars, text: r.body,
      })),
    }))
    const demo = []
    for (const id of demoIds) {
      const on = Boolean(liked.get(id, user))
      const review = myReview.get(id, user) ?? null
      if ((on || review) && availableDemo(id)) demo.push({ id, liked: on, review })
    }
    return { page: Number(page), limit, total, items, demo }
  }

  function publishAs(user, shared) {
    if (shared === false) return null
    if (shared !== true) throw new Refusal(400, 'Choose who can read this.')
    const card = listing.get(user)
    if (!card) throw new Refusal(403, 'List your creator profile before sharing with members.')
    return card.id
  }

  function change(user, data) {
    if (typeof data?.action !== 'string' || !Object.hasOwn(fields, data.action)) throw new Refusal(400, 'Choose a Forum action.')
    checkShape(data, ['action', ...fields[data.action]])
    if (data.action === 'post') {
      const { requestId } = data
      if (requestId !== undefined && (typeof requestId !== 'string' ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(requestId))) {
        throw new Refusal(400, 'Use a fresh draft identifier for this post.')
      }
      const text = content(data.text)
      const old = requestId && receipt.get(user,requestId)
      if (old) {
        if (!old.post_id || old.body !== text || Boolean(old.member_id) !== data.shared) {
          throw new Refusal(409, 'This draft has changed or was removed. Check your saved posts before trying again.')
        }
        return { ok:true, id:old.post_id }
      }
      const member = publishAs(user, data.shared)
      const id = randomUUID()
      db.prepare('INSERT INTO forum_posts (id,user_id,member_id,body,created_at) VALUES (?,?,?,?,?)')
        .run(id, user, member, text, now())
      if (requestId) receiptFor.run(user,requestId,id)
      return { ok: true, id }
    }
    const { id, action } = data
    if (typeof id !== 'string') unavailable()
    const post = existing.get(id, user)
    if (!post && !availableDemo(id)) unavailable()
    if (action === 'delete') {
      if (post?.user_id !== user) unavailable()
      db.prepare('DELETE FROM forum_posts WHERE id=? AND user_id=?').run(id, user)
    } else if (action === 'like') {
      if (typeof data.liked !== 'boolean') throw new Refusal(400, 'Choose a like setting.')
      if (data.liked) db.prepare('INSERT OR IGNORE INTO forum_likes(post_id,user_id) VALUES (?,?)').run(id, user)
      else db.prepare('DELETE FROM forum_likes WHERE post_id=? AND user_id=?').run(id, user)
    } else if (action === 'unreview') {
      db.prepare('DELETE FROM forum_reviews WHERE post_id=? AND user_id=?').run(id, user)
    } else {
      if (!Number.isInteger(data.stars) || data.stars < 1 || data.stars > 5) throw new Refusal(400, 'Choose one to five stars.')
      if (data.shared !== Boolean(post?.member_id)) throw new Refusal(400, 'Check who can read this review.')
      const member = publishAs(user, data.shared)
      db.prepare(`INSERT INTO forum_reviews(post_id,user_id,member_id,body,stars,created_at) VALUES (?,?,?,?,?,?)
        ON CONFLICT(post_id,user_id) DO UPDATE SET body=excluded.body, stars=excluded.stars, created_at=excluded.created_at`)
        .run(id, user, member, content(data.text), data.stars, now())
    }
    if (post && (action === 'review' || action === 'unreview')) return { ok:true, reviewStats:allRatings.get(id) }
    return { ok: true }
  }
  // The receipt and the post are either both committed or both rolled back.
  return { list, change: (user,data) => transaction(() => change(user,data)) }
}
