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
const tokens = s => new Set(s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu))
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

export function identity(home, accounts) {
  const platforms = distinct(accounts.map(p => p.platform))
  const genres = distinct(accounts.flatMap(p => p.genres))
  const distinctTopics = genres.filter(g=>g.toLowerCase() !== home.craft.toLowerCase())
  const topics = distinctTopics.length ? ' · ' + words(distinctTopics.slice(0, 3)) : ''
  const career = home.name + ' · ' + home.craft + topics + (platforms.length ? ' on ' + words(platforms) : '') + '.'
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
export function privateCareer(career, account) {
  if (account?.source !== 'summary' && !(account?.source === 'local' && !account.fictional)) return career
  const r = account.result
  const { prior, current, filteredGrowth, fragile, reason } = r
  const scope = [account.platform, account.format, account.distribution].join(' · ')
  const detail = ' ' + scope + ' · ' + prior.posts + ' earlier and ' + current.posts + ' recent posts. '
  if (filteredGrowth == null) return career + detail + reason
  if (r.promptSensitivity?.directionChanged || r.promptSensitivity?.score === null ||
      r.disclosureCheck?.directionChanged || r.disclosureCheck?.score === null || fragile) {
    return career + detail + r.guidance.caution
  }
  const amount = Math.abs(filteredGrowth)
  const detailChange = amount < .05 ? 'by less than 0.1%' : amount.toFixed(1)+'%'
  return career + detail + (filteredGrowth === 0 ? 'The reviewed rate held steady.' :
    'Reviewed responses per post ' + (filteredGrowth > 0 ? 'rose ' : 'fell ') + detailChange + '.')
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
