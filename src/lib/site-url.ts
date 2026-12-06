/**
 * Public URLs of this deployment, read from the environment.
 *
 * NEXT_PUBLIC_ variables are inlined at build time, so this module can be
 * imported from both server and client code.
 */

/**
 * Clean up an origin from the environment. Blank values fall back to the
 * default, a missing protocol becomes https:// (so "example.com" still yields
 * a valid URL) and any trailing slash is dropped.
 */
function normalizeOrigin(url: string | undefined, fallback: string): string {
  const trimmed = (url ?? '').trim().replace(/\/+$/, '')
  if (!trimmed || /^https?:$/i.test(trimmed)) return fallback
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

/** Origin used for site metadata, the sitemap and robots.txt. */
export const SITE_URL = normalizeOrigin(
  process.env.NEXT_PUBLIC_SITE_URL,
  'http://localhost:3000'
)

/** Origin that storefront links point at. Falls back to SITE_URL. */
export const APP_URL = normalizeOrigin(process.env.NEXT_PUBLIC_APP_URL, SITE_URL)

/** APP_URL without the protocol, for display (for example "localhost:3000"). */
export const APP_HOST = APP_URL.replace(/^https?:\/\//, '')
