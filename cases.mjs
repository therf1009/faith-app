// One synthetic event log. There are no real people, partner offers or platform connections.
const scenario = {
  id:'demo', fictional:true, name:'Live events', role:'Creator review', format:'Short clips',
  goal:'Where should we test a live show?', topic:'Live shows', medium:'audio',
  ask:['Please play Cluj again this summer', 'Can you bring the show to Bucharest?'],
  campaign:'Bring the acoustic set to Bucharest for the summer tour please',
  comment:'The quieter bridge works so well live.', criticism:'The backing track was too loud for me.',
  options:[
    ['Cluj','Cluj opening set','Venue A · 17 Jan','A request is not a ticket sale.','Open a 7-day Cluj waitlist. Pitch the slot after 20 local sign-ups.'],
    ['Bucharest','Bucharest showcase','Venue B · 24 Jan','A recent playlist feature may have boosted interest.','Ask for 25 Bucharest RSVPs in 7 days before reserving the room.'],
    ['Timișoara','Winter stage','Venue C · 31 Jan','','','The date conflicts with a studio booking.']
  ],
  // Posts, base responses, source-identified service replies and repeated promotions
  counts:[[10,80,10,10],[10,120,60,60]],
  // Distinct external works and generated works
  market:[[80,10],[160,80]],
  // Views, watch seconds, follows, shares, link clicks and sign-ups
  traffic:[[18400,42,110,210,165,11],[91700,13,710,1120,910,16]]
}

export const DAY = 86400000
export const windows = ['2026-10-10','2026-11-07'].map(date => Date.parse(date+'T00:00:00Z'))
const promotion = 'Join our network for instant followers and free promotion today'
const promptSize = 10

function records(profile, period) {
  const [n,valid,auto,copied] = profile.counts[period]
  const count = Math.min(promptSize, Math.floor(valid/5))
  const posts = Array.from({length:n}, (_,i) => ({
    id: period+'-'+i, at: windows[period] + (27 - 3*(n-1-i))*DAY
  }))
  const replies=[]
  function add(i,user,text,time,bot=false) {
    replies.push({id:period+':'+replies.length, post:posts[i].id, user, text, time, bot})
  }
  for (let j=0;j<valid-count;j++) {
    const i=j%n
    const text = j%4===0 ? profile.ask[0] : j%9===0 ? profile.ask[1] :
      j%7===0 ? profile.criticism : profile.comment
    add(i,(j<32?'reader':'new-'+period+'-')+j,text,posts[i].at+(j+1)*2901000)
  }
  for (let j=0;j<auto;j++) {
    add(j%n,'service'+j,'New post indexed in the daily digest',posts[j%n].at+3000,true)
  }
  // Three posts are within seven days of the same campaign. Times are absolute.
  for (let j=0;j<copied;j++) add(n-1-j%3,'ad'+period+'-'+j,promotion,posts.at(-1).at+30000+j*6500)
  for (let j=0;j<count;j++) add(n-1-j%3,'fan'+period+'-'+j,profile.campaign,posts.at(-1).at+3600000+j*15000)
  // Repeated event, extra reply from an existing participant, late reply, self reply.
  replies.push({...replies[0]})
  add(0,'reader0',profile.comment,posts[0].at+7200000)
  add(0,'late',profile.ask[1],posts[0].at+8*DAY)
  add(0,'creator','Thank you!',posts[0].at+6000)
  const [works,generated]=profile.market[period]
  const feed=[]
  for(let i=0;i<works;i++) {
    const origin=i<generated?'generated':i%7===0?'assisted':i%5===0?'unknown':'documented'
    const item={id:period+'-work-'+i, origin, publisher:'page'+i%17,
      disclosure:origin==='generated'?'We generated this entire '+profile.medium+' track with AI.':'',
      // Requests are separate from post origin. One account may reply to several works.
      requests:i%3===0 ? [] : [{user:'viewer'+(i%83),text:profile.ask[origin==='generated'?1:i%2]}]}
    feed.push(item)
    if(i%4===0) feed.push({...item,requests:[...item.requests]})
  }
  const [views,seconds,follows,shares,clicks,actions]=profile.traffic[period]
  return {start:windows[period],posts,replies,feed,traffic:{views,seconds,follows,shares,clicks,actions}}
}

const {counts,market,traffic,ask,campaign,comment,criticism,...info}=scenario
export const cases=[{...info,periods:[records(scenario,0),records(scenario,1)]}]
export const catalog = cases.map(({id,name,role,format,goal})=>({id,name,role,format,goal}))
