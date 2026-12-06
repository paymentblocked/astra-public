import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { encryptToken } from '@/lib/integrations/token-crypto'
import { cookies } from 'next/headers'

const META_TOKEN_URL = 'https://graph.facebook.com/v18.0/oauth/access_token'
const META_GRAPH_URL = 'https://graph.facebook.com/v18.0'

/**
 * Instagram OAuth callback
 * GET /api/oauth/instagram/callback
 *
 * Handles OAuth callback from Meta, exchanges code for tokens,
 * fetches Instagram user info, and stores encrypted tokens.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const error = searchParams.get('error')
  const errorReason = searchParams.get('error_reason')

  const dashboardUrl = new URL('/dashboard/auto-replies', request.url)

  // Handle user denial or error
  if (error) {
    dashboardUrl.searchParams.set('error', errorReason || error)
    return NextResponse.redirect(dashboardUrl)
  }

  // Verify state parameter (CSRF protection)
  const cookieStore = await cookies()
  const storedState = cookieStore.get('oauth_state')?.value

  if (!state || !storedState || state !== storedState) {
    dashboardUrl.searchParams.set('error', 'invalid_state')
    return NextResponse.redirect(dashboardUrl)
  }

  // Clear state cookie
  cookieStore.delete('oauth_state')

  // Verify code is present
  if (!code) {
    dashboardUrl.searchParams.set('error', 'missing_code')
    return NextResponse.redirect(dashboardUrl)
  }

  // Verify user is authenticated
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Get environment variables
  const clientId = process.env.META_APP_ID
  const clientSecret = process.env.META_APP_SECRET
  const appUrl = process.env.NEXT_PUBLIC_APP_URL

  if (!clientId || !clientSecret || !appUrl) {
    dashboardUrl.searchParams.set('error', 'oauth_not_configured')
    return NextResponse.redirect(dashboardUrl)
  }

  try {
    // Exchange code for short-lived access token
    const tokenUrl = new URL(META_TOKEN_URL)
    tokenUrl.searchParams.set('client_id', clientId)
    tokenUrl.searchParams.set('client_secret', clientSecret)
    tokenUrl.searchParams.set('redirect_uri', `${appUrl}/api/oauth/instagram/callback`)
    tokenUrl.searchParams.set('code', code)

    const tokenResponse = await fetch(tokenUrl.toString())

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json()
      console.error('Meta token exchange error:', errorData)
      dashboardUrl.searchParams.set('error', 'token_exchange_failed')
      return NextResponse.redirect(dashboardUrl)
    }

    const tokenData = await tokenResponse.json()
    const shortLivedToken = tokenData.access_token

    // Exchange for long-lived token (60 days)
    const longLivedUrl = new URL(META_TOKEN_URL)
    longLivedUrl.searchParams.set('grant_type', 'fb_exchange_token')
    longLivedUrl.searchParams.set('client_id', clientId)
    longLivedUrl.searchParams.set('client_secret', clientSecret)
    longLivedUrl.searchParams.set('fb_exchange_token', shortLivedToken)

    const longLivedResponse = await fetch(longLivedUrl.toString())

    if (!longLivedResponse.ok) {
      const errorData = await longLivedResponse.json()
      console.error('Meta long-lived token exchange error:', errorData)
      dashboardUrl.searchParams.set('error', 'token_exchange_failed')
      return NextResponse.redirect(dashboardUrl)
    }

    const longLivedData = await longLivedResponse.json()
    const accessToken = longLivedData.access_token
    const expiresIn = longLivedData.expires_in || 5184000 // Default 60 days

    // Get Facebook Pages connected to this account
    const pagesResponse = await fetch(
      `${META_GRAPH_URL}/me/accounts?access_token=${accessToken}`
    )

    if (!pagesResponse.ok) {
      console.error('Failed to fetch Facebook pages')
      dashboardUrl.searchParams.set('error', 'pages_fetch_failed')
      return NextResponse.redirect(dashboardUrl)
    }

    const pagesData = await pagesResponse.json()
    const pages = pagesData.data || []

    if (pages.length === 0) {
      dashboardUrl.searchParams.set('error', 'no_facebook_page')
      return NextResponse.redirect(dashboardUrl)
    }

    // Get Instagram Business Account linked to the first page
    // Note: User should have their Instagram linked to a Facebook Page
    const page = pages[0]
    const pageAccessToken = page.access_token

    const instagramResponse = await fetch(
      `${META_GRAPH_URL}/${page.id}?fields=instagram_business_account&access_token=${pageAccessToken}`
    )

    if (!instagramResponse.ok) {
      console.error('Failed to fetch Instagram account')
      dashboardUrl.searchParams.set('error', 'instagram_fetch_failed')
      return NextResponse.redirect(dashboardUrl)
    }

    const instagramData = await instagramResponse.json()
    const instagramAccountId = instagramData.instagram_business_account?.id

    if (!instagramAccountId) {
      dashboardUrl.searchParams.set('error', 'no_instagram_linked')
      return NextResponse.redirect(dashboardUrl)
    }

    // Get Instagram username
    const instagramUserResponse = await fetch(
      `${META_GRAPH_URL}/${instagramAccountId}?fields=id,username,profile_picture_url&access_token=${pageAccessToken}`
    )

    let instagramUsername = null
    let instagramAvatar = null

    if (instagramUserResponse.ok) {
      const instagramUserData = await instagramUserResponse.json()
      instagramUsername = instagramUserData.username
      instagramAvatar = instagramUserData.profile_picture_url
    }

    // Calculate token expiry
    const tokenExpiresAt = new Date(Date.now() + expiresIn * 1000).toISOString()

    // Store encrypted tokens in database
    // Using page access token for Instagram messaging
    const { error: dbError } = await supabaseAdmin
      .from('integrations')
      .upsert(
        {
          user_id: user.id,
          provider: 'instagram',
          access_token_encrypted: encryptToken(pageAccessToken),
          refresh_token_encrypted: null, // Long-lived tokens don't have refresh tokens
          token_expires_at: tokenExpiresAt,
          scopes: ['instagram_basic', 'instagram_manage_messages', 'pages_manage_metadata'],
          provider_user_id: instagramAccountId,
          provider_username: instagramUsername,
          provider_avatar_url: instagramAvatar,
          status: 'active',
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: 'user_id,provider',
        }
      )

    if (dbError) {
      console.error('Database error storing integration:', dbError)
      dashboardUrl.searchParams.set('error', 'storage_failed')
      return NextResponse.redirect(dashboardUrl)
    }

    // Success - redirect with success message
    dashboardUrl.searchParams.set('success', 'instagram_connected')
    return NextResponse.redirect(dashboardUrl)
  } catch (err) {
    console.error('Instagram OAuth error:', err)
    dashboardUrl.searchParams.set('error', 'unknown_error')
    return NextResponse.redirect(dashboardUrl)
  }
}
