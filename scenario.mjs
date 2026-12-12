import { DAY } from './cases.mjs'

export const fields = (obj,keys) => obj!==null && typeof obj==='object' && !Array.isArray(obj) &&
  Object.keys(obj).every(k=>keys.includes(k))
const list = (v,max,check) => Array.isArray(v) && v.length<=max && v.every(check)
const text = v => typeof v==='string' && v.length<=2000
export const label = v => text(v) && v.trim()!==''
const key = v => Number.isSafeInteger(v) || (label(v) && v.length<=128)
const timestamp = v => Number.isSafeInteger(v) && v>=0 && v<Date.UTC(10000,0,1)
const botFlag = row => row.bot===undefined || typeof row.bot==='boolean'
const metrics = ['views','seconds','follows','shares','clicks','actions']
const origins = ['generated','assisted','documented','unknown']

function validFeed(row) {
  return fields(row,['id','publisher','origin','disclosure','requests','bot']) &&
    key(row.id) && key(row.publisher) && origins.includes(row.origin) && botFlag(row) &&
    (row.disclosure===undefined || text(row.disclosure)) &&
    list(row.requests,256,r=>fields(r,['user','text','bot']) && key(r.user) && text(r.text) && botFlag(r))
}

// Keep validation messages independent of submitted identifiers and text.
export function scenarioError(profile) {
  const optional = ['name','role','format','goal']
  if (!fields(profile,['id','fictional','topic','medium','periods','options',...optional]) ||
      profile.id!=='demo' || profile.fictional!==true || !label(profile.topic) || !label(profile.medium) ||
      optional.some(k=>profile[k]!==undefined && !text(profile[k])))
    return 'Use the fictional demo template with a topic and medium.'
  if (!list(profile.options,32,o=>list(o,6,text) && o.length>=5 && label(o[0]) && label(o[1])))
    return 'Use at most 32 options with a topic, title, partner, caution, action and optional conflict.'
  const {periods} = profile
  if (!list(periods,2,p=>fields(p,['start','posts','replies','traffic','feed']) &&
      timestamp(p.start) && timestamp(p.start+35*DAY-1)) || periods.length!==2 ||
      periods[1].start-periods[0].start!==28*DAY)
    return 'Provide two period starts in epoch milliseconds exactly 28 days apart.'
  for (const p of periods) {
    if (!list(p.posts,256,r=>fields(r,['id','at']) && key(r.id) && timestamp(r.at)))
      return 'Provide at most 256 posts per period with an ID and publication time.'
    if (!list(p.replies,5000,r=>fields(r,['id','post','user','text','time','bot']) && key(r.id) &&
        key(r.post) && key(r.user) && text(r.text) && timestamp(r.time) && botFlag(r)))
      return 'Check reply fields and times. Use at most 5000 replies per period.'
    if (!fields(p.traffic,metrics) || !metrics.every(k=>p.traffic[k]===null ||
        (Number.isFinite(p.traffic[k]) && p.traffic[k]>=0)))
      return 'Include all six traffic metrics. Use a nonnegative number or null for each.'
    if (!list(p.feed,2000,validFeed))
      return 'Check feed fields and origins. Use at most 2000 posts and 256 requests per post.'
  }
}
