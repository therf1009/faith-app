// Translate reviewed evidence into an experiment, without making a booking or a prediction.
const pct = n => (n>0?'+':'')+Number(n.toFixed(1))+'%'
const accounts = (n, kind='') => n+' '+kind+(n===1?'account':'accounts')
function requestEvidence({topic,own,external}) {
  const outside = external ? ' It also found matching language from '+accounts(external,'external ')+'.' :
    ' No matching external requests were counted.'
  const caution = own.accounts===1 ? ' A single account cannot establish wider demand.' : ''
  return 'The model found possible requests for '+topic+' from '+accounts(own.accounts)+
    ' across '+own.posts+' of your posts.'+outside+caution
}
export function faith(performance,marketGrowth,traffic,matching) {
  const {score,filteredGrowth,fragile,reason,loyalty,promptSensitivity}=performance
  const wording = score!=null && (promptSensitivity?.directionChanged || promptSensitivity?.score===null)
  const winner=matching.options.find(o=>o.index===matching.suggested && !o.blocked)
  const blocked=matching.options.filter(o=>o.blocked).length
  const quality=score==null?'limited history':fragile?'sensitive to one post':wording?'sensitive to wording':
    filteredGrowth>0?'growing':filteredGrowth<0?'declining':'steady'
  const context=marketGrowth==null?'External change is unavailable.':
    'External supply changed by '+pct(marketGrowth)+'.'
  const strength=score==null?reason:'Reviewed responses per post changed by '+pct(filteredGrowth)+'.'
  const disparity=filteredGrowth!=null&&marketGrowth!=null&&Math.sign(filteredGrowth)!==Math.sign(marketGrowth)
  const rationale=winner ? requestEvidence(winner) :
    'No available offer has requests across two of your posts.'
  const caution=performance.sensitivity?.undefinedChecks?'One post supplies the entire baseline. Collect another period first.':
    fragile?'One post changes the direction of growth. Collect another period first.':
    score==null?'Gather a comparable baseline before projecting growth.':
    wording ? (promptSensitivity.directionChanged ? 'The shared wording rule changes the direction. Check both readings before acting.' :
      'The other wording rule leaves too little history to compare.') :
    disparity?'Audience and market trends differ. Check direct interest before committing.':
    traffic.flagged.length?'Check the flagged traffic before treating reach as demand.':
    'A request does not guarantee a sale.'
  const next=winner?.action || 'Ask one specific follow-up question on two posts and review the replies.'
  const advice={quality,strength,context,rationale,caution,next,
    title:winner?.title || 'Collect more requests',marketDiverges:disparity}
  const trace={
    inputs:{score,filteredGrowth,returnRate:loyalty.returnRate,fragile,marketGrowth,wordingSensitive:Boolean(wording),
      trafficFlags:traffic.flagged,offers:matching.options.length,blocked,selectedByModel:winner?.title??null},
    steps:[
      strength+' '+context,
      'Growth classification → '+quality+'. '+(disparity?'The directions differ.':'No evidence of opposing trends.'),
      matching.options.length+' offers − '+blocked+' blocked = '+(matching.options.length-blocked)+' available.',
      rationale,
      'Check one-post sensitivity, missing history and the shared wording rule before diverging trends and traffic flags.',
      winner?'Use the matching offer’s proposed experiment. No outreach.':'Withhold a recommendation and gather evidence.'
    ],
    outputs:advice
  }
  return {advice,trace}
}
