'use server'

import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'

export type SecurityResult = { success?: boolean; error?: string }

/**
 * User session data from login_sessions table
 */
export interface UserSession {
  id: string
  session_id: string
  ip_address: string | null
  user_agent: string | null
  city: string | null
  state: string | null
  country: string | null
  created_at: string
  last_active_at: string
  is_current: boolean
}

/**
 * Get user's active sessions from login_sessions table
 */
export async function getUserSessions(): Promise<{
  sessions?: UserSession[]
  error?: string
}> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  // Get current request headers to identify which session belongs to this device
  const headersList = await headers()
  const currentIp =
    headersList.get('x-forwarded-for')?.split(',')[0].trim() ||
    headersList.get('x-real-ip') ||
    null
  const currentUserAgent = headersList.get('user-agent') || null

  // Query login_sessions table (ordered by most recent first)
  const { data: sessions, error } = await supabaseAdmin
    .from('login_sessions')
    .select('id, session_id, ip_address, user_agent, city, state, country, created_at, last_active_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[getUserSessions] Error fetching sessions:', error)
    return { error: error.message }
  }

  // Find the most recent session matching the current device's IP + user agent.
  // Sessions are already sorted by created_at DESC so the first match is the most recent.
  let currentSessionId: string | null = null
  if (currentIp && currentUserAgent) {
    const match = (sessions || []).find(
      (s: { ip_address: string | null; user_agent: string | null }) =>
        s.ip_address === currentIp && s.user_agent === currentUserAgent
    )
    if (match) currentSessionId = (match as { id: string }).id
  }

  const userSessions: UserSession[] = (sessions || []).map(
    (s: {
      id: string
      session_id: string
      ip_address: string | null
      user_agent: string | null
      city: string | null
      state: string | null
      country: string | null
      created_at: string
      last_active_at: string
    }) => ({
      id: s.id,
      session_id: s.session_id,
      ip_address: s.ip_address,
      user_agent: s.user_agent,
      city: s.city,
      state: s.state,
      country: s.country,
      created_at: s.created_at,
      last_active_at: s.last_active_at,
      is_current: s.id === currentSessionId,
    })
  )

  return { sessions: userSessions }
}

/**
 * Revoke a specific session (sign out from that device)
 * Cannot revoke current session - use normal sign out for that
 */
export async function revokeSession(sessionId: string): Promise<SecurityResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  // Prevent revoking current session
  if (sessionId === 'current') {
    return { error: 'Cannot revoke current session. Use Sign Out instead.' }
  }

  // Use admin client to revoke the session
  // Note: Supabase doesn't have a direct "revoke session by ID" API
  // The recommended approach is to use signOut with scope: 'global' for all sessions
  // or manage sessions in a custom table. For now, we'll use global sign out
  // if the user wants to revoke other sessions.

  // Sign out the user from all sessions except current would require
  // custom session tracking. For MVP, we'll indicate this limitation.
  return { error: 'Signing out a single device is not supported. Use "Sign out everywhere" instead.' }
}

/**
 * Sign out from all devices (global sign out)
 * Clears all saved sessions from login_sessions table
 */
export async function signOutAllDevices(): Promise<SecurityResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  // Delete all login_sessions for this user (must do before sign out)
  const { error: deleteError } = await supabaseAdmin
    .from('login_sessions')
    .delete()
    .eq('user_id', user.id)

  if (deleteError) {
    console.error('[signOutAllDevices] Failed to delete sessions:', deleteError)
    // Continue with sign out even if delete fails
  }

  // Sign out from Supabase auth (invalidates all refresh tokens)
  const { error } = await supabase.auth.signOut({ scope: 'global' })

  if (error) return { error: error.message }

  return { success: true }
}

/**
 * Mark the account as deleted.
 * Sets users.deleted_at and signs the user out of every session.
 * Nothing else happens: no data is erased and the Stripe subscription is not cancelled.
 */
export async function requestAccountDeletion(): Promise<SecurityResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  // Set deleted_at timestamp using admin client
  const { error: updateError } = await supabaseAdmin
    .from('users')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', user.id)

  if (updateError) return { error: updateError.message }

  // Sign out user globally
  const { error: signOutError } = await supabase.auth.signOut({ scope: 'global' })

  if (signOutError) {
    // deleted_at is already set, so report success anyway
    console.error('Failed to sign out after marking account deleted:', signOutError)
  }

  return { success: true }
}
