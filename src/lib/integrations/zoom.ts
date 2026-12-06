import { supabaseAdmin } from '@/lib/supabase/admin'
import { decryptToken, encryptToken } from './token-crypto'

const ZOOM_API_BASE = 'https://api.zoom.us/v2'
const ZOOM_TOKEN_URL = 'https://zoom.us/oauth/token'

/**
 * Get valid Zoom access token, refreshing if needed.
 * Refreshes proactively if token expires within 10 minutes.
 */
export async function getValidZoomToken(userId: string): Promise<string> {
  // 1. Fetch integration from DB
  const { data: integration, error } = await supabaseAdmin
    .from('integrations')
    .select('*')
    .eq('user_id', userId)
    .eq('provider', 'zoom')
    .single()

  if (error || !integration) {
    throw new Error('Zoom integration not found')
  }

  if (integration.status !== 'active') {
    throw new Error('Zoom integration is not active')
  }

  // 2. Check if token expires within 10 minutes
  const expiresAt = integration.token_expires_at
    ? new Date(integration.token_expires_at)
    : null
  const tenMinutesFromNow = new Date(Date.now() + 10 * 60 * 1000)

  // 3. If expiring soon, refresh token
  if (expiresAt && expiresAt < tenMinutesFromNow) {
    if (!integration.refresh_token_encrypted) {
      throw new Error('No refresh token available for Zoom')
    }

    const refreshToken = decryptToken(integration.refresh_token_encrypted)

    const response = await fetch(ZOOM_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(
          `${process.env.ZOOM_CLIENT_ID}:${process.env.ZOOM_CLIENT_SECRET}`
        ).toString('base64')}`,
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }),
    })

    if (!response.ok) {
      // Mark integration as expired if refresh fails
      await supabaseAdmin
        .from('integrations')
        .update({ status: 'expired' })
        .eq('id', integration.id)

      throw new Error('Failed to refresh Zoom token')
    }

    const tokens = await response.json()

    // Update encrypted tokens in DB
    await supabaseAdmin
      .from('integrations')
      .update({
        access_token_encrypted: encryptToken(tokens.access_token),
        refresh_token_encrypted: encryptToken(tokens.refresh_token),
        token_expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
        last_used_at: new Date().toISOString(),
      })
      .eq('id', integration.id)

    return tokens.access_token
  }

  // 4. Return decrypted access_token
  return decryptToken(integration.access_token_encrypted)
}

/**
 * Create a Zoom meeting.
 */
export async function createZoomMeeting(
  userId: string,
  params: { title: string; startTime: string; durationMinutes: number }
): Promise<{ meetingId: string; joinUrl: string; startUrl: string }> {
  const accessToken = await getValidZoomToken(userId)

  const response = await fetch(`${ZOOM_API_BASE}/users/me/meetings`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      topic: params.title,
      type: 2, // Scheduled meeting
      start_time: params.startTime,
      duration: params.durationMinutes,
      timezone: 'UTC',
      settings: {
        host_video: true,
        participant_video: true,
        join_before_host: false,
        mute_upon_entry: true,
        waiting_room: true,
      },
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(`Zoom API error: ${error.message || 'Unknown error'}`)
  }

  const meeting = await response.json()
  return {
    meetingId: String(meeting.id),
    joinUrl: meeting.join_url,
    startUrl: meeting.start_url,
  }
}

/**
 * Update an existing Zoom meeting.
 */
export async function updateZoomMeeting(
  userId: string,
  meetingId: string,
  params: { title?: string; startTime?: string; durationMinutes?: number }
): Promise<void> {
  const accessToken = await getValidZoomToken(userId)

  const body: Record<string, unknown> = {}
  if (params.title) body.topic = params.title
  if (params.startTime) body.start_time = params.startTime
  if (params.durationMinutes) body.duration = params.durationMinutes

  const response = await fetch(`${ZOOM_API_BASE}/meetings/${meetingId}`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(`Zoom API error: ${error.message || 'Unknown error'}`)
  }
}

/**
 * Delete a Zoom meeting.
 */
export async function deleteZoomMeeting(
  userId: string,
  meetingId: string
): Promise<void> {
  const accessToken = await getValidZoomToken(userId)

  const response = await fetch(`${ZOOM_API_BASE}/meetings/${meetingId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  })

  // 204 No Content is success, 404 means already deleted
  if (!response.ok && response.status !== 404) {
    const error = await response.json()
    throw new Error(`Zoom API error: ${error.message || 'Unknown error'}`)
  }
}
