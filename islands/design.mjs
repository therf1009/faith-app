// This model makes decorative choices only. It never sees a login, handle,
// comment, subscriber count or score. Its training examples are original.
import { createHash } from 'node:crypto'

const examples = {
  studio: 'art design studio photography drawing illustration printmaking fashion craft painting diy film writing beauty moda arta desen fotografie ilustratie cinema printmaker artist pens books',
  garden: 'plant plants flowers gardening botany garden nature birds ecology florals gradina natura plante flori animale botanica animals wildlife ceramic pottery herbs',
  stage: 'music band dance pop rock live musician theatre audio piano concert singing comedy podcast dj muzica dans teatru cantaret chitara singer guitar acting',
  arcade: 'game gaming console esports games gamer streamer twitch tech programming minecraft fortnite jocuri tehnologie software developer coding developer speedrunning',
  trail: 'sports travel hiking outdoors fitness athlete football cycling adventure skate mountains running sport fotbal calatorii drumetii ciclism munte climbing trail skater',
  kitchen: 'cooking cook food recipes kitchen bakery baking chef bread pastry retete bucatarie mancare gatit paine brutar baker coffee cuisine restaurant',
}
// Map occupations and inflections to existing terms. This keeps the weight
// of a concept independent of how many spellings a language contributes.
const aliases = new Map()
for (const [word, forms] of Object.entries({
  art:'artwork fineart painter sculptor sculpture pictor pictorita pictura sculptorita',
  illustration:'illustrator illustrations ilustrator ilustratoare ilustratii caricaturist animator animation animatie',
  photography:'photograph photographs photographer photographers foto fotograf fotografa portrait portraits',
  design:'designer designers typography lettering letterer graphics graphic graphicdesign architecture architect arhitect grafica',
  beauty:'makeup beautician skincare cosmetics machiaj cosmeticiana',
  writing:'writer author poet poetry novelist literature scriitor scriitoare poezie literatura',
  film:'filmmaker videographer videography filmmaking cinematic cinematographer regizor videograf',
  craft:'handmade textile textiles crochet crafts crafting knitter knitting sewing crosetat cusut broderie',
  fashion:'stylist styling outfits clothing tailoring croitor',
  garden:'gardener gardeners horticulture horticulturist gradinar gradinarit',
  flowers:'flower florist floral florar florarie florista',
  ceramic:'ceramics ceramist ceramicist potter ceramica olar olarit',
  animals:'pets pet dog dogs cats pisici caini',
  music:'musical musicians bandleader producer songwriter violin violinist saxophone muzician muziciana muzicieni compozitor violonist',
  dance:'dancer dancing choreography choreographer dansator dansatoare coregraf',
  singing:'singers vocalist vocals rapper cantareata solist solista interpret rap',
  piano:'pianist pian', guitar:'guitarist chitarist',
  comedy:'comedian standup umor comedie',
  theatre:'theater actor actress actrita drama',
  podcast:'podcaster podcasts podcasting',
  gaming:'gamers gameplay videogames videogame gamedev joc jocurile',
  streamer:'streamers streaming livestream livestreaming',
  programming:'programmer coder dev programator programare',
  tech:'technology computers computer robotics gadgets robotica',
  travel:'traveler traveller tourism travelling traveling wanderlust turist turism calator calatoare vacante',
  hiking:'hiker backpacking camping camper drumet drumetie',
  sport:'sportsman sportive coach coaching antrenor antrenoare tenis tennis basketball rugby yoga pilates',
  fitness:'workout gym bodybuilding wellness exercitii sala',
  cycling:'cyclist bicycle biking biker bicicleta ciclist',
  running:'runner marathon alergare alergator',
  climbing:'climber mountaineer escalada alpinist',
  skate:'skateboard skateboarding skateboarder',
  cooking:'culinary cooks bucatar bucatareasa gateste gatire gatitul gatind',
  food:'foodie foodies gastronomy gastronomie alimente restaurante',
  baking:'cakes cake pastries patisserie patiserie patiser cofetar cofetarie prajituri',
  recipes:'recipe reteta retetele', coffee:'barista cafe cafea',
})) for (const form of forms.split(' ')) aliases.set(form,word)
const normalize = s => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
const tokens = s => new Set((normalize(s).match(/[\p{L}\p{N}]+/gu) ?? []).map(w=>aliases.get(w) ?? w))
const corpus = Object.entries(examples).map(([label, words]) => ({ label, words: tokens(words) }))

