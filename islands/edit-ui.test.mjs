import test from 'node:test'
import assert from 'node:assert/strict'
import { dialogue, editHandle, submission } from './public/workspace.js'

const account = { id: 'one', platform: 'YouTube', handle: '@mira', format: 'Shorts', distribution: 'organic', genres: ['Design', 'Prints'] }
const home = { revision: 6, listed: false }

async function edit(fields) {
  const before = globalThis.FormData
  globalThis.FormData = class { constructor() { return new Map(Object.entries(fields)) } }
  try {
    return await submission({ dataset: { space: 'edit' } }, home, account)
  } finally { globalThis.FormData = before }
}

test('the editor keeps the series visible and escapes prefilled labels and the membership notice', () => {
  const html = dialogue(home, account, 'edit')
  assert.match(html, /YouTube · Shorts · organic/)
  assert.match(html, /value="@mira"/)
  assert.match(html, /value="Design, Prints"/)
  assert.match(html, /name="sameAccount" required disabled/)
  assert.match(html, /Your profile is private/)
  assert.doesNotMatch(html, /name="(?:platform|format|distribution)"/)
  const listed = dialogue({ ...home, listed:true }, { ...account, genres:['<input>', 'A "quote"'] }, 'edit')
  assert.match(listed, /Members will see your updated genres\. Your handle stays private/)
  assert.match(listed, /&lt;input&gt;, A &quot;quote&quot;/)
})

test('handle changes require a fresh confirmation while case, full width and one leading @ do not', () => {
  const label = { hidden: true }
  const consent = { checked:false, disabled:true, closest: () => label }
  const input = { defaultValue: '@mira', form:{ elements:{ namedItem: () => consent } } }
  for (const [value,needed] of [['  MiRa ',false],['＠ＭＩＲＡ',false],['@editor',true],['@editor2',true],['@mira',false],['',false]]) {
    consent.checked = true
    editHandle({...input, value})
    assert.equal(consent.checked,false)
    assert.equal(label.hidden,!needed)
    assert.equal(consent.disabled,!needed)
  }
})

test('an edit sends only the active series, revision and authorized changes', async () => {
  const extra = { platform:'Blog', format:'Text', result:'forged', revision:42, id:'other' }
  const fields = { handle:'  Mira  ', genres:'Paper, , Woodcuts,', ...extra }
  const body = { action:'edit', id:'one', revision:6, handle:'Mira', genres:['Paper','Woodcuts'] }
  assert.deepEqual(await edit(fields),body)
  assert.deepEqual(await edit({ ...fields, sameAccount:'on' }),body)
  const renamed = { ...fields, handle:'@mirapress' }
  await assert.rejects(edit(renamed), /Confirm this is the same account/)
  assert.deepEqual(await edit({ ...renamed, sameAccount:'on' }),{ ...body, handle:renamed.handle, sameAccount:true })
})
