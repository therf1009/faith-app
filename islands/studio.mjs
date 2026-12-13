// Private creator tools stay separate from the Phase 2 comparison. Topic
// evidence follows one account, format and distribution, even after a switch.
import { Refusal } from './auth.mjs'
import { validateEvidence, insights } from './insights.mjs'
import { createPreparation } from './preparation.mjs'
import { createPartnerships } from './partnerships.mjs'

const exercise = {
  start:'2026-08-01', fictional:true, topics:[
    {
      name:'Art', returning:60, returningViewers:200,
      prior:{posts:5,views:1000,viewers:500,responses:100,responders:80,supporters:20,aiAdded:null,aiLost:null},
      current:{posts:5,views:1500,viewers:600,responses:125,responders:100,supporters:30,aiAdded:null,aiLost:null,basis:'experiment',
        split:{randomized:true,disjoint:true,segments:[
          {slotsPerArm:1000,withAI:500,control:380},{slotsPerArm:800,withAI:210,control:250},
        ]}},
    },
    {
      name:'Music', returning:24, returningViewers:null,
      prior:{posts:6,views:2400,viewers:null,responses:90,responders:60,supporters:18,aiAdded:null,aiLost:null},
      current:{posts:8,views:2560,viewers:null,responses:144,responders:90,supporters:24,aiAdded:null,aiLost:null},
    },
  ],
}
const actions = {
  settings:['kind','interests','collab'], import:['complete','evidence'], example:[], clear:[],
  prepare:[], cancel:[], dismiss:[],
}
const check = (ok, message, status = 400) => { if (!ok) throw new Refusal(status,message) }
const pause = 'Leave Collab before switching profile type, account or fictional status. This will remove shared conversations and reviews.'
const requireHome = row => check(row, 'Set up a profile and grant local processing permission first.', 403)

function parseInterests(input) {
  check(Array.isArray(input) && input.length <= 8,'Choose up to eight interests.')
  const list = input.map(v => {
    const item = typeof v === 'string' && v.normalize('NFKC').trim().replace(/ +/g,' ')
    check(item && item.length <= 32 && !/[\p{C}\p{Zl}\p{Zp}<>]/u.test(item),'Use short interest names of 1–32 characters.')
    return item
  })
  check(new Set(list.map(s=>s.toLowerCase())).size === list.length,'Use each interest only once.')
  return list
}

// The original full fictional engine records a distinct responder cohort.
// Anonymous Phase 2 totals cannot be inverted to reconstruct that cohort.
function fromSeries({ source, result:r }) {
  if (!['sample','fictional'].includes(source) || !r?.loyalty || !r.topic?.trim() ||
      r.topic.length > 48 || /[\p{C}<>]/u.test(r.topic)) return null
  const side = (p, responders) => ({
    posts:p.posts, responses:p.filtered, responders, viewers:null,
    // Legacy traffic counters have no per-release observation window.
    views:null,
    supporters:null, aiAdded:null, aiLost:null,
  })
  return { start:r.prior.start, fictional:true, topics:[{
    name:r.topic.trim(), prior:side(r.prior,r.loyalty.previous), current:side(r.current,r.loyalty.current),
    returning:r.loyalty.returning, returningViewers:null,
  }] }
}

