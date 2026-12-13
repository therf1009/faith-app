// Small, original bilingual training set. Fit once at startup without looking
// at any creator, test case, opportunity or partner name.
const training = {
  request: [
    'Please bring back the lessons', 'Would you play another song?',
    'Can we join the workshop?', 'Could we try the duet again?',
    'Please host a meetup', 'Can you review two cameras?',
    'Please show us the basics', 'Let us play too',
    'Când mai veniți pe scenă?', 'Cântați și aici, vă rog!',
    'Mai puneți o piesă?', 'Vrem un concert în cartier'
  ],
  other: [
    'I loved the lesson', 'I liked the last song',
    'That was a wonderful workshop', 'The duet sounded too quiet',
    'This meetup was expensive', 'I tried the camera at home',
    'Good sound and great work', 'That ending made me smile',
    'Mi-a plăcut spectacolul', 'Concertul a fost prea scurt',
    'Piesa mea preferată', 'A fost o seară minunată'
  ]
}
const words = text => String(text ?? '').toLowerCase().normalize('NFD')
  .replace(/\p{M}/gu,'').replace(/https?:\/\/\S+/g,' ')
  .match(/[\p{L}\d]+/gu) ?? []
const ignored = new Set('a an the at to in for and of it this un o la pe si de cu'.split(' '))
const features = text => [...new Set(words(text).filter(w=>!ignored.has(w)))]
const vocabulary = new Set()
function train(samples) {
  const counts = new Map()
  let total = 0
  for (const sample of samples) {
    for (const word of features(sample)) {
      vocabulary.add(word)
      counts.set(word,(counts.get(word) ?? 0)+1)
      total++
    }
  }
  return {counts,total}
}

// Multinomial Naive Bayes with binary term counts and add-one smoothing.
const request = train(training.request), other = train(training.other)
const prior = Math.log(training.request.length/training.other.length)
const likelihood = (model,w) => ((model.counts.get(w) ?? 0)+1)/(model.total+vocabulary.size)
const weights = new Map([...vocabulary].map(w=>[w,
  Math.log(likelihood(request,w)/likelihood(other,w))]))
const threshold = 0.75
const negated = /\b(no|not|never|cannot|nu|niciodata|n as|(?:don|doesn|didn|wouldn|won|can|couldn|shouldn) ?t)\b/

// Politeness is a strong feature in a tiny corpus. A polite refusal can
// clear the threshold too. We cannot attach each clause to the right topic,
// so withhold the whole message, including any apparent second invitation.
// “stop by” and “next stop” can be invitations, hence the narrower stop rule.
const withdrawal = [
  /\b(?:cancel(?:s|l?ed|l?ing|lations?)?|avoid(?:s|ing|ed)?|skip(?:s|ped|ping)?|scrap(?:s|ped|ping)?)\b/,
  /\b(?:stop (?:[a-z]+ing|the|this|that|these|it|with)|stay away|keep (?:[a-z]+ ){0,4}away from|call(?:s|ed|ing)? (?:[a-z]+ ){0,4}off)\b/,
  /\b(?:fara|evit(?:a|ati|am)|anul(?:a|ati|am|ez|area|at)|renunt(?:a|ati|am)|opriti|incetati|sariti peste)\b/,
]

export function classifyIntent(text) {
  const terms = features(text).filter(w=>weights.has(w))
  const logOdds = terms.reduce((sum,w)=>sum+weights.get(w),prior)
  const score = 1/(1+Math.exp(-logOdds))
  const message = words(text).join(' ')
  const veto = negated.test(message)
  const mixed = score>=threshold && withdrawal.some(pattern=>pattern.test(message))
  const label = veto ? 'other' : mixed || !terms.length ? 'uncertain' :
    score>=threshold ? 'request' : score<=1-threshold ? 'other' : 'uncertain'
  const reason = veto ? 'Negation guard' : mixed ? 'Withdrawal or mixed intent' : !terms.length ? 'No known features' :
    label==='uncertain' ? 'Weak evidence' : 'Model threshold'
  return {label,score,reason,features:terms,logOdds}
}

const phrase = text => ' '+words(text).join(' ')+' '
const distinct = values => new Set(values.filter(v=>v!=null && v!=='')).size
function infer(rows) {
  return rows.filter(r=>r.user!=null && r.user!=='' && r.user!=='creator' && !r.bot)
    .map(r=>({...r,phrase:phrase(r.text),intent:classifyIntent(r.text)}))
}
function tally(rows) {
  const counts = {request:0,other:0,uncertain:0}
  for (const row of rows) counts[row.intent.label]++
  return counts
}

export function match(offers,kept,retained) {
  const local = infer(kept), outside = infer(retained)
  const options = offers.map(([topic,title,partner,caution,action,blocked],index)=>{
    const key = phrase(topic)
    const fits = r => key.trim() && r.intent.label==='request' && r.phrase.includes(key)
    const hits = local.filter(fits)
    const own = {accounts:distinct(hits.map(r=>r.user)),posts:distinct(hits.map(r=>r.post)),
      example:hits[0]?.text}
    const external = distinct(outside.filter(fits).map(r=>r.user))
    return {index,topic,title,partner,caution,action,blocked,own,external}
  })
  const ranked = options.filter(o=>!o.blocked && o.own.posts>=2 && o.own.accounts>0)
    .sort((a,b)=>b.own.accounts-a.own.accounts || b.external-a.external || a.index-b.index)
  const suggested = ranked[0]?.index ?? null
  const sample = (local.find(r=>r.intent.label==='request') ?? local[0] ?? outside[0])?.intent
  const trace = {
    inputs:{
      ownReplies:kept.length,externalReplies:retained.length,offers:offers.length,
      training:'Original English and Romanian examples in matching.mjs',
      requests:training.request.length,other:training.other.length,
      vocabulary:vocabulary.size,threshold
    },
    steps:[
      'Fit multinomial Naive Bayes using unique words per message and add-one smoothing.',
      'Sum the log prior odds and each known word’s log likelihood ratio.',
      sample ? 'Example log odds = '+prior.toFixed(3)+' '+
        sample.features.map(w=>' + '+w+' ('+weights.get(w).toFixed(3)+')').join('')+
        ' = '+sample.logOdds.toFixed(3)+'. Sigmoid = '+sample.score.toFixed(3)+
        ' → '+sample.label+' ('+sample.reason+').' : 'No eligible replies to classify.',
      'Require score ≥ '+threshold+' and an exact topic phrase. Set aside negation and abstain on cancellation or avoidance cues. Scores are uncalibrated.',
      'Require requests across two own posts and an available offer. Rank by distinct own accounts, then external accounts, then input order.'
    ],
    outputs:{
      ownIntents:tally(local),externalIntents:tally(outside),
      candidates:options.map(o=>({topic:o.topic,accounts:o.own.accounts,posts:o.own.posts,
        external:o.external,blocked:o.blocked||false})),
      suggested:ranked[0]?.title ?? null
    }
  }
  return {options,suggested,trace}
}
