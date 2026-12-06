import { supabaseAdmin } from '@/lib/supabase/admin'
import { decryptToken, encryptToken } from './token-crypto'

const GOOGLE_CALENDAR_API = 'https://www.googleapis.com/calendar/v3'
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'

/**
 * Get valid Google access token, refreshing if needed.
 * Refreshes proactively if token expires within 10 minutes.
 */
export async function getValidGoogleToken(userId: string): Promise<string> {
  // 1. Fetch integration from DB
  const { data: integration, error } = await supabaseAdmin
    .from('integrations')
    .select('*')
    .eq('user_id', userId)
    .eq('provider', 'google_meet')
    .single()

  if (error || !integration) {
    throw new Error('Google Meet integration not found')
  }

  if (integration.status !== 'active') {
    throw new Error('Google Meet integration is not active')
  }

  // 2. Check if token expires within 10 minutes
  const expiresAt = integration.token_expires_at
    ? new Date(integration.token_expires_at)
    : null
  const tenMinutesFromNow = new Date(Date.now() + 10 * 60 * 1000)

  // 3. If expiring soon, refresh token
  // Google refresh tokens don't expire unless revoked, but access tokens do
  if (expiresAt && expiresAt < tenMinutesFromNow) {
    if (!integration.refresh_token_encrypted) {
      throw new Error('No refresh token available for Google')
    }

    const refreshToken = decryptToken(integration.refresh_token_encrypted)

    const response = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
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

      throw new Error('Failed to refresh Google token')
    }

    const tokens = await response.json()

    // Google may not return a new refresh token on refresh
    const updateData: Record<string, unknown> = {
      access_token_encrypted: encryptToken(tokens.access_token),
      token_expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
      last_used_at: new Date().toISOString(),
    }

    // Only update refresh token if a new one was provided
    if (tokens.refresh_token) {
      updateData.refresh_token_encrypted = encryptToken(tokens.refresh_token)
    }

    await supabaseAdmin
      .from('integrations')
      .update(updateData)
      .eq('id', integration.id)

    return tokens.access_token
  }

  // 4. Return decrypted access_token
  return decryptToken(integration.access_token_encrypted)
}

/**
 * Create a Google Calendar event with Meet link.
 */
export async function createGoogleMeeting(
  userId: string,
  params: { title: string; startTime: string; durationMinutes: number }
): Promise<{ meetingId: string; joinUrl: string }> {
  const accessToken = await getValidGoogleToken(userId)

  const endTime = new Date(
    new Date(params.startTime).getTime() + params.durationMinutes * 60000
  ).toISOString()

  const response = await fetch(
    `${GOOGLE_CALENDAR_API}/calendars/primary/events?conferenceDataVersion=1`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        summary: params.title,
        start: { dateTime: params.startTime, timeZone: 'UTC' },
        end: { dateTime: endTime, timeZone: 'UTC' },
        conferenceData: {
          createRequest: {
            requestId: crypto.randomUUID(),
            conferenceSolutionKey: { type: 'hangoutsMeet' },
          },
        },
      }),
    }
  )

  if (!response.ok) {
    const error = await response.json()
    throw new Error(`Google Calendar API error: ${error.error?.message || 'Unknown error'}`)
  }

  const event = await response.json()
  return {
    meetingId: event.id,
    joinUrl: event.conferenceData?.entryPoints?.[0]?.uri || '',
  }
}

/**
 * Update an existing Google Calendar event.
 */
export async function updateGoogleMeeting(
  userId: string,
  meetingId: string,
  params: { title?: string; startTime?: string; durationMinutes?: number }
): Promise<void> {
  const accessToken = await getValidGoogleToken(userId)

  // First fetch the existing event to get current values
  const getResponse = await fetch(
    `${GOOGLE_CALENDAR_API}/calendars/primary/events/${meetingId}`,
    {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    }
  )

  if (!getResponse.ok) {
    const error = await getResponse.json()
    throw new Error(`Google Calendar API error: ${error.error?.message || 'Unknown error'}`)
  }

  const existingEvent = await getResponse.json()

  // Build updated event
  const updatedEvent: Record<string, unknown> = {
    summary: params.title || existingEvent.summary,
    start: existingEvent.start,
    end: existingEvent.end,
    conferenceData: existingEvent.conferenceData,
  }

  // Update start and end time if provided
  if (params.startTime) {
    const currentDuration = params.durationMinutes ||
      (new Date(existingEvent.end.dateTime).getTime() -
        new Date(existingEvent.start.dateTime).getTime()) / 60000

    updatedEvent.start = { dateTime: params.startTime, timeZone: 'UTC' }
    updatedEvent.end = {
      dateTime: new Date(
        new Date(params.startTime).getTime() + currentDuration * 60000
      ).toISOString(),
      timeZone: 'UTC',
    }
  } else if (params.durationMinutes) {
    // Only duration changed, keep start time
    updatedEvent.end = {
      dateTime: new Date(
        new Date(existingEvent.start.dateTime).getTime() + params.durationMinutes * 60000
      ).toISOString(),
      timeZone: 'UTC',
    }
  }

  const response = await fetch(
    `${GOOGLE_CALENDAR_API}/calendars/primary/events/${meetingId}?conferenceDataVersion=1`,
    {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updatedEvent),
    }
  )

  if (!response.ok) {
    const error = await response.json()
    throw new Error(`Google Calendar API error: ${error.error?.message || 'Unknown error'}`)
  }
}

/**
 * Delete a Google Calendar event.
 */
export async function deleteGoogleMeeting(
  userId: string,
  meetingId: string
): Promise<void> {
  const accessToken = await getValidGoogleToken(userId)

  const response = await fetch(
    `${GOOGLE_CALENDAR_API}/calendars/primary/events/${meetingId}`,
    {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    }
  )

  // 204 No Content is success, 404/410 means already deleted
  if (!response.ok && response.status !== 404 && response.status !== 410) {
    const error = await response.json()
    throw new Error(`Google Calendar API error: ${error.error?.message || 'Unknown error'}`)
  }
}