export function createStudio(db, now, transaction, evidence, refresh) {
  const owner = db.prepare(`SELECT w.*,u.revision,s.kind,s.interests,s.collab,
    c.id AS channel FROM workspaces w JOIN users u ON u.id=w.user_id
    LEFT JOIN studio_settings s ON s.user_id=w.user_id
    LEFT JOIN channels c ON c.user_id=w.user_id AND c.chosen=1 WHERE w.user_id=?`)
  const sources = db.prepare('SELECT platform,genres FROM channels WHERE user_id=? ORDER BY rowid')
  const override = db.prepare('SELECT source,evidence FROM studio_topics WHERE channel_id=?')
  const active = db.prepare('SELECT state FROM island_preparations WHERE user_id=?')
  const store = db.prepare(`INSERT INTO studio_settings(user_id,kind,interests,collab) VALUES (?,?,?,?)
    ON CONFLICT(user_id) DO UPDATE SET kind=excluded.kind,interests=excluded.interests,collab=excluded.collab`)
  const upsert = db.prepare(`INSERT INTO studio_topics(channel_id,source,evidence) VALUES (?,?,?)
    ON CONFLICT(channel_id) DO UPDATE SET source=excluded.source,evidence=excluded.evidence`)

  function details(home) {
    const saved = home.channel && override.get(home.channel)
    const series = !saved && home.channel ? evidence.read(home.channel) : null
    const input = saved ? JSON.parse(saved.evidence) : series && fromSeries(series)
    // Even a sample that cannot support the overlap measure has provenance.
    const fictional = input?.fictional ?? Boolean(series?.fictional || ['sample','fictional'].includes(series?.source))
    const kind = home.kind ?? 'creator'
    return {
      revision:home.revision, kind, interests:JSON.parse(home.interests ?? '[]'), collab:Boolean(home.collab),
      primary:home.channel, source:saved?.source ?? (input ? 'series' : 'empty'),
      fictional, start:input?.start ?? null,
      report:input ? insights(input,kind === 'artist') : { topics:[], leader:null },
    }
  }

  const links = createPartnerships(db,now,user => {
    const home = owner.get(user)
    if (!home?.listed || !home.collab) return null
    const { kind,interests,fictional,report } = details(home)
    const topics = kind === 'brand'
      ? [...report.topics, ...interests.map(name=>({name}))] : report.topics
    return { kind, interests, topics, fictional }
  })

  const jobs = createPreparation(db,now,user => {
    const home = owner.get(user)
    if (!home) return null
    const { report,fictional } = details(home)
    const accounts = sources.all(user).map(a => ({platform:a.platform,genres:JSON.parse(a.genres)}))
    // The public card id must not let a visitor reproduce the hash of a
    // guessed private topic. The general decorative theme is still visible.
    return { home:{...home,member_id:home.prepared_seed ?? home.member_id},accounts,leader:report.leader,fictional }
  })
  function progress(user) {
    const before = active.get(user)?.state
    const job = jobs.read(user)
    if (before !== job?.state && (before === 'ready' || job?.state === 'ready')) refresh(user)
    return job
  }
  function context(user) {
    const home = owner.get(user)
    return home?.collab ? details(home) : null
  }
  // A membership opt-in cannot silently cross an evidence boundary. Unlisting
  // removes both participants' messages by the existing listing cascade.
  function afterWorkspace(user,before,data) {
    if (data.action === 'revoke') return
    if (data.action === 'visibility') {
      if (!data.listed) db.prepare('UPDATE studio_settings SET collab=0 WHERE user_id=?').run(user)
      return
    }
    const home = owner.get(user)
    if (before && (home.channel !== before.primary || details(home).fictional !== before.fictional)) {
      throw new Refusal(409,pause)
    }
    if (active.get(user) && (['setup','add','edit','design','remove','primary'].includes(data.action) ||
        (home.channel === data.id && !override.get(home.channel)))) {
      jobs.clear(user)
      refresh(user)
    }
  }
  function change(user, data) {
    return transaction(() => {
      const home = owner.get(user)
      requireHome(home)
      const op = data?.action
      check(typeof op === 'string' && Object.hasOwn(actions,op) &&
        Object.keys(data).every(k=>['action','revision',...actions[op]].includes(k)), 'Check the creator tool fields.')
      check(Number.isSafeInteger(data.revision) && data.revision === home.revision,'Reload My space before saving.',409)
      if (op === 'settings') {
        check(['brand','creator','artist'].includes(data.kind) && typeof data.collab==='boolean','Choose your role and Collab preference.')
        const interests = parseInterests(data.interests)
        check(!data.collab || home.listed,'List your island before joining Collab.',403)
        if (home.collab && data.collab && data.kind !== home.kind) throw new Refusal(409,pause)
        if (!data.collab) links.clear(user)
        store.run(user,data.kind,JSON.stringify(interests),Number(data.collab))
      } else if (['import','example','clear'].includes(op)) {
        const before = context(user)
        check(home.channel, 'Add a primary account first.')
        if (op === 'clear') db.prepare('DELETE FROM studio_topics WHERE channel_id=?').run(home.channel)
        else {
          check(op === 'example' || data.complete === true, 'Confirm permission and comparable first-week coverage.')
          const valid = validateEvidence(op === 'example' ? exercise : data.evidence,now())
          upsert.run(home.channel,op,JSON.stringify(valid))
        }
        if (before && details(home).fictional !== before.fictional) throw new Refusal(409,pause)
        jobs.clear(user)
        refresh(user)
      } else if (op === 'prepare') {
        db.prepare('UPDATE workspaces SET prepared_seed=lower(hex(randomblob(24))) WHERE user_id=? AND prepared_seed IS NULL').run(user)
        jobs.start(user)
        refresh(user)
      } else if (op === 'dismiss') jobs.dismiss(user)
      else jobs.cancel(user)
      db.prepare('UPDATE users SET revision=revision+1 WHERE id=?').run(user)
      return { ...details(owner.get(user)),job:jobs.read(user,false) }
    })
  }
  return {
    change, context, afterWorkspace,
    example(user) { requireHome(owner.get(user)); return structuredClone(exercise) },
    readyIsland(user) { return active.get(user)?.state === 'ready' ? jobs.read(user,false)?.island : null },
    unread(user) { return active.get(user)?.state === 'ready' && Boolean(jobs.read(user,false)?.unread) },
    read(user) {
      return transaction(() => {
        const home = owner.get(user)
        requireHome(home)
        return { ...details(home),job:progress(user) }
      })
    },
    collab(user, data) {
      return transaction(() => {
        requireHome(owner.get(user))
        return data === undefined ? links.read(user) : links.change(user,data)
      })
    },
    pending:() => db.prepare("SELECT user_id FROM island_preparations WHERE state IN ('queued','preparing')").all().map(row=>row.user_id),
    advance:user => transaction(() => progress(user)),
  }
}
