/**
 * Stand-in for the recommendation backend. The page only calls loadFeed(), so connecting
 * the real service means replacing that one function. Posts arrive ranked.
 *
 * post:   { id, by, at, text, likes, stats, reviews }
 * stats:  three to six of these, most important first, in any mix
 *   { kind: 'crowd', people, noise }          answers counted and set aside
 *   { kind: 'index', score }                  the earlier rate is 100
 *   { kind: 'bars', values, was }             answers per post, and the earlier rate
 *   { kind: 'back', back, of }                earlier accounts that came back
 *   { kind: 'growth', raw, real }             growth in %, before and after the filter
 *   { kind: 'change', what, from, to }        what: views, seconds, follows, shares or clicks
 *   { kind: 'ask', text, accounts }           what people ask for
 *   { kind: 'market', documented, assisted, unknown, generated }
 *   { kind: 'path', steps }                   the career so far
 * review: { by, stars, text }
 *
 * The figures are the ones the engine gives for the same creator. A test compares them.
 * Posts, likes and reviews are invented.
 */

const views = (from, to) => ({ kind: 'change', what: 'views', from, to })
const seconds = (from, to) => ({ kind: 'change', what: 'seconds', from, to })
const shares = (from, to) => ({ kind: 'change', what: 'shares', from, to })
const clicks = (from, to) => ({ kind: 'change', what: 'clicks', from, to })
const crowd = (people, noise) => ({ kind: 'crowd', people, noise })
const index = score => ({ kind: 'index', score })
const bars = (was, ...values) => ({ kind: 'bars', was, values })
const back = (n, of) => ({ kind: 'back', back: n, of })
const growth = (raw, real) => ({ kind: 'growth', raw, real })
const ask = (accounts, text) => ({ kind: 'ask', accounts, text })
const market = (documented, assisted, unknown, generated) => ({ kind: 'market', documented, assisted, unknown, generated })
const path = (...steps) => ({ kind: 'path', steps })
const review = (by, stars, text) => ({ by, stars, text })

