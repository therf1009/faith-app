// Temporary, offline test app. Keep all test accounts and sessions in its own directory.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createApp } from './server.mjs'

export function temporary(t) {
  const dir = mkdtempSync(join(tmpdir(), 'faith-phase2-'))
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))
  return dir
}

export const credentials = (name = 'sample') => ({ email: name + '@example.test', password: 'a fictional passphrase' })
export const setup = { action: 'setup', consent: true, name: 'Mira', craft: 'Printmaker', goal: 'Try a workshop' }
export const series = { action: 'add', platform: 'YouTube', handle: '@miraprints', format: 'Shorts', distribution: 'organic', genres: ['Printmaking', 'Design'] }

export async function local(t, options = {}) {
  const dataDir = options.dataDir ?? mkdtempSync(join(tmpdir(), 'faith-phase2-'))
  const server = createApp({ cost: { N: 1024 }, providers: [], ...options, dataDir })
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  const url = 'http://127.0.0.1:' + server.address().port
  const stop = async () => {
    if (!server.listening) return
    await new Promise(done => {
      server.close(done)
      server.closeAllConnections()
    })
  }
  t.after(stop)
  if (!options.dataDir) t.after(() => rmSync(dataDir, { recursive: true, force: true, maxRetries: 5 }))
  function visitor() {
    let cookie = ''
    async function send(path, data, headers = {}) {
      const options = data === undefined ? { headers: { cookie } } : {
        method: 'POST', headers: { cookie, origin: url, 'content-type': 'application/json', 'x-faith-request': '1', ...headers },
        body: JSON.stringify(data),
      }
      const res = await fetch(url + path, options)
      const set = res.headers.get('set-cookie')
      if (set) cookie = set.split(';')[0]
      return { status: res.status, data: await res.json() }
    }
    const home = (body, headers) => send('/api/workspace', body, headers)
    return { send, home, register: (name, role) => send('/api/auth/register', { ...credentials(name), role }) }
  }
  return { dataDir, visitor, stop, url }
}
