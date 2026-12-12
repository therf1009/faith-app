import { arrow, button, esc, many, num } from './views.js'

export const defaults = () => ({ q: '', genre: '', platform: '', following: false, page: 1 })
export const isMemberId = s => /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(s)
export function query(filters, id) {
  if (id) return '?id=' + encodeURIComponent(id)
  const { q, genre, platform, following, page } = filters
  return '?' + new URLSearchParams({ q, genre, platform, following: following ? '1' : '0', page, limit: 12 })
}

export function read(form) {
  const values = new FormData(form)
  const get = name => String(values.get(name) || '').trim()
  return { q: get('q'), genre: get('genre'), platform: get('platform'), following: values.has('following'), page: 1 }
}

const objects = {
  studio: 'an easel, brushes and paint', garden: 'a flower garden and watering can',
  stage: 'a keyboard and two speakers', kitchen: 'a layer cake and a cup of coffee',
  arcade: 'an arcade cabinet with a joystick', trail: 'a hiking tent below snowy peaks',
}

export function portrait(info, full = true) {
  if (!info) return ''
  const { palette, motif, landform } = info
  const description = esc(`A ${palette} ${landform} with ${objects[motif]}`)
  const label = esc(motif[0].toUpperCase()+motif.slice(1)+' · '+landform)
  const directions = 'Use the left and right arrow keys or drag to turn. Home resets the view.'
  return `<div class="member-art theme-${esc(palette)} ${full ? 'turntable' : 'miniature'}">
    <canvas data-print ${full ? 'data-turntable tabindex="0" role="img" width="864" height="648" aria-label="'+description+'. '+directions+'"' : 'width="432" height="324" aria-hidden="true"'}>${description}</canvas>
    <p class="print-caption">${description}</p>
    ${full ? `<div class="turns" role="group" aria-label="Turn the island">
      <button type="button" data-turn="-1" aria-label="Turn left">‹</button>
      <button type="button" data-turn="0" title="Return to the front" aria-label="${label}. Return to the front">${label}</button>
      <button type="button" data-turn="1" aria-label="Turn right">›</button>
    </div>` : ''}
  </div>`
}

function follow(person, pending) {
  if (person.mine) return '<a class="chip" href="#me">My space</a>'
  const title = person.following ? 'Following' : 'Follow'
  const description = (person.following ? 'Unfollow ' : 'Follow ') + esc(person.name)
  return button(title, 'follow:'+person.id, {
    key:'follow-'+person.id, kind:'chip follow', off:pending,
    more:` aria-label="${description}" aria-pressed="${person.following}"`,
  })
}

const field = (label, name, value, hint, max=100, list='') => `<div class="field-row">
  <label for="member-${name}">${label}</label>
  <input type="search" autocomplete="off" id="member-${name}" data-key="member-${name}" name="${name}" value="${esc(value)}"
    placeholder="${hint}" maxlength="${max}" ${list}>
</div>`

function filters(f, platforms) {
  const open = f.platform || f.genre || f.following
  return `<form id="member-filters" role="search" aria-label="Find members">
    ${field('Search', 'q', f.q, 'Name, craft')}
    <button class="chip member-more" type="button" aria-controls="member-extra" aria-expanded="${Boolean(open)}" data-do="memberMore" data-key="member-more">Filters</button>
    <div id="member-extra"${open ? ' class="expanded"' : ''}>
    ${field('Platform', 'platform', f.platform, 'All platforms',32,'list="networks"')}
    <datalist id="networks">${platforms.map(p=>`<option value="${esc(p.platform)}"></option>`).join('')}</datalist>
    ${field('Genre', 'genre', f.genre, 'All genres', 40)}
    <label class="check"><input type="checkbox" name="following" data-key="linked"${f.following?' checked':''}><span>Following</span></label>
    </div>
    <button class="main" type="submit" data-key="filter-members">Find${arrow}</button>
  </form>`
}

