// The twenty synthetic creators of data/synthetic-creators, ready for the shared engine.
// Every file there holds one event log. Nothing in it is changed here: a creator only
// gets the id of the roster and a region on the map.
import { readFile } from 'node:fs/promises'

const DATA = new URL('../data/synthetic-creators/', import.meta.url)
const read = async path => JSON.parse(await readFile(new URL(path, DATA), 'utf8'))

/** Who lives where. The order decides the place inside a region. */
const PLACES = {
  table: ['sorina', 'miron', 'iulia', 'flori', 'alva'],
  paper: ['ilinca', 'brina', 'vlad', 'naia', 'silvan'],
  bench: ['zenia', 'lazar', 'calin', 'octav', 'nora'],
  open: ['corvin', 'petru', 'sabina', 'alin', 'felix'],
}

export const roster = await read('creators.json')
const byId = new Map(roster.map(p => [p.id, p]))

export const creators = await Promise.all(Object.entries(PLACES).flatMap(([region, ids]) => ids.map(async id => {
  const { age, city, platform, followers, series, topics, background, product, event, dataset } = byId.get(id)
  return { ...await read(dataset), id, region, age, city, platform, followers, series, episodes: topics, background, product, event }
})))

export const directory = creators.map(({ options, periods, medium, fictional, ...info }) => ({ ...info, posts: periods[0].posts.length + periods[1].posts.length }))
