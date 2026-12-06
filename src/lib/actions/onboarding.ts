'use server'

import { createClient } from '@/lib/supabase/server'
import { profileStepSchema } from '@/lib/validations/onboarding'
import { revalidatePath } from 'next/cache'
import { isReservedUsername } from '@/lib/reserved-usernames'

export async function checkUsernameAvailability(
  username: string
): Promise<boolean> {
  // Names used by static routes are never available
  if (isReservedUsername(username)) return false

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return false

  const { data } = await supabase
    .from('users')
    .select('id')
    .eq('username', username.toLowerCase())
    .neq('id', user.id)
    .limit(1)

  // Available if no match found
  return !data || data.length === 0
}

export async function saveProfileStep(data: {
  username: string
  displayName: string
  avatarUrl: string
}): Promise<{ error?: string; success?: boolean }> {
  // Validate input
  const parsed = profileStepSchema.safeParse(data)
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]
    return { error: firstIssue?.message || 'Invalid form data' }
  }

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { error } = await supabase
    .from('users')
    .update({
      username: parsed.data.username.toLowerCase(),
      display_name: parsed.data.displayName,
      avatar_url: parsed.data.avatarUrl,
      onboarding_step: 2,
    })
    .eq('id', user.id)

  if (error) {
    // Handle unique constraint violation on username
    if (
      error.code === '23505' ||
      error.message?.includes('unique') ||
      error.message?.includes('duplicate')
    ) {
      return { error: 'Username was just taken, please choose another' }
    }
    console.error('[saveProfileStep] Supabase error:', error)
    return { error: 'Something went wrong. Please try again.' }
  }

  return { success: true }
}

export async function saveSocialLinksStep(
  links: { platform: string; url: string }[]
): Promise<{ error?: string; success?: boolean }> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Delete existing social links for this user (fresh replace)
  await supabase.from('social_links').delete().eq('user_id', user.id)

  // Filter to only non-empty URLs
  const nonEmpty = links.filter((l) => l.url.trim() !== '')

  if (nonEmpty.length > 0) {
    const rows = nonEmpty.map((link, idx) => ({
      user_id: user.id,
      platform: link.platform,
      url: link.url.trim(),
      display_order: idx,
    }))

    const { error: insertError } = await supabase
      .from('social_links')
      .insert(rows)

    if (insertError) {
      console.error('[saveSocialLinksStep] Insert error:', insertError)
      return { error: 'Failed to save social links' }
    }
  }

  // Advance to step 4 (skip step 3, payouts)
  const { error: updateError } = await supabase
    .from('users')
    .update({ onboarding_step: 4 })
    .eq('id', user.id)

  if (updateError) {
    console.error('[saveSocialLinksStep] Update error:', updateError)
    return { error: 'Something went wrong. Please try again.' }
  }

  return { success: true }
}

export async function skipSocialLinksStep(): Promise<{
  error?: string
  success?: boolean
}> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Advance to step 4 (skip step 3, payouts) without saving any links
  const { error } = await supabase
    .from('users')
    .update({ onboarding_step: 4 })
    .eq('id', user.id)

  if (error) {
    console.error('[skipSocialLinksStep] Update error:', error)
    return { error: 'Something went wrong. Please try again.' }
  }

  return { success: true }
}

export async function completeOnboarding(): Promise<{
  error?: string
  success?: boolean
}> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { error } = await supabase
    .from('users')
    .update({ onboarding_completed_at: new Date().toISOString() })
    .eq('id', user.id)

  if (error) {
    console.error('[completeOnboarding] Update error:', error)
    return { error: 'Something went wrong. Please try again.' }
  }

  revalidatePath('/dashboard')
  return { success: true }
}
