const clamp = value => Math.max(1,Math.min(99,Math.round(value)))
const percentRating = value => value==null?null:clamp(1+98*Math.max(0,Math.min(100,value))/100)
const cappedRating = (value,ceiling) => value==null?null:clamp(1+98*Math.max(0,Math.min(ceiling,value))/ceiling)

export function creatorRatings(prior,current,loyalty,stability) {
  const score=prior.rate>0?100*current.rate/prior.rate:null
  const potential=score==null?null:clamp(50+(score-100)/2)
  const sample=Math.min(prior.posts/5,current.posts/5,prior.filtered/20)
  const ratings={
    ENG:cappedRating(current.posts?current.rate:null,20),
    RET:percentRating(loyalty.returnRate),
    QLT:percentRating(current.observed?100*current.filtered/current.observed:null),
    EVD:prior.posts&&current.posts?clamp(1+98*Math.max(0,Math.min(1,sample))):null,
    STA:stability.checks?clamp(1+98*(1-stability.directionChanges/stability.checks)):null
  }
  return {potential,ratings}
}
