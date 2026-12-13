import { cases } from './cases.mjs'
import { integrity } from './integrity.mjs'
import { traffic } from './traffic.mjs'
import { market } from './market.mjs'
import { performance, potential } from './potential.mjs'
import { seriesEvidence, insights } from './topic-insights.mjs'
import { match } from './matching.mjs'
import { faith } from './faith.mjs'

export { eligible, classify } from './integrity.mjs'

const change = (a,b) => a ? 100*(b-a)/a : null
const step = (id,name,trace) => ({id,name,...trace})
function pair(before,after) {
  return {
    inputs:{previous:before.inputs,current:after.inputs},
    steps:[...before.steps.map(s=>'Earlier · '+s),...after.steps.map(s=>'Current · '+s)],
    outputs:{previous:before.outputs,current:after.outputs}
  }
}

// Calculations and trace entries use the same return values. Nothing is recomputed in the UI.
export function analyze(input,source=cases) {
  if(input?.consent!==true) throw new Error('Confirm simulated permission to continue.')
  const {id,decisions={},excludeGenerated=true}=input
  const profile=source.find(c=>c.id===id)
  if(!profile) throw new Error('Select a fictional scenario.')
  if(typeof excludeGenerated!=='boolean'|| !decisions || Array.isArray(decisions) ||
    typeof decisions!=='object' || Object.entries(decisions).some(([k,v])=>
      !['promotion','prompt'].includes(k) || !['keep','exclude'].includes(v)))
    throw new Error('Invalid review controls.')
  const rules={automation:'exclude',promotion:'exclude',prompt:'keep',...decisions}
  const [a,b]=profile.periods.map((period,i)=>{
    const replies=integrity(period,i,rules)
    const external=market(period,excludeGenerated)
    return {replies,external,summary:{...replies.summary,market:external.summary,traffic:period.traffic}}
  })
  const prior=a.summary, current=b.summary
  const signals=traffic(prior.traffic,current.traffic)
  const {trace:personalTrace,...personal}=potential(prior,current,a.replies.kept,b.replies.kept)
  const alt=performance(a.replies.alternative,b.replies.alternative)
  const promptSensitivity={
    alternative:rules.prompt==='keep'?'exclude':'keep', ...alt,
    directionChanged:alt.score==null || personal.score==null ? null :
      Math.sign(alt.filteredGrowth)!==Math.sign(personal.filteredGrowth)
  }
  personalTrace.outputs.promptSensitivity=promptSensitivity
  personalTrace.steps.push('Switch only shared wording to '+promptSensitivity.alternative+' in both windows. '+
    (alt.score==null ? alt.reason : 'Alternative index ≈ '+alt.score.toFixed(2)+'.'))
  const marketGrowth=change(prior.market.selected,current.market.selected)
  const unfilteredGrowth=change(prior.market.works,current.market.works)
  const contextTrace=pair(a.external.trace,b.external.trace)
  contextTrace.steps.push(marketGrowth==null?'No positive external baseline.':
    'Selected growth = 100 × ('+current.market.selected+' − '+prior.market.selected+') ÷ '+
    prior.market.selected+' ≈ '+marketGrowth.toFixed(2)+'%. No weight in the personal index.')
  Object.assign(contextTrace.outputs,{marketGrowth,unfilteredGrowth})
  const matches=match(profile.options,b.replies.kept,b.external.retained)
  const guide=faith({...personal,promptSensitivity},marketGrowth,signals,matches)
  const debug=[
    step('integrity','Human Integrity',pair(a.replies.trace,b.replies.trace)),
    step('traffic','Traffic',signals.trace),
    step('market','Market',contextTrace),
    step('potential','Potential',personalTrace),
    step('matching','Matching',matches.trace),
    step('faith','Faith',guide.trace)
  ]
  // Keep the directory, saved reports and Creator tools on the same review
  // decisions. These logs do not document supporter or viewer identities.
  const series = profile.fictional === true && seriesEvidence({ topic:profile.topic, prior, current, loyalty:personal.loyalty })
  const phase3 = series ? insights(series).topics[0] : null
  return {id,topic:profile.topic,medium:profile.medium,prior,current,...personal,promptSensitivity,phase3,
    activity:signals.activity,rules,excludeGenerated,marketGrowth,unfilteredGrowth,
    options:matches.options,suggested:matches.suggested,advice:guide.advice,debug}
}
