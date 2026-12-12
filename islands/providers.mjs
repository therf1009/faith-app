// Presence is the only capability of these adapters. Never expose a value, a
// callback URI, a scope or a path to the browser. No OAuth or network client.
import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'

const groups = {
  YouTube: ['YOUTUBE_API_KEY', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REDIRECT_URI', 'GOOGLE_YOUTUBE_SCOPE', 'GOOGLE_YOUTUBE_ANALYTICS_SCOPE'],
  Instagram: ['META_APP_ID', 'INSTAGRAM_CLIENT_ID', 'INSTAGRAM_CLIENT_SECRET', 'INSTAGRAM_REDIRECT_URI'],
  Threads: ['THREADS_CLIENT_ID', 'THREADS_CLIENT_SECRET', 'THREADS_REDIRECT_URI', 'THREADS_SCOPES'],
  TikTok: ['TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET', 'TIKTOK_REDIRECT_URI', 'TIKTOK_SCOPES'],
}

export function providerStatus(env = process.env) {
  let external = {}
  if (env.FAITH_PROVIDER_FILE) {
    try {
      external = parseEnv(readFileSync(env.FAITH_PROVIDER_FILE, 'utf8'))
    } catch {
      console.warn('Provider settings unavailable. Running offline.')
    }
  }
  const supplied = key => {
    const value = (external[key] ?? env[key])?.trim()
    return Boolean(value && !/^(?:<|your[_ -]|replace|placeholder|example|change[-_ ]?me)/i.test(value))
  }
  return Object.entries(groups).map(([platform, keys]) => ({ platform, configured: keys.every(supplied), live: false }))
}
