import assert from 'node:assert/strict'
import test from 'node:test'
import { accents, identity, landforms, motifs, palette } from './design.mjs'
import { inks, sceneOf, scenes, sculpt } from './public/member-sculpt.js'
import { model, render } from './public/member-print.js'
import { browse, defaults, isMemberId, portrait, query } from './public/members.js'

const design = i => ({
  seed: 890+i, motif: motifs[i%6], palette: palette[i%6], landform: landforms[i%3],
  accents: [accents[i%8],accents[(i+2)%8]], version: 1, method: 'local',
})

test('all closed art choices produce finite, bounded scenes with clear margins on the turntable', () => {
  assert.deepEqual(Object.keys(inks),palette)
  const used = new Set()
  for (let i=0;i<12;i++) {
    const spec = design(i)
    spec.accents.forEach(key => used.add(key))
    const scene = model(spec)
    assert.ok(scene.mesh.length>100 && scene.mesh.length<12000)
    assert.ok(scene.mesh.every(face => face.length===4 && face.flat().every(Number.isFinite)))
    for (const [angle, full] of [[.255,false],[1.77,true],[4.12,true]]) {
      const bytes = render(scene,128,angle,full)
      assert.equal(bytes.length,128*96*4)
      let painted = 0
      for (let k=0;k<128*96;k++) if(bytes[k*4+3]) {
        painted++
        assert.ok(k%128>0 && k%128<127 && k>=128 && k<128*95)
      }
      assert.ok(painted>2300 && painted<11500)
    }
  }
  assert.equal(used.size,accents.length)
})

test('one design has a repeatable print, a real reverse side and a bounded pixel budget', () => {
  const island = identity({member_id:'a',craft:'illustration',name:'Artist'},[]).island
  const scene = model(island)
  const front = render(scene,192,.255,true)
  const back = render(scene,192,.255+Math.PI,true)
  assert.deepEqual(render(model(island),192,.255,true),front)
  assert.ok(front.some((value,i)=>value!==back[i]))
  assert.throws(()=>render(scene,8192))
  assert.throws(()=>render(scene,200,Infinity))
  assert.match(portrait(island), /arrow keys or drag/)
  assert.match(portrait(island), /aria-label="Turn left"/)
})

test('member UI encodes discovery fields, preserves topics, separates private data and handles empty pages', () => {
  const id = '11111111-2222-3333-4444-555555555555'
  assert.ok(isMemberId(id))
  assert.ok(!isMemberId('a" onfocus="x'))
  const f = { ...defaults(), q: 'a & <b>',genre:'Ink + print',following:true,page:2 }
  assert.deepEqual(Object.fromEntries(new URLSearchParams(query(f))),{
    q:f.q,genre:f.genre,following:'1',platform:'',page:'2',limit:'12',
  })
  assert.equal(query(f,id),'?id='+id)
  const person = { id, name:'<img>', craft:'<b>', platform:'Test', genres:['<input>'], platforms:['<audio>'],
    career:'<em>', island:design(3), mine:false, following:true, handle:'@private',score:313123 }
  const group = { page:2, limit:12, total:13, items:[person] }
  const state = { group, memberFilters:f, home:{providers:[]}, pending:false }
  const html = browse(state)
  assert.match(html,/&lt;img&gt;/)
  assert.match(html,/Unfollow &lt;img&gt;/)
  assert.match(html,/data-do="memberPage:1"/)
  assert.doesNotMatch(html,/<img>|<audio>|@private|313123/)
  const detail = browse({ ...state, memberId:id })
  assert.equal(detail.match(/href="#members"/g).length, 1)
  assert.match(detail,/Back to results/)
  const mine = browse({ ...state, memberId:id, memberFilters:defaults(), group:{ ...group, items:[{...person, mine:true}] } })
  assert.equal(mine.match(/href="#members"/g).length, 1)
  assert.match(mine,/All members/)
  assert.match(mine,/My space/)
  assert.match(detail,/&lt;input&gt;/)
  assert.doesNotMatch(detail,/<em>|@private|313123/)
  const empty = { ...state, group:{ ...group, items:[], page:1,total:0 } }
  assert.match(browse(empty),/No matching islands/)
  assert.match(browse({ ...empty, memberFilters:defaults() }),/No listed islands yet/)
  assert.match(browse({ ...empty, memberId:id }),/Island unavailable/)
})

const seedFor = (motif, scene, skip = 0) => {
  for (let seed = 1; ; seed++) if (sceneOf({ seed, motif })[0] === scene && !skip--) return seed
}

/** Which of the pixels belong to the island. */
const outline = spec => {
  const bytes = render(model(spec), 128)
  return Array.from({ length: 128*96 }, (_, k) => bytes[k*4+3] > 0)
}

test('every subject has three scenes, and members spread evenly over them', () => {
  assert.deepEqual(Object.keys(scenes).sort(), [...motifs].sort())
  for (const motif of motifs) {
    const found = {}
    for (let i = 0; i < 600; i++) {
      const [name] = sceneOf({ motif, seed: Math.imul(i+1, 0x9e3779b1) >>> 0 })
      found[name] = (found[name] ?? 0) + 1
    }
    assert.equal(Object.keys(found).length, 3, motif)
    assert.ok(Math.min(...Object.values(found)) > 150, motif)
  }
})

test('two seeds with the same palette, shape and accents differ in outline and in words', () => {
  for (const motif of motifs) {
    const base = { motif, palette: 'lagoon', landform: 'terrace', accents: ['leaves', 'tiles'] }
    const drawn = scenes[motif].map(([name, words]) => {
      const spec = { ...base, seed: seedFor(motif, name) }
      assert.ok(portrait(spec).includes(words))
      return outline(spec)
    })
    for (const [a, b] of [[0,1],[0,2],[1,2]]) {
      const changed = drawn[a].filter((on, k) => on !== drawn[b][k]).length
      assert.ok(changed > 250, `${motif} ${a} and ${b}: ${changed}`)
    }
  }
  assert.match(portrait({ seed: 1, motif: 'trail', palette: 'iris', landform: 'cove', accents: ['flags', 'stars'] }), /An iris cove/)
})

test('every scene repeats exactly and stays inside its picture at any turn', () => {
  for (const motif of motifs) for (const [name] of scenes[motif]) for (const skip of [0, 1, 2, 3]) {
    const spec = { motif, seed: seedFor(motif, name, skip), palette: palette[skip], landform: landforms[skip%3], accents: ['flags', 'notes'] }
    const scene = model(spec)
    assert.deepEqual(sculpt(spec), scene.mesh)
    assert.ok(scene.mesh.length < 12000, name)
    assert.ok(scene.mesh.every(face => face.flat().every(Number.isFinite)), name)
    for (const [angle, full] of [[.255, false], [0, true], [1.2, true], [2.4, true], [3.6, true], [4.8, true]]) {
      const bytes = render(scene, 128, angle, full)
      for (let k = 0; k < 128*96; k++) if (bytes[k*4+3]) {
        assert.ok(k%128 > 0 && k%128 < 127 && k >= 128 && k < 128*95, `${name} at ${angle}`)
      }
    }
  }
})
