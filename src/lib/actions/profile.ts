'use server'

import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'
import { isReservedUsername, RESERVED_USERNAME_MESSAGE } from '@/lib/reserved-usernames'

export type ProfileResult = { success?: boolean; error?: string }

/**
 * Fetch username for a user ID (used for storefront revalidation).
 */
async function getUsernameById(userId: string): Promise<string | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('users')
    .select('username')
    .eq('id', userId)
    .single()
  return data?.username ?? null
}

/**
 * Update profile fields (display_name, username, avatar_url)
 */
export async function updateProfile(data: {
  display_name?: string
  username?: string
  avatar_url?: string
  phone?: string
}): Promise<ProfileResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  // If changing username, verify it's available
  if (data.username) {
    // The settings form always sends the username. Only reject a reserved
    // name when it is actually being changed, so an account that already
    // holds one can still save its other profile fields.
    const { data: current } = await supabase
      .from('users')
      .select('username')
      .eq('id', user.id)
      .single()
    const isChangingUsername =
      current?.username?.toLowerCase() !== data.username.toLowerCase()

    if (isChangingUsername && isReservedUsername(data.username)) {
      return { error: RESERVED_USERNAME_MESSAGE }
    }

    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('username', data.username)
      .neq('id', user.id)
      .single()

    if (existing) {
      return { error: 'Username is already taken' }
    }
  }

  const { error } = await supabase
    .from('users')
    .update(data)
    .eq('id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/dashboard/settings/profile')

  // Revalidate storefront for immediate visibility
  // Note: If username was changed, we revalidate the new username path
  const username = await getUsernameById(user.id)
  if (username) {
    revalidatePath(`/${username}`)
  }

  return { success: true }
}

/**
 * Check username availability (for real-time validation)
 */
export async function checkUsernameAvailable(username: string): Promise<{
  available?: boolean
  error?: string
}> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  // Names used by static routes are never available
  if (isReservedUsername(username)) return { available: false }

  const { data: existing } = await supabase
    .from('users')
    .select('id')
    .eq('username', username)
    .neq('id', user.id)
    .maybeSingle()

  return { available: !existing }
}

/**
 * Update email (triggers verification email)
 * Note: Supabase sends verification link to new email.
 * The change only takes effect after verification.
 */
export async function updateEmail(newEmail: string): Promise<ProfileResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase.auth.updateUser({
    email: newEmail,
  })

  if (error) return { error: error.message }

  return { success: true }
}

/**
 * Change password (requires current password verification)
 */
export async function changePassword(data: {
  currentPassword: string
  newPassword: string
}): Promise<ProfileResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user || !user.email) return { error: 'Not authenticated' }

  // Verify current password by attempting sign in with admin client
  const { error: verifyError } = await supabaseAdmin.auth.signInWithPassword({
    email: user.email,
    password: data.currentPassword,
  })

  if (verifyError) {
    return { error: 'Current password is incorrect' }
  }

  // Update to new password
  const { error: updateError } = await supabase.auth.updateUser({
    password: data.newPassword,
  })

  if (updateError) return { error: updateError.message }

  return { success: true }
}
