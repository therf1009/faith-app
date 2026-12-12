// Five fictional creators for the map. Same record shape as ../cases.mjs, so the
// shared engine does all the counting. No real person is described here.
import { windows, DAY } from '../cases.mjs'

const PROMO = 'Join our network for instant followers and free promotion today'
const FAN_PROMPT = 10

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
      ['Timișoara', 'Winter stage', 'West Hall · 31 Jan', '', '', 'The date conflicts with a studio booking.'],
    ],
    // per window: posts, qualifying pairs, automated pairs, copied promotion pairs
    counts: [[10, 80, 10, 10], [10, 120, 60, 60]],
    // accounts active in both windows
    loyal: 32,
    // per window: distinct works, fully generated works
    market: [[80, 10], [160, 80]],
    traffic: [[18400, 42, 110, 210, 165, 11], [91700, 13, 710, 1120, 910, 16]],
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
      ['Coffee', 'Coffee series', 'Club Roast · Paid series', '', '', 'Exclusive appliance terms conflict with the current agreement.'],
    ],
    counts: [[8, 96, 8, 16], [8, 72, 48, 32]],
    loyal: 41,
    market: [[60, 16], [92, 57]],
    traffic: [[32000, 38, 215, 510, 400, 24], [36800, 36, 258, 603, 2020, 21]],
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
      ['Arena', 'Arena broadcast', 'Night League · Live final', '', '', 'The event requires an in-person host on an unavailable date.'],
    ],
    counts: [[3, 15, 3, 6], [6, 42, 12, 12]],
    loyal: 7,
    market: [[42, 6], [56, 10]],
    traffic: [[3200, 41, 20, 48, 24, 6], [7200, 44, 55, 115, 47, 14]],
  },
  {
    id: 'vlad', name: 'Vlad Faleza', role: 'Beach festival founder', format: 'Festival vlogs',
    goal: 'Where do I build the next beach party?', topic: 'Beach parties', medium: 'video',
    ask: ['Please bring the beach party to Constanța', 'Can you host a sunrise set in Vama?'],
    campaign: 'Bring the sunrise set back to Vama for one more weekend please',
    comment: 'The stage looked unreal from the water.', criticism: 'The queue for water took an hour. Fix that first.',
    options: [
      ['Constanța', 'Constanța harbour night', 'Pier Seven · 12 Jun', 'Comments under a festival clip cannot predict ticket sales.', 'Open a 10-day Constanța waitlist. Confirm the pier after 40 sign-ups.'],
      ['Vama', 'Vama sunrise set', 'Camp Nord · 19 Jun', 'Part of this interest came from one shared fan prompt.', 'Ask for 30 sunrise RSVPs in 7 days before paying for the permit.'],
      ['Mamaia', 'Mamaia main stage', 'Grand Sand · 26 Jun', '', '', 'The exclusivity clause clashes with the harbour partner.'],
    ],
    counts: [[9, 72, 18, 9], [9, 117, 81, 90]],
    loyal: 21,
    market: [[70, 14], [168, 91]],
    traffic: [[64000, 31, 620, 900, 420, 38], [402000, 11, 2900, 3100, 1900, 61]],
  },
  {
    id: 'teo', name: 'Teo Livada', role: 'Faith app founder', format: 'Daily reflections',
    goal: 'What should the next daily series be about?', topic: 'Daily reflections', medium: 'text',
    ask: ['Please try a short series on forgiveness', 'Can you review the sleep readings again?'],
    campaign: 'Please bring back the evening readings for the whole family',
    comment: 'I read this one on the bus and slowed down.', criticism: 'The notifications are too many for me.',
    options: [
      ['Forgiveness', 'Seven days on forgiveness', 'Own app · Text series', 'People who reply are not all app users.', 'Publish 2 of 7 days. Continue if 25 readers finish both within a week.'],
      ['Sleep', 'Night readings', 'Quiet Hours · Audio pilot', 'Sleep content needs a voice that has not been chosen.', 'Record one reading. Track 20 full listens before planning more.'],
      ['Family', 'Family challenge', 'Hearth Media · Paid series', '', '', 'The partner asks for reader contact data. The app does not share it.'],
    ],
    counts: [[6, 48, 4, 6], [6, 66, 6, 8]],
    loyal: 31,
    market: [[54, 9], [75, 24]],
    traffic: [[21000, 52, 180, 340, 260, 44], [26400, 55, 232, 415, 331, 59]],
  },
]

function period(profile, w) {
  const [count, valid, automated, copied] = profile.counts[w]
  const fans = Math.min(FAN_PROMPT, Math.floor(valid / 5))
  const posts = Array.from({ length: count }, (_, i) => ({ id: `${w}-${i}`, at: windows[w] + (27 - 3 * (count - 1 - i)) * DAY }))
  const last = posts.at(-1).at
  const replies = []
  const add = (post, user, text, time, bot = false) =>
    replies.push({ id: `${w}:${replies.length}`, post: post.id, user, text, time, bot })

  for (let j = 0; j < valid - fans; j++) {
    const post = posts[j % count]
    const text = j % 4 === 0 ? profile.ask[0] : j % 9 === 0 ? profile.ask[1] : j % 7 === 0 ? profile.criticism : profile.comment
    add(post, j < profile.loyal ? 'reader' + j : `new-${w}-${j}`, text, post.at + (j + 1) * 2_900_000)
  }
  for (let j = 0; j < automated; j++) add(posts[j % count], 'service' + j, 'New post indexed in the daily digest', posts[j % count].at + 3000, true)
  for (let j = 0; j < copied; j++) add(posts[count - 1 - (j % 3)], `ad${w}-${j}`, PROMO, last + 30_000 + j * 6000)
  for (let j = 0; j < fans; j++) add(posts[count - 1 - (j % 3)], `fan${w}-${j}`, profile.campaign, last + 3_600_000 + j * 15_000)

  const [works, generated] = profile.market[w]
  const feed = []
  for (let i = 0; i < works; i++) {
    const origin = i < generated ? 'generated' : i % 7 === 0 ? 'assisted' : i % 5 === 0 ? 'unknown' : 'documented'
    const item = {
      id: `${w}-work-${i}`, origin, publisher: 'page' + (i % 17),
      disclosure: origin === 'generated' ? `All ${profile.medium} in this post was generated with AI.` : '',
      requests: i % 3 === 0 ? [] : [{ user: 'viewer' + (i % 83), text: profile.ask[origin === 'generated' ? 1 : i % 2] }],
    }
    feed.push(item)
    if (i % 4 === 0) feed.push({ ...item, requests: [...item.requests] })
  }
  const [views, seconds, follows, shares, clicks, actions] = profile.traffic[w]
  return { start: windows[w], posts, replies, feed, traffic: { views, seconds, follows, shares, clicks, actions } }
}

export const creators = profiles.map(profile => {
  const { counts, loyal, market, traffic, ask, campaign, comment, criticism, ...info } = profile
  return { ...info, fictional: true, periods: [period(profile, 0), period(profile, 1)] }
})
export const directory = creators.map(({ id, name, role, format, goal, topic, periods }) => ({
  id, name, role, format, goal, topic, posts: periods[0].posts.length + periods[1].posts.length,
}))
