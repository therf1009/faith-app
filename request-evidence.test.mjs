import test from 'node:test'
import assert from 'node:assert/strict'
import { cases } from './cases.mjs'
import { analyze } from './engine.mjs'
import { match, classifyIntent } from './matching.mjs'

const withdrawals = [
  'Please cancel the concert in Cluj',
  'Please stop asking for another workshop in Cluj',
  'Would you please avoid a meetup in Cluj?',
  'Please skip Cluj this time',
  'Please stop coming to Cluj',
  'Please keep the concert away from Cluj',
  'Please call off the Cluj workshop',
  'Please call the Cluj workshop off',
  'Vă rog să evitați Cluj anul acesta',
  'Vă rog, fără concert în Cluj',
  'FARA concert in Cluj, va rog',
  'Vă rog, opriți concertele din Cluj',
  'Please cancel the show in Cluj and come to Brașov',
]
const invites = [
  'Please play in Cluj this spring',
  'Please stop by Cluj on the tour',
  'Could you make Cluj the next stop?',
  'Când mai veniți la Cluj?',
  'Vrem un concert în Cluj!',
]
const hit = (user,post,text) => ({user,post,text})
const options = [['Cluj','Cluj show'], ['Brașov','Brașov show']]

test('a high model score does not turn a withdrawal into a positive request', () => {
  for (const text of withdrawals) {
    const intent = classifyIntent(text)
    assert.ok(intent.score >= 0.75,text)
    assert.equal(intent.label,'uncertain',text)
    assert.equal(intent.reason,'Withdrawal or mixed intent',text)
  }
  for (const text of invites) assert.equal(classifyIntent(text).label,'request',text)
  for (const text of ['Nu vrem un concert la Cluj','Please don’t come back to Cluj','Please, I cannot attend in Cluj']) {
    assert.equal(classifyIntent(text).reason,'Negation guard')
  }
  assert.equal(classifyIntent('Vă rog să anulați concertul din Cluj').label,'uncertain')
  assert.equal(classifyIntent('Vă rog, renunțați la concertul din Cluj').label,'uncertain')
})

test('apply the same guard to own and external requests without guessing the scope of a mixed reply', () => {
  const refusals = withdrawals.map((text,i) => hit('u'+i,i,text))
  const r = match(options,refusals,refusals)
  assert.equal(r.suggested,null)
  for (const option of r.options) {
    assert.equal(option.own.accounts,0)
    assert.equal(option.own.posts,0)
    assert.equal(option.external,0)
  }
  assert.equal(r.trace.outputs.ownIntents.uncertain,refusals.length)
  assert.equal(r.trace.outputs.externalIntents.uncertain,refusals.length)
  const mixed = match(options,[...refusals, hit('a',1,invites[0]), hit('b',2,invites[3])],
    [...refusals, hit('c',1,invites[4]), hit('c',2,invites[0])])
  assert.equal(mixed.suggested,0)
  assert.equal(mixed.options[0].own.accounts,2)
  assert.equal(mixed.options[0].external,1)
  assert.equal(mixed.options[1].own.accounts,0)
})

// Isolate wording while holding reply ids, users, post dates, works and traffic fixed.
function run(texts, users = ['a','b'], external = []) {
  const log = structuredClone(cases[0])
  log.options = [log.options[0]]
  const current = log.periods[1]
  current.replies = current.posts.flatMap((p,i) => [
    ...Array.from({length:4},(_,j) => ({id:'base-'+i+'-'+j,post:p.id,user:'regular'+j,time:p.at+500,text:'Thanks'})),
    ...(i<texts.length ? [{id:'new-'+i,post:p.id,user:users[i],time:p.at+1000,text:texts[i]}] : []),
  ])
  current.feed = [{id:'film',publisher:'archive',origin:'unknown',requests:external}]
  return analyze({id:log.id,consent:true},[log])
}

test('replacing two invitations with two refusals changes opportunity eligibility alone', () => {
  const yes = run([invites[0],invites[3]])
  const no = run([withdrawals[0],withdrawals[9]])
  assert.equal(yes.suggested,0)
  assert.equal(no.suggested,null)
  assert.equal(no.options[0].own.accounts,0)
  assert.match(yes.advice.rationale,/possible requests.*2 accounts.*2 .*posts/i)
  assert.match(yes.advice.rationale,/No matching external/i)
  assert.ok(Number.isFinite(yes.score))
  for (const key of ['score','observedGrowth','filteredGrowth','sensitivity','promptSensitivity','loyalty','marketGrowth','unfilteredGrowth','activity']) {
    assert.deepEqual(no[key],yes[key],key)
  }
})

test('one returning requester on two posts remains one account and is described as limited evidence', () => {
  const r = run([invites[0],invites[3]],['same','same'],[hit('visitor','outside',invites[4])])
  assert.equal(r.suggested,0)
  assert.equal(r.options[0].own.accounts,1)
  assert.equal(r.options[0].external,1)
  assert.match(r.advice.rationale,/1 account across 2 .*posts/)
  assert.match(r.advice.rationale,/1 external account\b/)
  assert.match(r.advice.rationale,/wider demand/)
  assert.doesNotMatch(r.advice.rationale,/1 (?:external )?accounts/)
})
