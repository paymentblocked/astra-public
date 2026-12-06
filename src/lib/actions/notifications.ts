'use server'

import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'
import {
  NotificationPreferences,
  DEFAULT_NOTIFICATION_PREFERENCES,
  pickNotificationPreferences,
} from '@/types/notifications'

export type NotificationResult = { success?: boolean; error?: string }

/**
 * Read the signed-in user's notification preferences.
 * Missing keys take their default; keys this version does not know are ignored.
 */
export async function getNotificationPreferences(): Promise<{
  preferences?: NotificationPreferences
  error?: string
}> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  const { data, error } = await supabase
    .from('users')
    .select('notification_preferences')
    .eq('id', user.id)
    .single()

  if (error) return { error: error.message }

  // Defaults first, then whatever known keys are stored
  const mergedPrefs: NotificationPreferences = {
    ...DEFAULT_NOTIFICATION_PREFERENCES,
    ...pickNotificationPreferences(data?.notification_preferences),
  }

  return { preferences: mergedPrefs }
}

/**
 * Save changes to notification preferences.
 * Only known keys are written, so keys left over from earlier versions are
 * dropped from the stored JSON on the next save.
 */
export async function updateNotificationPreferences(
  updates: Partial<NotificationPreferences>
): Promise<NotificationResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  // Get current preferences first
  const { data: current } = await supabase
    .from('users')
    .select('notification_preferences')
    .eq('id', user.id)
    .single()

  // Stored known keys first, then the submitted known keys
  const newPrefs: Partial<NotificationPreferences> = {
    ...pickNotificationPreferences(current?.notification_preferences),
    ...pickNotificationPreferences(updates),
  }

  // Use admin client for reliable write
  const { error } = await supabaseAdmin
    .from('users')
    .update({ notification_preferences: newPrefs })
    .eq('id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/dashboard/settings/notifications')

  return { success: true }
}
