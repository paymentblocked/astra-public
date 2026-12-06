import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { randomBytes } from 'crypto'
import { cookies } from 'next/headers'

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'

/**
 * Google OAuth initiation
 * GET /api/oauth/google
 *
 * Redirects user to Google OAuth consent screen.
 * Requests Calendar scope for Google Meet meeting creation.
 */
export async function GET(request: NextRequest) {
  // Verify user is authenticated
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('redirect', '/dashboard/settings/integrations')
    return NextResponse.redirect(loginUrl)
  }

  // Validate environment variables
  const clientId = process.env.GOOGLE_CLIENT_ID
  const appUrl = process.env.NEXT_PUBLIC_APP_URL

  if (!clientId || !appUrl) {
    const errorUrl = new URL('/dashboard/settings/integrations', request.url)
    errorUrl.searchParams.set('error', 'oauth_not_configured')
    return NextResponse.redirect(errorUrl)
  }

  // Generate state for CSRF protection
  const state = randomBytes(32).toString('hex')

  // Store state in cookie (secure, httpOnly, short-lived)
  const cookieStore = await cookies()
  cookieStore.set('google_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 600, // 10 minutes
    path: '/',
  })

  // Build OAuth URL
  // Calendar scope includes Meet meeting creation capability
  const redirectUri = `${appUrl}/api/oauth/google/callback`
  const scopes = 'https://www.googleapis.com/auth/calendar'

  const authUrl = new URL(GOOGLE_AUTH_URL)
  authUrl.searchParams.set('client_id', clientId)
  authUrl.searchParams.set('redirect_uri', redirectUri)
  authUrl.searchParams.set('response_type', 'code')
  authUrl.searchParams.set('scope', scopes)
  authUrl.searchParams.set('state', state)
  // Request offline access to get refresh token
  authUrl.searchParams.set('access_type', 'offline')
  // Force consent to always get refresh token
  authUrl.searchParams.set('prompt', 'consent')

  return NextResponse.redirect(authUrl.toString())
}