export const FEED = [
  {
    id: 'harbour', by: 'vlad', at: 'Today', likes: 214,
    text: 'The harbour clip went everywhere. With the adverts taken out, the crowd got smaller and a lot more real.',
    stats: [crowd(117, 171), ask(27, 'Please bring the beach party to Constanța'), index(162.5), views(64000, 402000), growth(191, 63), path('Daily vlogs', 'Own production company', 'A festival on the sand')],
    reviews: [review('costin', 5, 'Worked the water stand that weekend. The crowd was real, I refilled their bottles.'), review('mihnea', 4, 'Great night. Please open the second ticket gate earlier.'), review('ada', 4, 'The clip never says which harbour. I had to look it up.')],
  },
  {
    id: 'comeback', by: 'teo', at: 'Today', likes: 96,
    text: 'No streaks and no alarms. One reading a day, and more than half of you came back for it.',
    stats: [back(31, 48), ask(14, 'Please try a short series on forgiveness'), seconds(52, 55)],
    reviews: [review('tudor', 5, 'I build the app and still read this one on the tram.'), review('crina', 4, 'Calm and short. I would like a print version.')],
  },
  {
    id: 'bridge', by: 'mara', at: 'Yesterday', likes: 341,
    text: 'I rewrote the bridge without drums. Cluj noticed first.',
    stats: [index(150), crowd(120, 120), ask(28, 'Please play Cluj again this summer'), back(32, 80)],
    reviews: [review('sandu', 5, 'I offered drums. She was right to say no.'), review('luca', 4, 'Strong live. The recording still needs a better room.')],
  },
  {
    id: 'bloopers', by: 'alma', at: 'Yesterday', likes: 187,
    text: 'The taxi blooper beat the official trailer. I am only a little offended.',
    stats: [views(88000, 164000), growth(78, 40), ask(26, 'Please post more bloopers from the set'), bars(10, 13, 13, 13, 13, 13, 16, 15, 16), shares(1200, 2600)],
    reviews: [review('cezar', 5, 'The cut on the door slam is perfect timing.'), review('vlad', 3, 'Funny, but it gives away the ending.')],
  },
  {
    id: 'assistants', by: 'radu', at: 'Yesterday', likes: 73,
    text: 'I asked four assistants where my next talk is. One of them sent me to last year.',
    stats: [ask(11, 'Please test Romanian questions next'), index(180), market(48, 10, 12, 102), path('A smart watch', 'A taxi app', 'Measuring AI answers')],
    reviews: [review('dinu', 4, 'Useful test. Show the questions too, so we can repeat it.')],
  },
  {
    id: 'venue', by: 'ada', at: 'Tuesday', likes: 128,
    text: '25 of you asked me to say the venue first. The next clip opens with it.',
    stats: [bars(9, 11, 11, 11, 11, 11, 11, 14, 14, 14), shares(980, 2400), ask(25, 'Please say the venue at the start'), growth(92, 33)],
    reviews: [review('mara', 5, 'My guests stopped writing to me for directions.'), review('costin', 3, 'Better. Now say the date as well.')],
  },
  {
    id: 'startup', by: 'tudor', at: 'Tuesday', likes: 54,
    text: 'We rebuilt how the app starts. The index did not move, and that is fine. People stayed.',
    stats: [back(22, 40), index(100), path('Streaming servers', 'A shelf of phone apps', 'The engine of a faith app'), seconds(61, 63)],
    reviews: [review('teo', 5, 'My mother’s phone is nine years old and it opens at once.'), review('radu', 4, 'Honest numbers. It signed me out once after the update.')],
  },
  {
    id: 'water', by: 'costin', at: 'Monday', likes: 61,
    text: 'Nobody could name the logo on the stage. Everybody remembered the free water.',
    stats: [ask(19, 'Please bring the water stands back'), bars(7, 8, 8, 8, 8, 7, 7, 7, 10, 10, 11), index(120)],
    reviews: [review('vlad', 5, 'Cheapest stand we had and the longest queue.')],
  },
  {
    id: 'studio', by: 'sandu', at: 'Monday', likes: 276,
    text: 'One synth, one bad chair, and the second drop is finally loud enough.',
    stats: [growth(86, 56), crowd(98, 84), clicks(380, 1120), ask(22, 'Please break down the bassline'), back(24, 63)],
    reviews: [review('mara', 4, 'Huge in the car. The vocal is a bit buried.'), review('ada', 5, 'This is the clip I would put money behind.')],
  },
  {
    id: 'links', by: 'crina', at: 'Monday', likes: 39,
    text: 'I opened every link on the release page by hand. One of them played the wrong single.',
    stats: [market(51, 11, 13, 96), clicks(540, 760), index(120)],
    reviews: [review('luca', 5, 'She found it before the artist did.'), review('sandu', 4, 'Fixed in an hour. Thank you.')],
  },
  {
    id: 'seven', by: 'cezar', at: 'Last week', likes: 152,
    text: 'More than a million views, seven seconds each. I would trade half of them for one more sentence.',
    stats: [views(510000, 1240000), seconds(9, 7), crowd(90, 158), ask(20, 'Please make more with the grandmother'), growth(88, 29)],
    reviews: [review('alma', 4, 'The first line works. After that I needed a reason to stay.'), review('teo', 5, 'My team still quotes the grandmother.')],
  },
  {
    id: 'wristband', by: 'mihnea', at: 'Last week', likes: 33,
    text: 'Fewer replies this month. I think the wristband page finally makes sense.',
    stats: [bars(9, 6, 6, 6, 9, 9, 9), index(83.3), ask(9, 'Please explain the wristband step'), clicks(880, 1040)],
    reviews: [review('vlad', 4, 'The help desk was quiet for the first time.'), review('ada', 3, 'Still cannot change the name on my pass.')],
  },
  {
    id: 'vienna', by: 'luca', at: 'Last week', likes: 198,
    text: 'A shop in Vienna played it. Poland asked for it by name.',
    stats: [path('Artist manager', 'First export hit', 'An international label'), views(240000, 355000), ask(16, 'Please release the single in Poland'), back(29, 80), market(74, 15, 18, 88)],
    reviews: [review('crina', 5, 'All the country links work. I checked.'), review('mara', 4, 'Good song. The English version feels forced.')],
  },
  {
    id: 'lessons', by: 'dinu', at: 'Last week', likes: 47,
    text: 'Only eight lessons so far, so there is no index yet. Fair enough.',
    stats: [seconds(71, 74), bars(9, 8, 7, 10, 10, 10), ask(9, 'Please show a spreadsheet example')],
    reviews: [review('radu', 5, 'Used the second lesson at work the next morning.'), review('tudor', 3, 'Too fast for a beginner.')],
  },
]

const PEOPLE = ['crina', 'radu', 'alma']
const JOBS = [
  { title: 'Stage manager, four nights', place: 'Constanța', by: 'vlad' },
  { title: 'Second synth player', place: 'Cluj-Napoca', by: 'mara' },
  { title: 'Android engineer', place: 'Remote', by: 'tudor' },
]

/** TODO(backend): replace the body with the request to the recommendation service. */
export async function loadFeed() {
  return structuredClone({ posts: FEED, people: PEOPLE, jobs: JOBS })
}
