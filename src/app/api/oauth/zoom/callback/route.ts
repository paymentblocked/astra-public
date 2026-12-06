import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { encryptToken } from '@/lib/integrations/token-crypto'
import { cookies } from 'next/headers'

const ZOOM_TOKEN_URL = 'https://zoom.us/oauth/token'
const ZOOM_API_BASE = 'https://api.zoom.us/v2'

/**
 * Zoom OAuth callback
 * GET /api/oauth/zoom/callback
 *
 * Handles OAuth callback from Zoom, exchanges code for tokens,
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
  const storedState = cookieStore.get('zoom_oauth_state')?.value

  if (!state || !storedState || state !== storedState) {
    settingsUrl.searchParams.set('error', 'invalid_state')
    return NextResponse.redirect(settingsUrl)
  }

  // Clear state cookie
  cookieStore.delete('zoom_oauth_state')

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
  const clientId = process.env.ZOOM_CLIENT_ID
  const clientSecret = process.env.ZOOM_CLIENT_SECRET
  const appUrl = process.env.NEXT_PUBLIC_APP_URL

  if (!clientId || !clientSecret || !appUrl) {
    settingsUrl.searchParams.set('error', 'oauth_not_configured')
    return NextResponse.redirect(settingsUrl)
  }

  try {
    // Exchange code for tokens using Basic auth
    const authHeader = Buffer.from(`${clientId}:${clientSecret}`).toString('base64')

    const tokenResponse = await fetch(ZOOM_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${authHeader}`,
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: `${appUrl}/api/oauth/zoom/callback`,
      }),
    })

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json()
      console.error('Zoom token exchange error:', errorData)
      settingsUrl.searchParams.set('error', 'token_exchange_failed')
      return NextResponse.redirect(settingsUrl)
    }

    const tokenData = await tokenResponse.json()
    const accessToken = tokenData.access_token
    const refreshToken = tokenData.refresh_token
    const expiresIn = tokenData.expires_in || 3600 // Default 1 hour
    const scopes = tokenData.scope?.split(' ') || ['meeting:write', 'user:read']

    // Get Zoom user info
    const userResponse = await fetch(`${ZOOM_API_BASE}/users/me`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    })

    let zoomUserId = null
    let zoomDisplayName = null
    let zoomAvatar = null

    if (userResponse.ok) {
      const userData = await userResponse.json()
      zoomUserId = userData.id
      zoomDisplayName = userData.display_name || userData.first_name
      zoomAvatar = userData.pic_url
    }

    // Calculate token expiry
    const tokenExpiresAt = new Date(Date.now() + expiresIn * 1000).toISOString()

    // Store encrypted tokens in database
    const { error: dbError } = await supabaseAdmin
      .from('integrations')
      .upsert(
        {
          user_id: user.id,
          provider: 'zoom',
          access_token_encrypted: encryptToken(accessToken),
          refresh_token_encrypted: refreshToken ? encryptToken(refreshToken) : null,
          token_expires_at: tokenExpiresAt,
          scopes,
          provider_user_id: zoomUserId,
          provider_username: zoomDisplayName,
          provider_avatar_url: zoomAvatar,
          status: 'active',
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: 'user_id,provider',
        }
      )

    if (dbError) {
      console.error('Database error storing Zoom integration:', dbError)
      settingsUrl.searchParams.set('error', 'storage_failed')
      return NextResponse.redirect(settingsUrl)
    }

    // Success - redirect with success message
    settingsUrl.searchParams.set('success', 'zoom_connected')
    return NextResponse.redirect(settingsUrl)
  } catch (err) {
    console.error('Zoom OAuth error:', err)
    settingsUrl.searchParams.set('error', 'unknown_error')
    return NextResponse.redirect(settingsUrl)
  }
}
