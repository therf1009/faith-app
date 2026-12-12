// Two extra fictional creators for the map. Same record shape as ../cases.mjs,
// so the shared engine does all the counting. No real person is described here.
import { cases as base, windows, DAY } from '../cases.mjs'

const PROMO = 'Join our network for instant followers and free promotion today'
const FAN_PROMPT = 10

const profiles = [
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
    // per window: posts, qualifying pairs, automated pairs, copied promotion pairs
    counts: [[9, 72, 18, 9], [9, 117, 81, 90]],
    // per window: distinct works, fully generated works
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
    add(post, 'reader' + j, text, post.at + (j + 1) * 2_900_000)
  }
  for (let j = 0; j < automated; j++) add(posts[j % count], 'service' + j, 'New post indexed in the daily digest', posts[j % count].at + 3000, true)
  for (let j = 0; j < copied; j++) add(posts[count - 1 - (j % 3)], 'ad' + j, PROMO, last + 30_000 + j * 6000)
  for (let j = 0; j < fans; j++) add(posts[count - 1 - (j % 3)], 'fan' + j, profile.campaign, last + 3_600_000 + j * 15_000)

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
  return { posts, replies, feed, traffic: { views, seconds, follows, shares, clicks, actions } }
}

const extra = profiles.map(({ counts, market, traffic, ask, campaign, comment, criticism, ...info }) => {
  const profile = { ...info, counts, market, traffic, ask, campaign, comment, criticism }
  return { ...info, periods: [period(profile, 0), period(profile, 1)] }
})

export const creators = [...base, ...extra]
export const directory = creators.map(({ id, name, role, format, goal, topic, periods }) => ({
  id, name, role, format, goal, topic, posts: periods[0].posts.length + periods[1].posts.length,
}))
