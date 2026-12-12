import { createHash } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'

const compress = promisify(gzip)
function acceptsGzip(header = '') {
  let wildcard = false
  for (const token of header.toLowerCase().split(',')) {
    const [encoding, options] = token.trim().split(/\s*;\s*/)
    const approved = !options || Number(options.replace(/^q\s*=\s*/, '')) > 0
    if (encoding === 'gzip') return approved
    if (encoding === '*') wildcard = approved
  }
  return wildcard
}

// Only the startup allowlist calls this function. One cache per server.
// A file edit replaces both versions. Identity and gzip share a weak validator.
export function staticAssets(root) {
  const cache = new Map()
  async function load(url) {
    const body = await readFile(url)
    const tag = createHash('sha256').update(body).digest('base64url')
    return { body, etag: 'W/"' + tag + '"' }
  }
  return async function serve(req, res, path, type, headers) {
    const url = new URL(path, root)
    const text = type.startsWith('text')
    const content = { ...headers, 'Content-Type': text ? type + '; charset=utf-8' : type }
    const head = req.method === 'HEAD'
    if (path.startsWith('faces/')) {
      const body = await readFile(url)
      res.writeHead(200, { ...content, 'Content-Length': body.length })
      return res.end(head ? undefined : body)
    }
    const { mtimeMs, size } = await stat(url)
    let file = cache.get(path)
    if (!file || file.mtimeMs !== mtimeMs || file.size !== size) {
      file = { mtimeMs, size, data: load(url) }
      cache.set(path, file)
    }
    const asset = await file.data
    content['Cache-Control'] = 'public, max-age=0, must-revalidate'
    content.ETag = asset.etag
    if (text) content.Vary = 'Accept-Encoding'
    const tags = req.headers['if-none-match']?.split(',').map(s => s.trim().replace(/^W\//, '')) ?? []
    if (tags.includes('*') || tags.includes(asset.etag.slice(2))) {
      res.writeHead(304, content)
      return res.end()
    }
    let bytes = asset.body
    if (text && size > 512 && acceptsGzip(req.headers['accept-encoding'])) {
      asset.gz ??= compress(bytes)
      bytes = await asset.gz
      content['Content-Encoding'] = 'gzip'
    }
    res.writeHead(200, { ...content, 'Content-Length': bytes.length })
    res.end(head ? undefined : bytes)
  }
}
