// Compare the creator with their own previous period. No peer, market or view data.
const growth = (a,b) => a && b!=null ? 100*(b-a)/a : null
const display = n => Number(n.toFixed(3))
const accounts = rows => new Set(rows.map(r=>r.user).filter(user=>user!=null && user!==''))

export function performance(prior,current) {
  const reason = prior.posts<5 || current.posts<5 ? 'At least five posts in both periods are needed.' :
    prior.filtered<20 ? 'The earlier period needs at least 20 qualifying responses.' : ''
  const score = reason ? null : 100*current.rate/prior.rate
  const filteredGrowth = reason ? null : growth(prior.rate,current.rate)
  return {score,reason,filteredGrowth}
}

export function potential(prior,current,priorKept=[],currentKept=[]) {
  const {score,reason,filteredGrowth} = performance(prior,current)
  const observedGrowth = growth(prior.observedRate,current.observedRate)

  // An account can contribute once per post to performance, but only once per
  // period to retention. Use the same reviewed replies for both calculations.
  const before = accounts(priorKept), after = accounts(currentKept)
  let returning = 0
  for (const user of before) if (after.has(user)) returning++
  const returnRate = before.size ? 100*returning/before.size : null
  const loyalty = {previous:before.size,current:after.size,returning,returnRate}

  const steps = []
  for (const [label,s] of [['Previous',prior],['Current',current]]) {
    steps.push(s.posts ? label+' filtered rate = '+s.filtered+' ÷ '+s.posts+' ≈ '+display(s.rate)+' per post.' :
      label+' rate unavailable because there are no posts.')
  }
  steps.push(observedGrowth==null ? 'Observed growth needs two rates and a positive baseline.' :
    'Observed growth ≈ 100 × ('+display(current.observedRate)+' − '+display(prior.observedRate)+') ÷ '+
      display(prior.observedRate)+' = '+display(observedGrowth)+'%.')

  let checked=0, changes=0
  let lowest=null, highest=null, undefinedChecks=0
  if (reason) {
    steps.push(reason+' Skip the score, filtered growth and sensitivity check.')
  } else {
    steps.push('Index ≈ 100 × '+display(current.rate)+' ÷ '+display(prior.rate)+' = '+display(score)+
      '. Filtered growth ≈ '+display(score)+' − 100 = '+display(filteredGrowth)+'%.')
    const direction = Math.sign(current.rate-prior.rate)
    for (const [i,s] of [prior,current].entries()) {
      for (const post of s.perPost) {
        const without = (s.filtered-post.filtered)/(s.posts-1)
        const change = i===0 ? current.rate-without : without-prior.rate
        const earlier = i===0 ? without : prior.rate
        const later = i===0 ? current.rate : without
        // A leave-one-out range is descriptive sensitivity, not a confidence
        // interval. The full-sample history threshold only gates the original.
        if (earlier > 0) {
          const ratio = 100*later/earlier
          lowest = Math.min(lowest ?? ratio,ratio)
          highest = Math.max(highest ?? ratio,ratio)
          if (Math.sign(change)!==direction) changes++
        } else undefinedChecks++
        checked++
      }
    }
    steps.push('Remove one post at a time. Divide the remaining responses by the remaining posts. '+
      changes+' of '+(checked-undefinedChecks)+' defined checks changed the direction of growth, including moves to or from zero.')
  }
  const fragile = changes>0 || undefinedChecks>0
  const sensitivity = reason ? null : {checked,directionChanges:changes,undefinedChecks,lowest,highest}
  if(undefinedChecks) steps.push('Leaving out a post removes the positive baseline in '+undefinedChecks+' checks.')
  steps.push(returnRate==null ? 'No previous active accounts. Return rate unavailable.' :
    'Count each account once per period. Return rate ≈ 100 × '+returning+' returning ÷ '+
      before.size+' previous = '+display(returnRate)+'%.')
  const trace = {
    inputs:{previousPosts:prior.posts,currentPosts:current.posts,previousObserved:prior.observed,
      currentObserved:current.observed,previousFiltered:prior.filtered,currentFiltered:current.filtered,
      previousKeptReplies:priorKept.length,currentKeptReplies:currentKept.length},
    steps,
    outputs:{score,reason,observedGrowth,filteredGrowth,fragile,sensitivity,checks:checked,directionChanges:changes,
      previousAccounts:before.size,currentAccounts:after.size,returning,returnRate}
  }
  return {score,reason,fragile,sensitivity,observedGrowth,filteredGrowth,loyalty,trace}
}
