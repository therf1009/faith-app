// Aggregate anomalies are prompts for review. They never remove a view or alter a score.
const metrics = [
  ['views','Views'], ['seconds','Avg. watch'], ['follows','Follows'],
  ['shares','Shares'], ['clicks','Link clicks'], ['actions','Sign-ups']
]
const round = value => Number(value.toFixed(3))
const known = n => Number.isFinite(n) && n>=0

export function traffic(previous={},current={}) {
  const values = metrics.map(([key,name])=>{
    const a=previous[key], b=current[key]
    return {key,name,prior:known(a)?a:null,current:known(b)?b:null,
      ratio:known(a)&&a>0&&known(b)?b/a:null}
  })
  const ratios = Object.fromEntries(values.map(m=>[m.key,m.ratio]))
  const rules = {
    views:{factor:2,also:'seconds',below:0.6,
      reason:'Views at least doubled as average watch time fell over 40%. Check paid and referral traffic.'},
    follows:{factor:3,reason:'Follows at least tripled. Check giveaways and referrals.'},
    shares:{factor:3,reason:'Shares at least tripled. Inspect repost sources.'},
    clicks:{factor:3,also:'actions',below:2,
      reason:'Clicks at least tripled while sign-ups stayed below twice the prior count. Check landing pages.'}
  }
  const steps=[]
  const activity=values.map(m=>{
    const rule=rules[m.key]
    const ratio=m.ratio
    const usable=ratio!=null && (!rule?.also || ratios[rule.also]!=null)
    const flag=Boolean(rule && usable && ratio>=rule.factor && (!rule.also || ratios[rule.also]<rule.below))
    const status=!usable?'insufficient data':!rule?'context':flag?'review':'no flag'
    const calc=ratio==null?'No comparable positive baseline':
      m.current+' ÷ '+m.prior+' = '+round(ratio)+'×'
    const check=rule?'Test ≥ '+rule.factor+'×'+(rule.also?' and '+rule.also+' < '+rule.below+'×':'')+'. ':''
    steps.push(m.name+' · '+calc+'. '+check+'Result → '+status+'.')
    return {...m,flag,status,reason:flag?rule.reason:null}
  })
  const flagged=activity.filter(m=>m.flag).map(m=>m.name)
  const trace={inputs:{previous,current},steps,
    outputs:{flagged,unavailable:activity.filter(m=>m.status==='insufficient data').map(m=>m.name),
      viewsRemoved:0,scoreAdjustment:0}}
  return {activity,flagged,trace}
}
