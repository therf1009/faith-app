// Serves the map and the shared analysis. No packages, no keys, nothing stored.
import { readFile, readdir } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { analyze } from '../engine.mjs'
import { creators, directory } from './creators.mjs'
import { feed } from './feed.mjs'
import { papers, real, reports } from './real.mjs'

const ROOT = new URL('./public/', import.meta.url)
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.pdf': 'application/pdf' }
const KEYS = new Set(['id', 'consent', 'decisions', 'excludeGenerated'])

// Only files that exist at startup are served, so a crafted path reaches nothing else.
const files = new Map()
for (const entry of await readdir(ROOT, { recursive: true })) {
  const path = entry.replaceAll('\\', '/')
  if (TYPES[extname(path)]) files.set('/' + path, path)
}
files.set('/', 'index.html')

// A picture named after a creator in public/faces is shown as their photo.
const people = [...directory, ...real].map(p => {
  const photo = ['jpg', 'png', 'webp'].map(type => `/faces/${p.id}.${type}`).find(path => files.has(path))
  return photo ? { ...p, photo } : p
})

const HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'",
}

async function body(req) {
  let text = ''
  req.setEncoding('utf8')
  for await (const part of req) {
    text += part
    if (text.length > 4096) return null
  }
  return text
}

export const createApp = () => createServer(async (req, res) => {
  const json = (status, data) => {
    res.writeHead(status, { ...HEADERS, 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify(data))
  }
  const route = req.url.split('?')[0]
  if (req.method === 'GET' && route === '/api/cases') return json(200, people)
  if (req.method === 'GET' && route === '/api/feed') return json(200, feed)
  if (req.method === 'GET' && route.startsWith('/api/channel/')) {
    const id = route.slice('/api/channel/'.length)
    return Object.hasOwn(reports, id) ? json(200, reports[id]) : json(404, { error: 'Not found.' })
  }
  if (req.method === 'POST' && route === '/api/analyze') {
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') return json(415, { error: 'Use JSON for the review controls.' })
    try {
      const text = await body(req)
      if (text === null) return json(413, { error: 'Only case controls are accepted.' })
      const data = JSON.parse(text)
      if (!data || typeof data !== 'object' || Object.keys(data).some(k => !KEYS.has(k)))
        return json(400, { error: 'Only fictional cases and review decisions are supported.' })
      return json(200, analyze(data, creators))
    } catch (error) {
      return json(400, { error: error instanceof SyntaxError ? 'Invalid JSON.' : error.message })
    }
  }
  if (req.method !== 'GET' || !(files.has(route) || papers.has(route))) return json(404, { error: 'Not found.' })
  const source = papers.get(route) ?? new URL(files.get(route), ROOT)
  const type = TYPES[extname(source.pathname)]
  const data = await readFile(source).catch(() => null)
  if (!data) return json(500, { error: 'A required file is missing.' })
  res.writeHead(200, { ...HEADERS, 'Content-Type': type.startsWith('text') ? type + '; charset=utf-8' : type })
  res.end(data)
})

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 4318)
  // Only this computer can open the app, unless HOST=0.0.0.0 lets in the local network.
  const host = process.env.HOST || '127.0.0.1'
  createApp().listen(port, host, () => console.log(`FAITH Islands: http://${host}:${port}`))
}