// Cosine similarity on binary term vectors, one prototype per motif.
// Ties and unknown topics use the stable seed instead of making a factual claim.
function chooseMotif(text, seed) {
  const words = tokens(text)
  const scores = corpus.map(entry => {
    const shared = [...entry.words].filter(word => words.has(word)).length
    return shared / Math.sqrt(entry.words.size * Math.max(1, words.size))
  })
  const best = Math.max(...scores)
  const ties = corpus.filter((_, i) => scores[i] === best)
  return ties[seed % ties.length].label
}

export const palette = ['lagoon', 'coral', 'iris', 'honey', 'forest', 'dusk']
export const motifs = Object.keys(examples)
export const landforms = ['cove', 'terrace', 'ridge']
export const accents = ['leaves', 'prints', 'notes', 'stars', 'flags', 'tiles', 'rings', 'stones']
const detail = { studio: 'prints', garden: 'leaves', stage: 'notes', arcade: 'stars', trail: 'flags', kitchen: 'tiles' }

export const distinct = list => [...new Map(list.map(s => [s.toLowerCase(), s])).values()]
const words = list => new Intl.ListFormat('en').format(list)
const brief = (values, noun) => words(values.length <= 3 ? values : [
  ...values.slice(0,2), (values.length-2)+' more '+noun,
])

function introduction(home, platforms, genres) {
  const craft = home.craft.trim()
  const signature = home.name+' · '+craft+(/[.!?…]$/u.test(craft) ? '' : '.')
  if (!platforms.length) return signature
  const topics = genres.filter(g=>normalize(g)!==normalize(craft))
  const subject = topics.length ? ' about '+brief(topics,'topics') : ''
  return signature+' Posts'+subject+' on '+brief(platforms,'platforms')+'.'
}

export function identity(home, accounts) {
  const platforms = distinct(accounts.map(p => p.platform))
  const genres = distinct(accounts.flatMap(p => p.genres))
  const career = introduction(home, platforms, genres)
  const hash = createHash('sha256').update(JSON.stringify([home.member_id, home.craft, genres])).digest()
  const seed = hash.readUInt32LE(0)
  const motif = chooseMotif([home.craft, ...genres].join(' '), seed)
  const rest = accents.filter(a => a !== detail[motif])
  // Keep the original result in slot 0. The other slots sample disjoint
  // palette offsets. Each option has its own silhouette and small accent.
  const shifts = [0,1+hash[7]%2,3+hash[8]%3]
  const islandOptions = shifts.map((offset,i) => ({
    version: 1, seed: i ? hash.readUInt32LE(8+i*4) : seed, motif,
    palette: palette[(hash[4]+offset) % palette.length],
    landform: landforms[(hash[5]+i) % landforms.length],
    accents: [detail[motif], rest[(hash[6]+offset) % rest.length]], method: 'local',
  }))
  const island = islandOptions[home.island_choice ?? 0]
  return { career, island, islandOptions, platforms, genres }
}

