import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { randomBytes } from 'crypto'
import { cookies } from 'next/headers'

const ZOOM_AUTH_URL = 'https://zoom.us/oauth/authorize'

/**
 * Zoom OAuth initiation
 * GET /api/oauth/zoom
 *
 * Redirects user to Zoom OAuth consent screen.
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
  const clientId = process.env.ZOOM_CLIENT_ID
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
  cookieStore.set('zoom_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 600, // 10 minutes
    path: '/',
  })

  // Build OAuth URL
  const redirectUri = `${appUrl}/api/oauth/zoom/callback`
  const scopes = 'meeting:write user:read'

  const authUrl = new URL(ZOOM_AUTH_URL)
  authUrl.searchParams.set('client_id', clientId)
  authUrl.searchParams.set('redirect_uri', redirectUri)
  authUrl.searchParams.set('response_type', 'code')
  authUrl.searchParams.set('scope', scopes)
  authUrl.searchParams.set('state', state)

  return NextResponse.redirect(authUrl.toString())
}
