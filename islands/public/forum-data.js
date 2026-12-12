/**
 * The feed comes from the server, where islands/feed.mjs makes it from the same event logs
 * as the islands. To connect another recommendation service, replace the body of loadFeed().
 * Posts arrive ranked.
 *
 * feed:   { posts, people, plans }
 * post:   { id, by, at, text, likes, stats, reviews, voices }
 * stats:  three to six of these, most important first, in any mix
 *   { kind: 'crowd', people, noise }          answers counted and set aside
 *   { kind: 'index', score }                  the earlier rate is 100
 *   { kind: 'bars', values, was }             answers per post, and the earlier rate
 *   { kind: 'back', back, of }                earlier accounts that came back
 *   { kind: 'growth', raw, real }             growth in %, before and after the filter
 *   { kind: 'change', what, from, to }        what: views, seconds, follows, shares or clicks
 *   { kind: 'ask', text, accounts }           what people ask for
 *   { kind: 'market', documented, assisted, unknown, generated }
 *   { kind: 'path', steps }                   episodes of the series, oldest first
 * review: { by, stars, text }                 written by another creator
 * voice:  { text, times }                     what fans wrote most often, from the event log
 * people: creator ids to suggest
 * plan:   { by, title, note }                 the next step with the most requests
 */
export const loadFeed = get => get('/api/feed')

/**
 * What people saved in this FAITH, ten posts at a time, newest first.
 * forum: { page, limit, total, items, demo }
 * item:  { id, at, text, mine, shared, author, likes, liked, reviews }  likes are counted, never scripted
 * demo:  { id, liked, review }                what this account added to an example post
 */
export const forumPage = page => '/api/forum?page=' + page
export const NO_FORUM = { page: 1, limit: 10, total: 0, items: [], demo: [] }