// Only approved private counts may inform the personal narrative. An example
// attached to an account is never presented as that creator's history.
const rateNumber = new Intl.NumberFormat('en', { maximumFractionDigits:2 })
const posts = n => n+' '+(n === 1 ? 'post' : 'posts')
export function privateCareer(career, account, accounts = [account]) {
  if (account?.source !== 'summary' && !(account?.source === 'local' && !account.fictional)) return career
  const r = account.result
  const { prior, current, filteredGrowth, fragile, reason } = r
  // Two channels may share both the platform and format. The private
  // description follows the saved primary even while another tab is open.
  const format = account.format + ' (' + account.distribution + ')'
  const scope = accounts.length > 1
    ? 'Your primary series, '+account.handle+' on '+account.platform+' '+format+','
    : 'Your '+format+' comparison'
  const coverage = prior.posts === current.posts ? posts(prior.posts)+' in each period' :
    posts(prior.posts)+' in the first period and '+posts(current.posts)+' in the second'
  const detail = ' '+scope+' covers '+coverage+'. '
  if (filteredGrowth == null) return career + detail + reason
  if (r.promptSensitivity?.directionChanged || r.promptSensitivity?.score === null ||
      r.disclosureCheck?.directionChanged || r.disclosureCheck?.score === null || fragile) {
    return career + detail + r.guidance.caution
  }
  const amount = Math.abs(filteredGrowth)
  const detailChange = amount < .05 ? 'by less than 0.1%' : Number(amount.toFixed(1))+'%'
  const start = rateNumber.format(prior.rate), end = rateNumber.format(current.rate)
  const movement = filteredGrowth === 0 ? 'held steady at '+end :
    (filteredGrowth > 0 ? 'rose ' : 'fell ') + detailChange + (start === end ? '' : ', from '+start+' to '+end)
  return career + detail + 'Reviewed responses per post ' + movement + '.'
}

// A transport-independent prompt boundary for a future authorised trial.
// The runnable server has no provider transport or switch to enable one.
// Even a mock receives only enumerated decoration, never free-form user input.
const choice = values => ({ type: 'string', enum: [...values] })
const schema = {
  type: 'object', additionalProperties: false,
  required: ['palette', 'motif', 'landform', 'accents'],
  properties: {
    palette: choice(palette), motif: choice(motifs), landform: choice(landforms),
    accents: { type: 'array', minItems: 2, maxItems: 2, items: choice(accents) },
  },
}

export function designRequest(local) {
  if (!motifs.includes(local.motif) || !palette.includes(local.palette)) throw new TypeError('Invalid design context.')
  const context = JSON.stringify({ motif: local.motif, preferredPalette: local.palette })
  const response = structuredClone(schema)
  response.properties.motif = choice([local.motif])
  return {
    model: 'gemini-3.1-flash-lite',
    input: 'Choose art direction for one handmade FAITH island on dark glass. Preserve the subject. ' +
      'Arrange a clear silhouette at 140 pixels. A cove is a curved edge, a terrace is scalloped and a ridge has cut corners. ' +
      'Pick a palette near the preference and two distinct accents. Use a subject cue such as notes for a stage, ' +
      'prints for a studio or flags for a trail, plus a contrasting small detail. Decoration only. ' +
      'Never infer identity, success, audience, provenance or AI authorship. Return just the requested JSON. Context: ' + context,
    response_format: { type: 'text', mime_type: 'application/json', schema: response },
  }
}

export function applyDesign(local, output) {
  if (typeof output !== 'string' || output.length > 512) return local
  let value
  try { value = JSON.parse(output) } catch { return local }
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 4 ||
      !schema.required.every(k => Object.hasOwn(value, k)) || !palette.includes(value.palette) ||
      value.motif !== local.motif || !landforms.includes(value.landform) || !Array.isArray(value.accents) ||
      value.accents.length !== 2 || new Set(value.accents).size !== 2 || !value.accents.every(a => accents.includes(a))) return local
  return { ...local, ...value, method: 'model' }
}

// An injectable interface for an approved structured-output trial. No provider
// client, token or network fallback is configured. A test double can exercise
// both sides of the interface without giving it any personal information.
export async function designWith(local, complete) {
  if (typeof complete !== 'function') return local
  try {
    const response = await complete(designRequest(local))
    return applyDesign(local, response?.output_text)
  } catch {
    return local
  }
}
