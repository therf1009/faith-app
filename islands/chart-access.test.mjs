import assert from 'node:assert/strict'
import test from 'node:test'
import { real, reports } from './real.mjs'
import * as channel from './public/channel.js'

const report = reports.notocto
const pages = channel.STEPS.map(({ id }) => [id, channel[id]({ result: report, photos: {} }, real[0])])
const decode = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const flat = html => decode(html.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ')
const tips = html => [...html.matchAll(/data-tip="([^"]*)"/g)].map(m => decode(m[1]))
const numbers = s => s.match(/\d[\d.,]*\d|\d/g) ?? []
const rows = html => [...html.matchAll(/<tr><th scope="row">([\s\S]*?)<\/tr>/g)].map(m => flat(m[1]).trim())
const table = (html, name) => {
  const at = html.indexOf(`aria-label="${name}"`)
  assert.ok(at > 0, name)
  return rows(html.slice(at, html.indexOf('</table>', at)))
}

test('every number in a chart tip can also be read on the page, in the same section', () => {
  for (const [id, html] of pages) {
    for (const section of html.split(/<section/).slice(1)) {
      const words = flat(section)
      const said = new Set(numbers(words))
      // Squares without an upload say "nothing", and a sentence under the calendar says the same.
      for (const tip of tips(section).filter(t => !t.endsWith(': nothing'))) {
        for (const n of numbers(tip)) assert.ok(said.has(n), `${id}: ${n} in "${tip}"`)
      }
    }
  }
})

test('the tables carry the values of the report, one row for each mark', () => {
  const [first, shorts, comments, change] = pages.map(p => p[1])
  const list = report.uploads.filter(u => u.format === 'short')
  const uploads = table(first, 'Uploads by day').map(r => Number(r.split(' ').at(-1)))
  assert.equal(uploads.length, new Set(report.uploads.map(u => u.at.slice(0, 10))).size)
  assert.equal(uploads.reduce((a, b) => a + b), report.uploads.length)
  const facts = u => ` ${u.views.toLocaleString('en-GB')} ${u.accounts}`
  for (const [html, name] of [[shorts, 'Every Short, oldest first'], [comments, 'Every Short, most accounts first']]) {
    const shown = table(html, name)
    assert.equal(shown.length, list.length)
    assert.deepEqual(shown.map(r => r.match(/ [\d,]+ \d+$/)[0]).sort(), list.map(facts).sort())
  }
  const both = [...change.matchAll(/aria-label="(Shorts from [^"]+)"/g)].flatMap(m => table(change, m[1]))
  assert.equal(both.length, report.compare.prior.uploads + report.compare.current.uploads)
})

test('a chart adds two stops for the Tab key, and its table has a name', () => {
  for (const [id, html] of pages) {
    assert.doesNotMatch(html, /data-tip="[^"]*"[^>]*tabindex|tabindex="0"[^>]*data-tip/, id)
    for (const [, details] of html.matchAll(/<details class="data">([\s\S]*?)<\/details>/g)) {
      const name = details.match(/<summary>Show the numbers<span class="sr">: ([^<]+)<\/span>/)[1]
      assert.ok(details.includes(`role="region" aria-label="${name}"`))
      assert.equal(details.match(/tabindex="0"/g).length, 1)
      assert.doesNotMatch(details, /<a |<button/)
    }
    assert.doesNotMatch(html, /undefined|NaN/)
  }
})
