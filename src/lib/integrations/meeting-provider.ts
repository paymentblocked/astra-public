import { createZoomMeeting, updateZoomMeeting, deleteZoomMeeting } from './zoom'
import { createGoogleMeeting, updateGoogleMeeting, deleteGoogleMeeting } from './google-meet'
import type { MeetingProvider } from '@/types/integrations'

export interface MeetingDetails {
  provider: MeetingProvider
  meetingId: string
  joinUrl: string
  startUrl?: string
}

export interface CreateMeetingParams {
  title: string
  startTime: string // ISO 8601
  durationMinutes: number
}

/**
 * Create a meeting using the specified provider.
 */
export async function createMeeting(
  userId: string,
  provider: MeetingProvider,
  params: CreateMeetingParams
): Promise<MeetingDetails> {
  if (provider === 'zoom') {
    const result = await createZoomMeeting(userId, params)
    return {
      provider: 'zoom',
      meetingId: result.meetingId,
      joinUrl: result.joinUrl,
      startUrl: result.startUrl,
    }
  } else {
    const result = await createGoogleMeeting(userId, params)
    return {
      provider: 'google_meet',
      meetingId: result.meetingId,
      joinUrl: result.joinUrl,
    }
  }
}

/**
 * Update an existing meeting.
 */
export async function updateMeeting(
  userId: string,
  provider: MeetingProvider,
  meetingId: string,
  params: Partial<CreateMeetingParams>
): Promise<void> {
  if (provider === 'zoom') {
    await updateZoomMeeting(userId, meetingId, params)
  } else {
    await updateGoogleMeeting(userId, meetingId, params)
  }
}

/**
 * Delete a meeting.
 */
export async function deleteMeeting(
  userId: string,
  provider: MeetingProvider,
  meetingId: string
): Promise<void> {
  if (provider === 'zoom') {
    await deleteZoomMeeting(userId, meetingId)
  } else {
    await deleteGoogleMeeting(userId, meetingId)
  }
}
