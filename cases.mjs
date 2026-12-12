// All identities, activity, source annotations and offers are fictional.
// Generate individual observations so the engine has to do the counting.
const profiles = [
  {
    id: 'mara', name: 'Mara Vell', role: 'Indie musician', format: 'Live session clips',
    goal: 'Where should I play my next set?', topic: 'Indie shows', medium: 'audio',
    ask: ['Please play Cluj again this summer', 'Can you bring the show to Bucharest?'],
    campaign: 'Bring the acoustic set to Bucharest for the summer tour please',
    comment: 'The quieter bridge works so well live.', criticism: 'The backing track was too loud for me.',
    options: [
      ['Cluj', 'Cluj opening set', 'North Room · 17 Jan', 'A city mention cannot predict ticket sales.', 'Open a 7-day Cluj waitlist. Pitch the opening slot after 20 local sign-ups.'],
      ['Bucharest', 'Bucharest showcase', 'Studio Nine · 24 Jan', 'A recent playlist feature may have boosted interest.', 'Ask for 25 Bucharest RSVPs in 7 days before reserving the room.'],
      ['Timișoara', 'Winter stage', 'West Hall · 31 Jan', '', '', 'The date conflicts with a studio booking.']
    ],
    // posts per window, qualifying response pairs, automated pairs, copied promo pairs
    counts: [[10,80,10,10],[10,120,60,60]],
    // distinct works, fully generated works
    market: [[80,10],[160,80]],
    traffic: [[18400,42,110,210,165,11],[91700,13,710,1120,910,16]]
  },
  {
    id: 'toni', name: 'Toni Vale', role: 'Food creator', format: 'Recipe videos',
    goal: 'Which partnership fits my audience?', topic: 'Quick recipes', medium: 'video',
    ask: ['Can we try another budget dinner?', 'Please review your blender next'],
    campaign: 'Show us the blender and let us test it together please',
    comment: 'I tried the version without cream and loved it.', criticism: 'That ingredient is too expensive here.',
    options: [
      ['Budget', 'Pantry challenge', 'Local pantry · Recipe pilot', 'Low-cost recipe requests may not convert to purchases.', 'Test one €5 dinner. Track 15 recipe saves and 5 opt-ins before discussing sponsorship.'],
      ['Blender', 'Premium blender offer', 'Kitchen Lab · Affiliate trial', 'Upfront cost may put off budget-conscious viewers.', 'Try a comparison with and without equipment. Review 10 settled link orders after returns.'],
      ['Coffee', 'Coffee series', 'Club Roast · Paid series', '', '', 'Exclusive appliance terms conflict with the current agreement.']
    ],
    counts: [[8,96,8,16],[8,72,48,32]], market: [[60,16],[92,57]],
    traffic: [[32000,38,215,510,400,24],[36800,36,258,603,2020,21]]
  },
  {
    id: 'ivo', name: 'Ivo North', role: 'Game streamer', format: 'Stream highlights',
    goal: 'Which collaboration should I test?', topic: 'Community streams', medium: 'video',
    ask: ['Can we join the co-op night?', 'Please host a tournament for us'],
    campaign: 'Bring back the tournament and let the whole chat play together',
    comment: 'The last round was so close.', criticism: 'The chat delay made that hard to follow.',
    options: [
      ['Co-op', 'Co-op night', 'Side Quest · Guest stream', 'Only a few recent streams have complete data.', 'Run one guest stream and measure 10 returning players over the next week.'],
      ['Tournament', 'Community tournament', 'Arcade Club · Pilot', 'Tournament requests may come from the same chat prompt.', 'Collect 16 player registrations before announcing a tournament.'],
      ['Arena', 'Arena broadcast', 'Night League · Live final', '', '', 'The event requires an in-person host on an unavailable date.']
    ],
    counts: [[3,15,3,6],[6,42,12,12]], market: [[42,6],[56,10]],
    traffic: [[3200,41,20,48,24,6],[7200,44,55,115,47,14]]
  }
]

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
    add(i,'reader'+j,text,posts[i].at+(j+1)*2901000)
  }
  for (let j=0;j<auto;j++) {
    add(j%n,'service'+j,'New post indexed in the daily digest',posts[j%n].at+3000,true)
  }
  // Three posts are within seven days of the same campaign. Times are absolute.
  for (let j=0;j<copied;j++) add(n-1-j%3,'ad'+j,promotion,posts.at(-1).at+30000+j*6500)
  for (let j=0;j<count;j++) add(n-1-j%3,'fan'+j,profile.campaign,posts.at(-1).at+3600000+j*15000)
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
  return {posts,replies,feed,traffic:{views,seconds,follows,shares,clicks,actions}}
}

export const cases=profiles.map(p=>{
  const {counts,market,traffic,ask,campaign,comment,criticism,...info}=p
  return {...info,periods:[records(p,0),records(p,1)]}
})

export const catalog = cases.map(({id,name,role,format,goal})=>({id,name,role,format,goal}))
