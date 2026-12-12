// The feed, made from the same event logs as the islands. The words of the posts and the
// reviews are written here. Every figure, date, request and fan comment is read from the
// creator's data, and the figures are the ones the engine gives.
import { analyze, eligible } from '../engine.mjs'
import { classifyIntent } from '../matching.mjs'
import { creators } from './creators.mjs'

const review = (by, stars, text) => ({ by, stars, text })

/** show: three to six figures, most important first. See figures() for the names. */
const POSTS = [
  {
    by: 'sorina', likes: 412, show: ['ask', 'crowd', 'index', 'bars', 'path'],
    text: 'A fan campaign filled the replies. With it, the table is fuller than last month. Without it, some chairs are empty. Both counts are on my island.',
    reviews: [review('miron', 5, 'I baked for the jam well saucer. It holds exactly one spoon.'), review('alva', 4, 'Lovely glaze. I want to see it after a month in the sun.'), review('lazar', 5, 'Send me the outline. I will weave it a tray.')],
  },
  {
    by: 'zenia', likes: 2310, show: ['views', 'seconds', 'crowd', 'growth', 'ask'],
    text: 'The laundry room in a mint tin went everywhere. Most people stayed for a few seconds. The ones who stayed longer found the missing sock.',
    reviews: [review('octav', 5, 'My cat tried to move in.'), review('calin', 4, 'The drawer really sticks. I checked the video twice.')],
  },
  {
    by: 'corvin', likes: 96, show: ['back', 'index', 'seconds', 'path'],
    text: 'Fewer replies this month, and most of you are people I already know from the bench. The jackdaws are still trading perches.',
    reviews: [review('silvan', 5, 'I pass that bench on my trail. He is right about the jackdaws.'), review('naia', 5, 'Ten quiet minutes. The tally at the end is my favourite part.')],
  },
  {
    by: 'nora', likes: 538, show: ['clicks', 'index', 'ask', 'bars', 'back'],
    text: 'I stitched a roundabout on a knee patch and a lot of you clicked to see the back of it. The knots are under the river.',
    reviews: [review('alva', 5, 'She used my onion skin thread for the park. I am proud.'), review('ilinca', 5, 'The reverse side is as tidy as a book spine.')],
  },
  {
    by: 'vlad', likes: 61, show: ['growth', 'crowd', 'index', 'ask'],
    text: 'It looked like my best month. Then we set the copied adverts aside and the growth turned into a drop. The shopping list does not lie.',
    reviews: [review('ilinca', 4, 'Honest post. The broad nib still bleeds through my paper.'), review('silvan', 4, 'I bought the fine nib for the trail. It froze, but it wrote.')],
  },
  {
    by: 'iulia', likes: 1490, show: ['follows', 'crowd', 'ask', 'growth', 'path'],
    text: 'A lot of new people came for the sour cherry half-moons. Welcome. Friday is fold day, and we always cut one open at the end.',
    reviews: [review('miron', 5, 'Best pleats on the feed. My dough is jealous.'), review('sorina', 4, 'These need a deeper plate. I am on it.')],
  },
  {
    by: 'miron', likes: 655, show: ['shares', 'bars', 'ask', 'index', 'seconds'],
    text: 'One loaf did most of the work this month. Without that video the numbers point the other way, so I am not opening champagne yet.',
    reviews: [review('iulia', 5, 'The two tins side by side taught me more than a book.'), review('flori', 4, 'I put your crusts in my compost. The parsley says thank you.')],
  },
  {
    by: 'flori', likes: 347, show: ['index', 'back', 'ask', 'bars'],
    text: 'Almost half of you came back for the basil cuttings. The most wanted workshop clashes with a recording, so I am looking for another day.',
    reviews: [review('alva', 5, 'I need her marigolds for the next dye pot.'), review('petru', 4, 'Dog tested. He did not eat the mint.')],
  },
  {
    by: 'petru', likes: 803, show: ['bars', 'ask', 'growth', 'path'],
    text: 'The watch time is missing from this month’s export, so I will not guess it. The dogs finished the cardboard maze. All of them cheated.',
    reviews: [review('octav', 4, 'Cardboard maze, plywood version soon? Asking for a cat.'), review('sabina', 5, 'The slow motion sniff deserves an award.')],
  },
  {
    by: 'ilinca', likes: 274, show: ['ask', 'index', 'growth', 'back', 'market'],
    text: 'Twice as many of you asked for the refillable journal as for the class. The glass plate is cleaned and the flax thread is waxed.',
    reviews: [review('brina', 5, 'She opens a book the way I open an envelope.'), review('vlad', 5, 'The paper takes ink without feathering. I tested both sides.')],
  },
  {
    by: 'sabina', likes: 590, show: ['ask', 'bars', 'views', 'path'],
    text: 'My earlier month had only four videos, so it is too early to compare. There are three chalk stars on the court and a lot of you who want the drill pack.',
    reviews: [review('alin', 5, 'We share the court. She leaves better chalk than I do.'), review('felix', 4, 'From above it looks like a kite tail.')],
  },
  {
    by: 'brina', likes: 219, show: ['bars', 'index', 'back', 'ask'],
    text: 'I posted twice as often and each card got fewer replies. Next month there will be fewer cards and more staircases in matchboxes.',
    reviews: [review('ilinca', 5, 'The white paper model is the best part. You can follow every fold.'), review('zenia', 5, 'A staircase in a matchbox. I have a room for it.')],
  },
  {
    by: 'naia', likes: 188, show: ['market', 'ask', 'index', 'path'],
    text: 'Fewer people are painting tide pools this season, and more of you are asking for the postcards. The crab is still hiding in its seam.',
    reviews: [review('felix', 5, 'Same beach, other end. I saw her waiting an hour for a shrimp.'), review('corvin', 4, 'I would like a tally of the shells, please.')],
  },
  {
    by: 'alin', likes: 702, show: ['bars', 'index', 'ask', 'back', 'seconds'],
    text: 'Half the videos, more answers on each one. The slow foot switch stays slow. Count it out loud with me.',
    reviews: [review('sabina', 4, 'The square step works on skates too. Nearly.'), review('petru', 5, 'My dog now waits for the count of four.')],
  },
  {
    by: 'octav', likes: 431, show: ['index', 'bars', 'back', 'ask'],
    text: 'Exactly the same as last month. The cat slept in the box the perch came in, which is also exactly the same as last month.',
    reviews: [review('zenia', 5, 'Please build it at one to twelve.'), review('calin', 4, 'I could not find the hidden joint. Well done.')],
  },
  {
    by: 'alva', likes: 133, show: ['back', 'index', 'path', 'ask'],
    text: 'All of the replies came from new people this month. Hello. The avocado pink faded, as promised, and the walnut did not move.',
    reviews: [review('nora', 5, 'Her onion gold is on three of my jackets.'), review('flori', 5, 'Finally a use for the onion skins I keep forgetting.')],
  },
  {
    by: 'calin', likes: 1875, show: ['bars', 'views', 'index', 'path'],
    text: 'The ring is still on the crooked peg. No offer has enough requests behind it yet, so this month I only make puzzles.',
    reviews: [review('octav', 5, 'Solved it on Sunday. Broke it on Monday. My fault.'), review('lazar', 4, 'The walnut lid slides like a drawer from 1900.')],
  },
  {
    by: 'silvan', likes: 42, show: ['market', 'index', 'back', 'path'],
    text: 'More people are drawing trails and fewer of you are answering me. Both can be true. I walked back the other way and found the stone steps.',
    reviews: [review('corvin', 5, 'Look at the second pine. There is a nuthatch in it.'), review('vlad', 4, 'Graphite on that paper is perfect. Try the grey ink once.')],
  },
  {
    by: 'lazar', likes: 57, show: ['bars', 'seconds', 'path'],
    text: 'Too few comments to compare months, the review says. That is fine. Willow is measured by the inch.',
    reviews: [review('sorina', 5, 'The oval tray carried twelve cups down my stairs.'), review('nora', 4, 'Good pace. I mended a whole sleeve while watching.')],
  },
  {
    by: 'felix', likes: 305, show: ['bars', 'index', 'views', 'path'],
    text: 'Nobody asked me for anything this month. You only talked about the paper swallow. I will take that and some wind.',
    reviews: [review('naia', 5, 'It landed in my tide pool. The shrimp was not impressed.'), review('brina', 5, 'Folds that fly. I have work to do.')],
  },
]

