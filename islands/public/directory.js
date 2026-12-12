import { fold } from './basics.js'

/** The filters of the directory. Plain functions over the rows the server sent. */

export const EMPTY = { query: '', platform: '', region: '', city: '', min: '', max: '', quality: '', traffic: false }

/** What each menu can offer, read from the rows themselves, with the number of creators. */
export function choices(people) {
  const of = key => {
    const seen = new Map()
    for (const p of people) if (p[key] != null) seen.set(p[key], (seen.get(p[key]) ?? 0) + 1)
    return [...seen].map(([value, count]) => ({ value, label: value, count })).sort((a, b) => a.label.localeCompare(b.label, 'ro'))
  }
  return { platform: of('platform'), region: of('region'), city: of('city'), quality: of('quality'), traffic: people.filter(p => p.trafficReview).length }
}

/** 84300, 84,300, 84.300 and 84 300 are the same number. Null means there is no limit. */
export function count(text) {
  const plain = text.trim()
  if (!plain) return null
  return /^\d+$/.test(plain) || /^\d{1,3}([ ,. ]\d{3})+$/.test(plain) ? Number(plain.replace(/\D/g, '')) : NaN
}

/** Both limits are part of the range. A range that cannot be read is not applied, and says so. */
export function range({ min, max }) {
  const [low, high] = [count(min), count(max)]
  if (Number.isNaN(low) || Number.isNaN(high)) return { low: null, high: null, field: Number.isNaN(low) ? 'min' : 'max', error: 'Use whole numbers, such as 50000. This limit is not applied yet.' }
  if (low !== null && high !== null && low > high) return { low: null, high: null, field: 'both', error: 'The first number is higher than the second. This range is not applied yet.' }
  return { low, high, error: null }
}

const ORDER = {
  name: () => 0,
  most: (a, b) => b.followers - a.followers,
  fewest: (a, b) => a.followers - b.followers,
}

export function pick(people, filters, sort = 'name') {
  const words = fold(filters.query).split(/\s+/).filter(Boolean)
  const { low, high } = range(filters)
  return people.filter(p => {
    const text = fold([p.name, p.role, p.city, p.series, ...p.episodes, p.goal].join(' '))
    return words.every(w => text.includes(w))
      && ['platform', 'region', 'city', 'quality'].every(key => !filters[key] || p[key] === filters[key])
      && (low === null || p.followers >= low) && (high === null || p.followers <= high)
      && (!filters.traffic || p.trafficReview)
  }).sort((a, b) => (ORDER[sort] ?? ORDER.name)(a, b) || a.name.localeCompare(b.name, 'ro'))
}
