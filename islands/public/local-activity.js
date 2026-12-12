// Keep raw observations in this tab. Only a start date, a fictional flag and
// disjoint anonymous counts leave it, including any optional second count.
import { classify, sampleAt } from './reply-rules.js'

const DAY = 86400000
const MAX_BYTES = 2 * 1024 * 1024
const fields = (item, keys) => item && typeof item === 'object' && !Array.isArray(item) &&
  Object.keys(item).every(k => keys.includes(k))
const alias = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(value)
const check = (ok, message) => { if (!ok) throw new Error(message) }
function instant(text) {
  const ms = typeof text === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(text) ? Date.parse(text) : NaN
  check(Number.isFinite(ms) && new Date(ms).toISOString() === text.replace(/(\d\d:\d\d:\d\d)Z$/,'$1.000Z'),
    'Use a valid UTC time, such as 2026-10-10T12:00:00Z.')
  return ms
}

function countPeriod(period) {
  const { rows, posts } = sampleAt(period,period.start,DAY)
  const labels = classify(rows)
  const groups = new Map(Array.from(posts.keys(), id => [id, new Map()]))
  // Presence masks for all eligible replies by one account on *one* post.
  // An ordinary reply (4) survives any selection. With only automated
  // replies the mask stays zero. Retain the overlap (3) as its own bucket.
  const bits = { automation:0, promotion:1, prompt:2 }
  for(const row of rows) {
    const seen = groups.get(row.post)
    const flag = bits[labels.get(row.id)] ?? 4
    const pair = seen.get(row.user) ?? { all:0, remaining:null, marked:false }
    pair.all |= flag
    // Classify once. A declaration on another reply must not silently change
    // the repeat labels of the replies that remain. Null means no reply left,
    // zero means there is still an automatic reply.
    if (row.disclosedAI === true) pair.marked = true
    else pair.remaining = (pair.remaining ?? 0) | flag
    seen.set(row.user,pair)
  }
  const bucket = mask => mask & 4 ? 0 : mask + 1
  const original = [], alternative = []
  for (const seen of groups.values()) {
    const counts = [0,0,0,0,0]
    const other = [0,0,0,0,0,0]
    for (const pair of seen.values()) {
      counts[bucket(pair.all)]++
      if (pair.marked) other[0]++
      if (pair.remaining !== null) other[1+bucket(pair.remaining)]++
    }
    original.push(counts)
    alternative.push(other)
  }
  return { original, alternative }
}

export const compressPeriod = period => countPeriod(period).original

export function reduceActivity(input, now = Date.now()) {
  check(fields(input,['version','fictional','start','posts']) && input.version === 1 &&
    typeof input.fictional === 'boolean' && Array.isArray(input.posts),
    'Use the FAITH reply template with a version, fictional flag, start day and posts.')
  const { fictional, start } = input
  check(typeof start === 'string' && /^\d{4}-\d\d-\d\d$/.test(start),'Use a start day in YYYY-MM-DD format.')
  const first = instant(start+'T00:00:00Z')
  check(first >= 0 && first + 63*DAY <= now,'Use a complete 56-day period with seven days of follow-up.')
  const periods = [first,first+28*DAY].map(start => ({ start, posts:[], replies:[] }))
  const postIds = new Set(), replyIds = new Set()
  for (const p of input.posts) {
    check(fields(p,['id','at','replies']) && alias(p.id) && !postIds.has(p.id) && Array.isArray(p.replies),
      'Use a unique alias, UTC publication time and replies array for each post.')
    const at = instant(p.at)
    check(at>=first && at<first+56*DAY,'Each post must be in one of the two 28-day periods.')
    const section = periods[at<first+28*DAY ? 0 : 1]
    check(section.posts.length<256 && section.replies.length+p.replies.length<=5000,
      'Use at most 256 posts and 5,000 replies in each period.')
    section.posts.push({ id:p.id, at })
    postIds.add(p.id)
    for (const row of p.replies) {
      check(fields(row,['id','user','time','text','bot','disclosedAI']) && alias(row.id) && !replyIds.has(row.id) &&
        alias(row.user) && typeof row.text==='string' && row.text.trim() && row.text.length<=2000 &&
        (row.bot===undefined || typeof row.bot==='boolean') &&
        (row.disclosedAI===undefined || typeof row.disclosedAI==='boolean'),
        'Check for duplicate reply IDs, missing aliases, empty or long text, extra fields or invalid automation or disclosure flags.')
      const time = instant(row.time)
      check(time>=at,'A reply precedes its post. Check the UTC times.')
      section.replies.push({ id:row.id, user:row.user, post:p.id, time, text:row.text, bot:row.bot, disclosedAI:row.disclosedAI })
      replyIds.add(row.id)
    }
  }
  check(postIds.size,'Include at least one post, even if it has no replies.')
  const [a,b] = periods.map(countPeriod)
  const data = { start, fictional, prior:a.original, current:b.original }
  if ([a,b].some(p=>p.alternative.some(row=>row[0]))) {
    data.disclosures = { prior:a.alternative, current:b.alternative }
  }
  return data
}

export async function localActivity(file) {
  check(file?.size && file.size<=MAX_BYTES,'Choose a FAITH reply file up to 2 MiB.')
  let data
  try { data = JSON.parse((await file.text()).replace(/^\uFEFF/,'')) }
  catch { throw new Error('The reply file could not be read as JSON. Use the downloadable example as a template.') }
  return reduceActivity(data)
}
