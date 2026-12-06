export type TrafficSource = 'direct' | 'instagram' | 'tiktok' | 'twitter' | 'google' | 'other'

const SOURCE_PATTERNS: Record<string, TrafficSource> = {
  'instagram.com': 'instagram',
  'l.instagram.com': 'instagram',
  'tiktok.com': 'tiktok',
  'twitter.com': 'twitter',
  'x.com': 'twitter',
  't.co': 'twitter',
  'google.com': 'google',
  'google.co': 'google', // covers google.co.uk, google.co.jp, etc.
}

/**
 * Parse HTTP referer header to determine traffic source category.
 * Returns 'direct' if no referer or invalid URL.
 */
export function parseTrafficSource(referer: string | null): TrafficSource {
  if (!referer) return 'direct'

  try {
    const url = new URL(referer)
    const hostname = url.hostname.toLowerCase()

    for (const [pattern, source] of Object.entries(SOURCE_PATTERNS)) {
      if (hostname.includes(pattern)) return source
    }

    return 'other'
  } catch {
    return 'direct'
  }
}
