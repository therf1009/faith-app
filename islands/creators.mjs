// Fourteen invented creators for the map. Same record shape as ../cases.mjs, so the
// shared engine does all the counting. Their careers follow common paths in festivals,
// music and technology. Names, companies and figures are fictional.
import { windows, DAY } from '../cases.mjs'

const PROMO = 'Join our network for instant followers and free promotion today'
const FAN_PROMPT = 10

const profiles = [
  /* Festivals and film */
  {
    id: 'vlad', region: 'stage', name: 'Vlad Faleza', role: 'Beach festival founder', format: 'Festival vlogs',
    path: ['Daily vlogs', 'Own production company', 'A festival on the sand'],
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
    // accounts active in both windows
    loyal: 21,
    // per window: distinct works, fully generated works
    market: [[70, 14], [168, 91]],
    traffic: [[64000, 31, 620, 900, 420, 38], [402000, 11, 2900, 3100, 1900, 61]],
  },
  {
    id: 'alma', region: 'stage', name: 'Alma Cadru', role: 'Film producer', format: 'Clips and set diaries',
    path: ['Creator campaigns', 'Head of a film studio', 'Comedies in cinemas'],
    goal: 'Which clip makes people look up showtimes?', topic: 'New films', medium: 'video',
    ask: ['Please post more bloopers from the set', 'Can we see the trailer scene without cuts?'],
    campaign: 'Show us the full trailer again before the premiere weekend please',
    comment: 'The taxi scene made the whole room laugh.', criticism: 'The clip gives away the ending.',
    options: [
      ['Bloopers', 'Bloopers with showtimes', 'Own channel · 2 clips', 'People who laugh at a clip may not go to the cinema.', 'Post two bloopers with the same cinema link. Continue after 50 showtime checks.'],
      ['Trailer', 'Uncut trailer scene', 'Cast account · 1 clip', 'Part of this interest came from one shared fan prompt.', 'Publish one uncut scene for 7 days and compare its showtime checks with the bloopers.'],
      ['Premiere', 'Premiere broadcast', 'Channel Nord · Live', '', '', 'The distributor holds the live rights for that evening.'],
    ],
    counts: [[8, 80, 12, 16], [8, 112, 40, 40]],
    loyal: 27,
    market: [[58, 8], [84, 26]],
    traffic: [[88000, 24, 340, 1200, 610, 52], [164000, 22, 720, 2600, 1480, 97]],
  },
  {
    id: 'costin', region: 'stage', name: 'Costin Afiș', role: 'Sponsorship manager', format: 'Partner recaps',
    path: ['News desk', 'Creator deals', 'Festival sponsors'],
    goal: 'Which sponsor deserves a renewal?', topic: 'Festival partners', medium: 'video',
    ask: ['Please bring the water stands back', 'Can the phone charging corner be bigger?'],
    campaign: 'We want the charging corner at every stage next year please',
    comment: 'The shade tents saved my Saturday.', criticism: 'Too many logos around the main stage.',
    options: [
      ['Water', 'Free water partner', 'Clear Spring · Renewal', 'Guests praise the service, not always the brand behind it.', 'Offer a renewal talk. Ask 40 guests which partner they remember without a hint.'],
      ['Charging', 'Charging corner', 'Volt Bar · Larger space', 'Part of this interest came from one shared fan prompt.', 'Price one larger corner. Count the visits over a single day before signing for five.'],
      ['Energy', 'Energy drink tower', 'Night Fizz · Title deal', '', '', 'The category is already exclusive to another partner.'],
    ],
    counts: [[10, 70, 20, 20], [10, 84, 30, 50]],
    loyal: 18,
    market: [[66, 12], [79, 22]],
    traffic: [[18000, 28, 60, 140, 220, 17], [29000, 26, 85, 210, 390, 24]],
  },
  {
    id: 'mihnea', region: 'stage', name: 'Mihnea Rețea', role: 'Festival web developer', format: 'Help videos',
    path: ['Local websites', 'Resort platform', 'Festival checkout'],
    goal: 'What do buyers need after they pay?', topic: 'Online tickets', medium: 'video',
    ask: ['Please explain the wristband step', 'Can I change the name on my pass?'],
    campaign: 'Add a button to change the name on every pass please',
    comment: 'Found my ticket in the app right away.', criticism: 'The confirmation email came an hour late.',
    options: [
      ['Wristband', 'Wristband walkthrough', 'Help centre · 40 seconds', 'People with a problem write more often than people without one.', 'Put the walkthrough on the payment page for 100 buyers. Compare their support messages with the next 100.'],
      ['Name', 'Name change guide', 'Help centre · 1 page', 'Part of this interest came from one shared fan prompt.', 'Publish one page for 7 days and count the tickets it closes.'],
      ['Refund', 'Refund chatbot', 'Reply Robot · Paid tool', '', '', 'The tool would store payment details outside the shop.'],
    ],
    counts: [[6, 54, 12, 6], [6, 45, 18, 12]],
    loyal: 9,
    market: [[40, 10], [52, 19]],
    traffic: [[12000, 35, 14, 60, 880, 120], [15500, 33, 16, 72, 1040, 131]],
  },

  /* Music */
  {
    id: 'mara', region: 'sound', name: 'Mara Vell', role: 'Singer and songwriter', format: 'Live session clips',
    path: ['Songs from a bedroom', 'Radio singles', 'Concerts in two countries'],
    goal: 'Where should I play my next set?', topic: 'Indie shows', medium: 'audio',
    ask: ['Please play Cluj again this summer', 'Can you bring the show to Bucharest?'],
    campaign: 'Bring the acoustic set to Bucharest for the summer tour please',
    comment: 'The quieter bridge works so well live.', criticism: 'The backing track was too loud for me.',
    options: [
      ['Cluj', 'Cluj opening set', 'North Room · 17 Jan', 'A city mention cannot predict ticket sales.', 'Open a 7-day Cluj waitlist. Pitch the opening slot after 20 local sign-ups.'],
      ['Bucharest', 'Bucharest showcase', 'Studio Nine · 24 Jan', 'A recent playlist feature may have boosted interest.', 'Ask for 25 Bucharest RSVPs in 7 days before reserving the room.'],
      ['Timișoara', 'Winter stage', 'West Hall · 31 Jan', '', '', 'The date conflicts with a studio booking.'],
    ],
    counts: [[10, 80, 10, 10], [10, 120, 60, 60]],
    loyal: 32,
    market: [[80, 10], [160, 80]],
    traffic: [[18400, 42, 110, 210, 165, 11], [91700, 13, 710, 1120, 910, 16]],
  },
  {
    id: 'sandu', region: 'sound', name: 'Sandu Clapă', role: 'Dance producer', format: 'Studio clips',
    path: ['Keys in a touring band', 'Club remixes', 'A catalogue of dance hits'],
    goal: 'Does showing the studio help a new track?', topic: 'Dance tracks', medium: 'audio',
    ask: ['Please break down the bassline', 'Can you play the remix live?'],
    campaign: 'Play the remix live from the rooftop this Friday please',
    comment: 'That kick sounds huge in the car.', criticism: 'The vocal is buried in the second drop.',
    options: [
      ['Bassline', 'Bassline breakdown', 'Own channel · 60 seconds', 'Producers may watch for the method and skip the song.', 'Post one breakdown and one performance of equal length. Compare full plays of the track after 7 days.'],
      ['Remix', 'Live remix', 'Roof Radio · Guest set', 'Part of this interest came from one shared fan prompt.', 'Play one remix in a regular set. Count how many people open the track link that night.'],
      ['Sample', 'Sample pack deal', 'Loop Depot · Licence', '', '', 'Two samples are not cleared for resale.'],
    ],
    counts: [[7, 63, 14, 21], [7, 98, 49, 35]],
    loyal: 24,
    market: [[90, 22], [150, 78]],
    traffic: [[52000, 19, 210, 640, 380, 29], [139000, 15, 560, 1500, 1120, 48]],
  },
  {
    id: 'ada', region: 'sound', name: 'Ada Refren', role: 'Head of music marketing', format: 'Concert clips',
    path: ['Label social media', 'Artist campaigns', 'Marketing for a roster'],
    goal: 'Do local details help sell a concert?', topic: 'Concert promotion', medium: 'video',
    ask: ['Please say the venue at the start', 'Can you share the setlist before the show?'],
    campaign: 'Let us vote for the setlist of the next concert please',
    comment: 'I went because a friend sent me this clip.', criticism: 'I only found the city in the last second.',
    options: [
      ['Venue', 'Venue in the first second', 'Artist account · Paired clips', 'The same people may see both versions.', 'Run two clips with equal budgets. Keep the version that brings 30 more ticket page visits.'],
      ['Setlist', 'Setlist vote', 'Story poll · 3 days', 'Part of this interest came from one shared fan prompt.', 'Open one vote to ticket holders only. Count how many finish it.'],
      ['Giveaway', 'Follower giveaway', 'Boost House · Paid', '', '', 'It would buy followers instead of concert guests.'],
    ],
    counts: [[9, 81, 9, 27], [9, 108, 45, 72]],
    loyal: 30,
    market: [[76, 15], [118, 47]],
    traffic: [[73000, 17, 410, 980, 720, 44], [196000, 12, 1300, 2400, 1650, 66]],
  },
  {
    id: 'crina', region: 'sound', name: 'Crina Arhiva', role: 'Music distribution lead', format: 'Release notes',
    path: ['Catalogue data', 'Release pages', 'Distribution for a label'],
    goal: 'Do my links lead to the right song?', topic: 'Music releases', medium: 'text',
    ask: ['Please fix the acoustic link', 'Can you add the lyrics page?'],
    campaign: 'Put the lyrics under every song from now on please',
    comment: 'All five apps opened the right album.', criticism: 'The cover is from the old single.',
    options: [
      ['Acoustic', 'Acoustic version links', 'Release page · Audit', 'A broken link may fail in one country only.', 'Check every public link for one release. Fix the wrong ones and count reports for 7 days.'],
      ['Lyrics', 'Lyrics page', 'Release page · Pilot', 'Part of this interest came from one shared fan prompt.', 'Add lyrics to one release and compare its visits with the previous one.'],
      ['Bundle', 'Catalogue bundle', 'Stream Mill · Promotion', '', '', 'The service promises plays, which breaks store rules.'],
    ],
    counts: [[5, 25, 10, 10], [6, 36, 12, 18]],
    loyal: 8,
    market: [[110, 38], [171, 96]],
    traffic: [[6100, 48, 12, 34, 540, 61], [8400, 51, 19, 47, 760, 88]],
  },
  {
    id: 'luca', region: 'sound', name: 'Luca Meridian', role: 'Record label founder', format: 'Label updates',
    path: ['Artist manager', 'First export hit', 'An international label'],
    goal: 'Which song deserves a second country?', topic: 'New singles', medium: 'audio',
    ask: ['Please release the single in Poland', 'Can we get the Spanish version?'],
    campaign: 'Release the Spanish version of the single this month please',
    comment: 'Heard it in a shop in Vienna today.', criticism: 'The English lyrics feel forced.',
    options: [
      ['Poland', 'Polish radio test', 'Radio Wisła · 3 stations', 'Comments in Polish may come from people living elsewhere.', 'Send the song to three stations for 7 days. Compare with three similar cities that do not play it.'],
      ['Spanish', 'Spanish version', 'Studio Sol · One vocal', 'Part of this interest came from one shared fan prompt.', 'Record one chorus. Continue if 200 listeners save it in a week.'],
      ['Arena', 'Arena support slot', 'Grand Tour · 8 shows', '', '', 'The tour asks for rights the label does not hold.'],
    ],
    counts: [[12, 96, 24, 24], [12, 108, 36, 60]],
    loyal: 35,
    market: [[130, 33], [195, 88]],
    traffic: [[240000, 21, 900, 2100, 1300, 72], [355000, 20, 1250, 2900, 1900, 94]],
  },

  /* Apps and technology */
  {
    id: 'teo', region: 'build', name: 'Teo Livada', role: 'Faith app founder', format: 'Daily reflections',
    path: ['Coupon websites', 'A reading app', 'A faith companion'],
    goal: 'Which first message brings people back?', topic: 'Daily reflections', medium: 'text',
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
  {
    id: 'tudor', region: 'build', name: 'Tudor Releu', role: 'App engineering lead', format: 'Engineering notes',
    path: ['Streaming servers', 'A shelf of phone apps', 'The engine of a faith app'],
    goal: 'Do people stay, or did the audience change?', topic: 'App engineering', medium: 'text',
    ask: ['Please add offline mode', 'Can the widget show one verse a day?'],
    campaign: 'Bring the widget to the lock screen in the next update please',
    comment: 'The app opens much faster on my old phone.', criticism: 'It signed me out after the update.',
    options: [
      ['Offline', 'Offline mode', 'Own app · Beta', 'People who write about features already use the app a lot.', 'Give offline mode to one full week of new users. Compare their return with the week before, on the same phones.'],
      ['Widget', 'Lock screen widget', 'Own app · Beta', 'Part of this interest came from one shared fan prompt.', 'Ship the widget to 5% of users. Check if they return on day 7.'],
      ['Points', 'Daily points', 'Streak Labs · Paid add-on', '', '', 'The add-on tracks people across other apps.'],
    ],
    counts: [[5, 40, 5, 5], [5, 40, 10, 10]],
    loyal: 22,
    market: [[34, 6], [41, 13]],
    traffic: [[7400, 61, 33, 52, 190, 28], [8100, 63, 35, 58, 204, 31]],
  },
  {
    id: 'cezar', region: 'build', name: 'Cezar Vitraliu', role: 'Creative director', format: 'Short video ads',
    path: ['Print and posters', 'Thousands of short ads', 'Creative lead of a faith app'],
    goal: 'Which opening line brings the right people?', topic: 'Short video ads', medium: 'video',
    ask: ['Please make more with the grandmother', 'Can you do one about exam stress?'],
    campaign: 'Make the exam video longer for students everywhere please',
    comment: 'I stopped scrolling at the first sentence.', criticism: 'I saw this one nine times this week.',
    options: [
      ['Grandmother', 'Grandmother opening', 'Own channel · 3 cuts', 'A liked video does not always bring people who stay.', 'Run two openings with the same budget. Compare how many people are still active after 7 days.'],
      ['Exam', 'Exam week opening', 'Own channel · 2 cuts', 'Part of this interest came from one shared fan prompt.', 'Publish one cut for students and count the starts from that link.'],
      ['Celebrity', 'Celebrity voice', 'Echo Voice · AI licence', '', '', 'The voice would copy a real person without consent.'],
    ],
    counts: [[14, 98, 28, 42], [14, 126, 84, 98]],
    loyal: 26,
    market: [[140, 60], [220, 148]],
    traffic: [[510000, 9, 1400, 5200, 3900, 84], [1240000, 7, 2500, 9800, 7100, 103]],
  },
  {
    id: 'radu', region: 'build', name: 'Radu Cronos', role: 'Serial tech founder', format: 'Product demos',
    path: ['A smart watch', 'A taxi app', 'Measuring AI answers'],
    goal: 'Does AI send people to the right page?', topic: 'AI assistants', medium: 'video',
    ask: ['Please test Romanian questions next', 'Can you compare the assistants side by side?'],
    campaign: 'Compare all the assistants live in front of an audience please',
    comment: 'It sent me to last year’s event.', criticism: 'The demo skipped the price.',
    options: [
      ['Romanian', 'Romanian question test', 'Public facts · 20 questions', 'Assistants can answer differently from one day to the next.', 'Ask 20 matched questions in two languages. Let one person check every answer against the official page.'],
      ['Compare', 'Side by side demo', 'Tech Evening · 10 minutes', 'Part of this interest came from one shared fan prompt.', 'Run one recorded comparison before booking a live one.'],
      ['Ranking', 'Paid ranking', 'Answer Boost · Monthly', '', '', 'It sells a place in AI answers that nobody can verify.'],
    ],
    counts: [[6, 30, 6, 6], [6, 54, 12, 12]],
    loyal: 12,
    market: [[88, 31], [172, 102]],
    traffic: [[9800, 44, 41, 88, 160, 19], [22500, 41, 120, 205, 370, 33]],
  },
  {
    id: 'dinu', region: 'build', name: 'Dinu Prisma', role: 'AI educator', format: 'Short lessons',
    path: ['Video launches', 'Design automation', 'AI lessons for teams'],
    goal: 'Will a practical lesson bring viewers back?', topic: 'AI lessons', medium: 'video',
    ask: ['Please show a spreadsheet example', 'Can you record a lesson for teachers?'],
    campaign: 'Record a free lesson for teachers before the holidays please',
    comment: 'I used this at work the next morning.', criticism: 'Too fast for someone new to this.',
    options: [
      ['Spreadsheet', 'Spreadsheet lesson', 'Own channel · 6 minutes', 'People may save a lesson and never watch it.', 'Publish one worked example and one introduction of equal length. Count who returns within 7 days.'],
      ['Teachers', 'Lesson for teachers', 'School Nine · Pilot', 'Part of this interest came from one shared fan prompt.', 'Teach one class of 15. Ask for a second date before making a series.'],
      ['Course', 'Certificate course', 'Fast Diploma · Paid', '', '', 'The certificate is not recognised by any school.'],
    ],
    counts: [[3, 24, 3, 3], [5, 45, 10, 5]],
    loyal: 11,
    market: [[120, 52], [210, 131]],
    traffic: [[5200, 71, 48, 90, 130, 15], [9700, 74, 96, 170, 240, 29]],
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
export const directory = creators.map(({ id, region, name, role, path, format, goal, topic, periods }) => ({
  id, region, name, role, path, format, goal, topic, posts: periods[0].posts.length + periods[1].posts.length,
}))