const round = n => Math.round(n * 10) / 10
const bare = text => text.replace(/[\p{Extended_Pictographic}️‍]/gu, '').trim()

/** One figure of a creator, by name. Null when the data does not hold it. */
export function figure(name, r, creator) {
  const { prior: a, current: b } = r
  switch (name) {
    case 'crowd': return { kind: 'crowd', people: b.filtered, noise: b.removed }
    case 'index': return r.score == null ? null : { kind: 'index', score: round(r.score) }
    case 'bars': return { kind: 'bars', was: Math.round(a.filtered / a.posts), values: b.perPost.map(p => p.filtered) }
    case 'back': return { kind: 'back', back: r.loyalty.returning, of: r.loyalty.previous }
    case 'growth': return r.score == null ? null : { kind: 'growth', raw: Math.round(r.observedGrowth), real: Math.round(r.filteredGrowth) }
    case 'ask': {
      const top = r.options.filter(o => !o.blocked && o.own.example).sort((x, y) => y.own.accounts - x.own.accounts)[0]
      return top ? { kind: 'ask', accounts: top.own.accounts, text: bare(top.own.example) } : null
    }
    case 'market': { const { documented, assisted, unknown, generated } = b.market; return { kind: 'market', documented, assisted, unknown, generated } }
    case 'path': return { kind: 'path', steps: creator.episodes.slice(0, 3) }
    default: {
      const m = r.activity.find(x => x.key === name)
      return m?.prior == null || m.current == null ? null : { kind: 'change', what: name, from: m.prior, to: m.current }
    }
  }
}

