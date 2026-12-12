import assert from 'node:assert/strict'
import test from 'node:test'
import { local, setup } from './fixtures.mjs'
import { portrait } from './public/members.js'
import { shown, wearing, workspace } from './public/workspace.js'

const plain = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
async function creator(t) {
  const app = await local(t)
  const mira = app.visitor()
  await mira.register('mira')
  const { data: home } = await mira.home({ ...setup, revision: 0 })
  return { mira, home }
}

test('the saved look is on the page until somebody chooses to try another', async t => {
  const { home } = await creator(t)
  const page = workspace({ home, trying: null })
  assert.match(page, /data-do="space:looks"/)
  assert.doesNotMatch(page, /class="looks"/)
  assert.equal(shown({ home, trying: null }), home.island)
  assert.equal(shown({ home: { ...home, islandOptions: [], island: null }, trying: null }), null)
})

test('three looks can be tried on one turntable, and the current one is named', async t => {
  const { home } = await creator(t)
  for (const trying of [0, 1, 2]) {
    const s = { home, trying }
    const page = workspace(s, portrait(shown(s)))
    assert.equal(shown(s), home.islandOptions[trying])
    assert.equal(page.match(/<canvas/g).length, 1)
    assert.equal(page.match(/class="look theme-/g).length, 3)
    assert.match(page, new RegExp(`data-do="space:try:${trying}"[^>]*aria-pressed="true"`))
    assert.match(page, /space:try:0(?:(?!<\/button>)[\s\S])*Current<\/span>/)
    assert.equal(/data-do="space:wear"[^>]* disabled/.test(page), trying === 0)
    assert.match(page, /data-do="space:unlook"/)
    assert.match(plain(page), /Only you can see your island/)
    assert.doesNotMatch(plain(page), /\bAI\b|verified|generated|undefined/i)
  }
  assert.match(plain(workspace({ home: { ...home, listed: true }, trying: 1 })), /Members will see the look you save/)
})

test('saving sends the choice only, and changes nothing but the look', async t => {
  const { mira, home } = await creator(t)
  const body = wearing({ home, trying: 2 })
  assert.deepEqual(body, { action: 'design', revision: home.revision, choice: 2 })
  const { status, data } = await mira.home(body)
  assert.equal(status, 200)
  assert.deepEqual(data.island, home.islandOptions[2])
  const { revision, island, islandChoice, ...rest } = data
  const { revision: r, island: i, islandChoice: c, ...before } = home
  assert.deepEqual(rest, before)
  assert.match(workspace({ home: data, trying: 2 }), /data-do="space:wear"[^>]* disabled/)
})
