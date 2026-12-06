import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { encryptToken } from '@/lib/integrations/token-crypto'
import { cookies } from 'next/headers'

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v2/userinfo'

/**
 * Google OAuth callback
 * GET /api/oauth/google/callback
 *
 * Handles OAuth callback from Google, exchanges code for tokens,
 * fetches user info, and stores encrypted tokens.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const error = searchParams.get('error')

  const settingsUrl = new URL('/dashboard/settings/integrations', request.url)

  // Handle user denial or error
  if (error) {
    settingsUrl.searchParams.set('error', error)
    return NextResponse.redirect(settingsUrl)
  }

  // Verify state parameter (CSRF protection)
  const cookieStore = await cookies()
  const storedState = cookieStore.get('google_oauth_state')?.value

  if (!state || !storedState || state !== storedState) {
    settingsUrl.searchParams.set('error', 'invalid_state')
    return NextResponse.redirect(settingsUrl)
  }

  // Clear state cookie
  cookieStore.delete('google_oauth_state')

  // Verify code is present
  if (!code) {
    settingsUrl.searchParams.set('error', 'missing_code')
    return NextResponse.redirect(settingsUrl)
  }

  // Verify user is authenticated
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Get environment variables
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  const appUrl = process.env.NEXT_PUBLIC_APP_URL

  if (!clientId || !clientSecret || !appUrl) {
    settingsUrl.searchParams.set('error', 'oauth_not_configured')
    return NextResponse.redirect(settingsUrl)
  }

  try {
    // Exchange code for tokens
    const tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        grant_type: 'authorization_code',
        redirect_uri: `${appUrl}/api/oauth/google/callback`,
      }),
    })

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json()
      console.error('Google token exchange error:', errorData)
      settingsUrl.searchParams.set('error', 'token_exchange_failed')
      return NextResponse.redirect(settingsUrl)
    }

    const tokenData = await tokenResponse.json()
    const accessToken = tokenData.access_token
    const refreshToken = tokenData.refresh_token
    const expiresIn = tokenData.expires_in || 3600 // Default 1 hour
    const scopes = tokenData.scope?.split(' ') || ['https://www.googleapis.com/auth/calendar']

    // Get Google user info
    const userResponse = await fetch(GOOGLE_USERINFO_URL, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    })

    let googleUserId = null
    let googleDisplayName = null
    let googleAvatar = null

    if (userResponse.ok) {
      const userData = await userResponse.json()
      googleUserId = userData.id
      googleDisplayName = userData.name || userData.email
      googleAvatar = userData.picture
    }

    // Calculate token expiry
    const tokenExpiresAt = new Date(Date.now() + expiresIn * 1000).toISOString()

    // Store encrypted tokens in database
    // Use google_meet as provider to match MeetingProvider type
    const { error: dbError } = await supabaseAdmin
      .from('integrations')
      .upsert(
        {
          user_id: user.id,
          provider: 'google_meet',
          access_token_encrypted: encryptToken(accessToken),
          refresh_token_encrypted: refreshToken ? encryptToken(refreshToken) : null,
          token_expires_at: tokenExpiresAt,
          scopes,
          provider_user_id: googleUserId,
          provider_username: googleDisplayName,
          provider_avatar_url: googleAvatar,
          status: 'active',
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: 'user_id,provider',
        }
      )

    if (dbError) {
      console.error('Database error storing Google integration:', dbError)
      settingsUrl.searchParams.set('error', 'storage_failed')
      return NextResponse.redirect(settingsUrl)
    }

    // Success - redirect with success message
    settingsUrl.searchParams.set('success', 'google_connected')
    return NextResponse.redirect(settingsUrl)
  } catch (err) {
    console.error('Google OAuth error:', err)
    settingsUrl.searchParams.set('error', 'unknown_error')
    return NextResponse.redirect(settingsUrl)
  }
}
