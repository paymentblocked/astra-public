/**
 * Usernames that cannot be registered because a static route already uses
 * the same first path segment. A store at /<username> with one of these names
 * would never be reachable.
 *
 * Add a name here whenever a new top-level route is added under src/app.
 */
const RESERVED_USERNAMES = new Set([
  '_next',
  'api',
  'auth',
  'dashboard',
  'forgot-password',
  'login',
  'onboarding',
  'pricing',
  'privacy',
  'purchase',
  'reset-password',
  'signup',
  'terms',
])

export const RESERVED_USERNAME_MESSAGE = 'This username is not available'

export function isReservedUsername(username: string): boolean {
  return RESERVED_USERNAMES.has(username.trim().toLowerCase())
}
