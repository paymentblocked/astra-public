'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export type ChecklistState = {
  profile_picture?: boolean
  social_links?: boolean
  stripe_connect?: 'pending' | 'skipped' | 'complete'
  first_product?: boolean
}

/**
 * Get the current checklist state for the authenticated user.
 * Merges database checklist_state with derived values (avatar_url, product count).
 */
export async function getChecklistState(): Promise<{
  data?: ChecklistState
  error?: string
}> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Fetch user profile with checklist state and avatar
  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('avatar_url, checklist_state')
    .eq('id', user.id)
    .single()

  if (profileError) {
    console.error('[getChecklistState] Profile fetch error:', profileError)
    return { error: 'Failed to fetch checklist state' }
  }

  // Count user's products
  const { count: productCount, error: countError } = await supabase
    .from('products')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  if (countError) {
    console.error('[getChecklistState] Product count error:', countError)
    return { error: 'Failed to count products' }
  }

  // Build merged state: database values + derived values
  const dbState = (profile?.checklist_state as ChecklistState) || {}

  const state: ChecklistState = {
    // Derived: true if avatar_url is set
    profile_picture: !!profile?.avatar_url,
    // From database (defaults to false)
    social_links: dbState.social_links ?? false,
    // From database (defaults to 'pending')
    stripe_connect: dbState.stripe_connect ?? 'pending',
    // Derived: true if user has at least one product
    first_product: (productCount ?? 0) > 0,
  }

  return { data: state }
}

/**
 * Update the checklist state for the authenticated user.
 * Merges with existing state and checks for completion.
 * Sets onboarding_completed_at when all 4 steps are complete.
 */
export async function updateChecklistState(
  partialState: Partial<ChecklistState>
): Promise<{
  success?: boolean
  error?: string
  completed?: boolean
}> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Fetch current state to merge
  const { data: profile, error: fetchError } = await supabase
    .from('users')
    .select('checklist_state, avatar_url')
    .eq('id', user.id)
    .single()

  if (fetchError) {
    console.error('[updateChecklistState] Fetch error:', fetchError)
    return { error: 'Failed to fetch current state' }
  }

  // Merge new values with existing
  const currentState = (profile?.checklist_state as ChecklistState) || {}
  const newState: ChecklistState = {
    ...currentState,
    ...partialState,
  }

  // Update the checklist_state column
  const { error: updateError } = await supabase
    .from('users')
    .update({ checklist_state: newState })
    .eq('id', user.id)

  if (updateError) {
    console.error('[updateChecklistState] Update error:', updateError)
    return { error: 'Failed to update checklist state' }
  }

  // Check if all steps are complete
  // Need to derive profile_picture and first_product again for accurate check
  const hasAvatar = !!profile?.avatar_url
  const { count: productCount } = await supabase
    .from('products')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  const isProfileComplete = hasAvatar
  const isSocialComplete = newState.social_links === true
  const isStripeComplete =
    newState.stripe_connect === 'complete' || newState.stripe_connect === 'skipped'
  const isProductComplete = (productCount ?? 0) > 0

  const allComplete =
    isProfileComplete && isSocialComplete && isStripeComplete && isProductComplete

  if (allComplete) {
    // Set onboarding_completed_at
    const { error: completeError } = await supabase
      .from('users')
      .update({ onboarding_completed_at: new Date().toISOString() })
      .eq('id', user.id)

    if (completeError) {
      console.error('[updateChecklistState] Completion error:', completeError)
      // Non-fatal: state was still updated
    }

    revalidatePath('/dashboard')
    return { success: true, completed: true }
  }

  revalidatePath('/dashboard')
  return { success: true, completed: false }
}

/**
 * Update the avatar URL for the authenticated user.
 * Called after uploading a cropped avatar image.
 */
export async function updateAvatarUrl(avatarUrl: string): Promise<{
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
    .update({ avatar_url: avatarUrl })
    .eq('id', user.id)

  if (error) {
    console.error('[updateAvatarUrl] Update error:', error)
    return { error: error.message }
  }

  revalidatePath('/dashboard')
  return { success: true }
}

/**
 * Mark onboarding as complete for the authenticated user.
 * Sets onboarding_completed_at timestamp.
 */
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
    return { error: error.message }
  }

  revalidatePath('/dashboard')
  return { success: true }
}

/**
 * Save social links for the authenticated user.
 * Replaces all existing links with the new set.
 */
export async function saveSocialLinks(
  links: Array<{ platform: string; url: string }>
): Promise<{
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

  // Delete existing links and insert new ones
  const { error: deleteError } = await supabase
    .from('social_links')
    .delete()
    .eq('user_id', user.id)

  if (deleteError) {
    console.error('[saveSocialLinks] Delete error:', deleteError)
    return { error: 'Failed to clear existing links' }
  }

  if (links.length > 0) {
    const { error: insertError } = await supabase.from('social_links').insert(
      links.map((link, index) => ({
        user_id: user.id,
        platform: link.platform,
        url: link.url,
        display_order: index,
      }))
    )

    if (insertError) {
      console.error('[saveSocialLinks] Insert error:', insertError)
      return { error: insertError.message }
    }
  }

  revalidatePath('/dashboard')
  return { success: true }
}
