import { arrow, button, esc, face, many } from './views.js'

/** Markup of the map: its regions, name tags, the card of one island and the zoom. */

const members = (people, region) => people.filter(p => p.region === region.id)

/** Three depths, as on a paper map: the sea with its regions, one region, one island. */
export function map({ people, regions, look, seen, photos }) {
  const picture = p => face({ photos }, p)
  const home = r => (r.home ? `map/${r.id}/${r.home}` : 'map/' + r.id)
  const { level, region: at, id } = look
  const region = regions.find(r => r.id === at)
  const who = people.find(p => p.id === id)
  const back = (label, where) => button(label, 'visit:' + where, { kind: 'crumb' })
  return `
  <div class="field" data-field></div>
  <div class="trail">
    ${level ? `<p>${back('All regions', 'map')}${level === 2 && !region.home ? back(esc(region.name), 'map/' + region.id) : ''}</p>` : ''}
    ${!level ? '<a href="#members" class="member-link">Member islands ↗</a>' : ''}
    <h1 class="pitch${who?.real ? ' as-is' : ''}" tabindex="-1"><span>${level === 0 ? 'Pick a region' : level === 1 ? esc(region.name) : esc(who.name)}</span></h1>
  </div>
  ${level === 0 ? `<ul aria-label="Regions">${regions.map((r, i) => `
    <li><button type="button" class="zone${r.home ? ' real' : ''}" data-zone="${r.id}" data-glass="zone-${r.id}" data-tone="smoke" data-round="26" data-late="${seen ? i * 50 : 1500 + i * 200}" data-do="visit:${home(r)}" data-key="zone-${esc(r.id)}">
      <b>${esc(r.name)}</b><span>${esc(r.note)}</span><em>${r.home ? 'Real channel' : many(members(people, r).length, 'creator')}</em></button></li>`).join('')}</ul>` : ''}
  ${level === 1 ? `<ul aria-label="Creators in ${esc(region.name)}">${members(people, region).map((p, i) => `
    <li><button type="button" class="tag" data-tag="${esc(p.id)}" data-glass="tag-${esc(p.id)}" data-tone="smoke" data-round="24" data-late="${160 + i * 60}" data-do="visit:map/${region.id}/${esc(p.id)}" data-key="tag-${esc(p.id)}">
      ${picture(p)}<b>${esc(p.name)}</b><span>${esc(p.role)}</span></button></li>`).join('')}</ul>` : ''}
  ${level === 2 ? `<section class="card" aria-label="${esc(who.name)}" data-card="${esc(who.id)}" data-glass="card" data-round="28" data-late="180">
      ${picture(who)}<p class="role">${esc(who.role)}</p>
      <a class="plain-button" href="#${esc(who.id)}" data-key="profile">Profile</a>
      ${button((who.real ? 'Open the report' : 'View analysis') + arrow, 'analysis:' + esc(who.id))}
    </section>` : ''}
  <div class="zoom" data-solid data-glass="zoom" data-round="25" data-tone="smoke" role="group" aria-label="Zoom, depth ${level + 1} of 3">
    ${button('−', 'zoom:out', { kind: 'round', off: level === 0, more: ' aria-label="Zoom out"' })}
    <span aria-hidden="true">${[0, 1, 2].map(i => `<i${i === level ? ' class="on"' : ''}></i>`).join('')}</span>
    ${button('+', 'zoom:in', { kind: 'round', off: level === 2, more: ' aria-label="Zoom in"' })}
  </div>`
}
