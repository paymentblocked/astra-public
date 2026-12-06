import { createBrowserClient } from '@supabase/ssr'

// Cookie options for persistent sessions (1 year)
// Users stay logged in unless they explicitly sign out
const COOKIE_OPTIONS = {
  maxAge: 60 * 60 * 24 * 365, // 1 year in seconds
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
}

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: COOKIE_OPTIONS,
    }
  )
}