const filtered = f => Boolean(f.q || f.genre || f.platform || f.following)
const clear = f => filtered(f) ? button('Clear filters','clearMembers',{kind:'plain-button'}) : ''

function pager(group, f) {
  const { total, page, limit } = group
  const count = Math.ceil(total/limit)
  if (count < 2) return ''
  const move = (name, value, off) => button(name,'memberPage:'+value,{key:'group-'+name,kind:'chip',off})
  return `<nav class="group-nav" aria-label="Member pages">
    ${move('Previous',page-1,f.page===1)}<span>${num(page)} / ${num(count)}</span>${move('Next',page+1,f.page>=count)}
  </nav>`
}

function memberCard(p,pending) {
  const networks = p.platforms.slice(0,3).join(' · ')
  return `<li class="member-tile theme-${esc(p.island.palette)}">
    <a class="visit-member" href="#members/${p.id}" data-key="member-${p.id}">
      ${portrait(p.island,false)}
      <div><h2>${esc(p.name)}</h2><p>${esc(p.craft)}</p></div>
    </a>
    <div class="member-foot"><p>${esc(networks)}${p.platforms.length>3 ? ' +'+(p.platforms.length-3) : ''}</p>
    ${follow(p,pending)}</div>
  </li>`
}

function detail(s,p) {
  return `<div class="community one-member">
    <div class="space-line"><a class="chip" href="#members">‹ ${filtered(s.memberFilters) || s.memberFilters.page > 1 ? 'Back to results' : 'All members'}</a><a class="plain-button" href="#list">Creator examples</a></div>
    ${!p ? `<section class="space-panel lens">
      <h1 tabindex="-1">Island unavailable</h1>
      <p>This creator has no listed island. Their profile may be private.</p>
    </section>` :
    `<section class="hero-space space-panel lens">
      <div class="space-cap">
        <p class="space-tag">Member island</p>
        <h1 tabindex="-1">${esc(p.name)}</h1>
        <p>${esc(p.career.replace(p.name+' · ',''))}</p>
        ${p.genres.length ? `<ul class="topic-tags" aria-label="Genres">${p.genres.map((g,i)=>`<li>${button(esc(g),'topic:'+i,{kind:'chip'})}</li>`).join('')}</ul>` : ''}
        <div class="space-line">${follow(p,s.pending)}</div>
      </div>
      ${portrait(p.island)}
    </section>`}
  </div>`
}

export function browse(s) {
  const { memberId, group, memberFilters: f, home } = s
  if (!group) return `<section class="community space-panel lens">
    <h1 tabindex="-1">${memberId ? 'Member island' : 'Member islands'}</h1>
    ${s.error ? `<p>${esc(s.error)}</p><div class="space-line">${button('Try again','retryMembers')}<a class="chip" href="#list">Back to creators</a></div>` : '<p role="status">Opening the islands…</p>'}
  </section>`
  if (memberId) return detail(s,group.items[0])
  const copy = filtered(f) ? 'Try another name, platform or genre, or clear your filters.' :
    'Only creators who choose to list an island appear here. You can explore the original islands while this group grows.'
  return `<div class="community">
    <section class="space-panel lens member-heading">
      <div class="space-line">
        <h1 tabindex="-1">Member islands</h1>
        <a class="plain-button" href="#list">Creator examples</a>
      </div>
      ${filters(f,home.providers)}
    </section>
    <div class="member-count">
      <div class="space-line"><p role="status">${many(group.total,'member')}</p>${clear(f)}</div>
      ${pager(group,f)}
    </div>
    ${group.items.length ? `<ul class="member-grid">${group.items.map(p=>memberCard(p,s.pending)).join('')}</ul>` :
    `<section class="space-panel lens blank-space">
      <h2>${filtered(f) ? 'No matching islands' : 'No listed islands yet'}</h2><p>${copy}</p>
      <div class="space-line"><a class="chip" href="#me">My space</a><a class="plain-button" href="#map">Explore original islands</a></div>
    </section>`}
    ${group.items.length>4 ? pager(group,f) : ''}
  </div>`
}