const texts = new Map(creators.map(c => {
  const counts = new Map()
  for (const r of eligible(c.periods[1])) {
    const text = bare(r.text)
    if (!r.bot && classifyIntent(text).label !== 'request') counts.set(text, (counts.get(text) ?? 0) + 1)
  }
  return [c.id, counts]
}))
/** What fans wrote most often that could only be about this creator. */
function voices({ id, series }) {
  const others = [...texts].filter(([other]) => other !== id)
  return [...texts.get(id)]
    .filter(([text]) => !text.includes(series) && !others.some(([, t]) => t.has(text)))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 2).map(([text, times]) => ({ text, times }))
}

const day = at => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const reviews = new Map(creators.map(c => [c.id, analyze({ id: c.id, consent: true }, creators)]))
const who = id => creators.find(c => c.id === id)

// The feed goes back in time: every six places the posts are one upload older.
const posts = POSTS.map(({ by, show, ...post }, i) => ({
  id: 'by-' + by, by, at: day(who(by).periods[1].posts.map(p => p.at).sort((a, b) => b - a)[Math.floor(i / 6)]), ...post,
  voices: voices(who(by)), stats: show.map(name => figure(name, reviews.get(by), who(by))).filter(Boolean),
}))

/** The plans people asked for most, with the date that is in the creator's calendar. */
const plans = creators.map(c => {
  const r = reviews.get(c.id)
  return { by: c.id, option: r.options[r.suggested] }
}).filter(p => p.option).sort((a, b) => b.option.own.accounts - a.option.own.accounts).slice(0, 4)
  .map(({ by, option }) => ({ by, title: option.title, note: `${option.own.accounts} accounts asked · ${option.partner.split(' · ').at(-1)}` }))

export const feed = { posts, people: ['lazar', 'silvan', 'alva'], plans }
