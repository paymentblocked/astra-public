import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { randomBytes } from 'crypto'
import { cookies } from 'next/headers'

const META_AUTH_URL = 'https://www.facebook.com/v18.0/dialog/oauth'

/**
 * Instagram OAuth initiation
 * GET /api/oauth/instagram
 *
 * Redirects user to Meta OAuth consent screen.
 * Uses Facebook OAuth for Instagram permissions.
 */
export async function GET(request: NextRequest) {
  // Verify user is authenticated
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('redirect', '/dashboard/auto-replies')
    return NextResponse.redirect(loginUrl)
  }

  // Validate environment variables
  const clientId = process.env.META_APP_ID
  const appUrl = process.env.NEXT_PUBLIC_APP_URL

  if (!clientId || !appUrl) {
    const errorUrl = new URL('/dashboard/auto-replies', request.url)
    errorUrl.searchParams.set('error', 'oauth_not_configured')
    return NextResponse.redirect(errorUrl)
  }

  // Generate state for CSRF protection
  const state = randomBytes(32).toString('hex')

  // Store state in cookie (secure, httpOnly, short-lived)
  const cookieStore = await cookies()
  cookieStore.set('oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 600, // 10 minutes
    path: '/',
  })

  // Build OAuth URL
  // Note: Instagram messaging permissions require Facebook OAuth flow
  const redirectUri = `${appUrl}/api/oauth/instagram/callback`
  const scopes = [
    'instagram_basic',
    'instagram_manage_messages',
    'pages_manage_metadata',
    'pages_read_engagement',
  ].join(',')

  const authUrl = new URL(META_AUTH_URL)
  authUrl.searchParams.set('client_id', clientId)
  authUrl.searchParams.set('redirect_uri', redirectUri)
  authUrl.searchParams.set('scope', scopes)
  authUrl.searchParams.set('response_type', 'code')
  authUrl.searchParams.set('state', state)

  return NextResponse.redirect(authUrl.toString())
}
