'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export type StoreSettingsResult = { success?: boolean; error?: string }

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

export async function updateStoreSettings(data: {
  accent_color?: string
  store_layout?: 'grid' | 'list'
  bio?: string | null
  avatar_url?: string | null
  display_name?: string | null
}): Promise<StoreSettingsResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('users')
    .update(data)
    .eq('id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/dashboard/my-store')
  revalidatePath('/dashboard/my-store/edit-header')

  // Revalidate storefront for immediate visibility
  const username = await getUsernameById(user.id)
  if (username) {
    revalidatePath(`/${username}`)
  }

  return { success: true }
}

export async function updateSocialLinks(links: {
  id?: string
  platform: string
  url: string
  display_order: number
}[]): Promise<StoreSettingsResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  // Delete all existing links and insert new ones (simple replace strategy)
  const { error: deleteError } = await supabase
    .from('social_links')
    .delete()
    .eq('user_id', user.id)

  if (deleteError) return { error: deleteError.message }

  if (links.length > 0) {
    const linksToInsert = links.map((link, index) => ({
      user_id: user.id,
      platform: link.platform,
      url: link.url,
      display_order: index,
    }))

    const { error: insertError } = await supabase
      .from('social_links')
      .insert(linksToInsert)

    if (insertError) return { error: insertError.message }
  }

  revalidatePath('/dashboard/my-store')

  // Revalidate storefront for immediate visibility
  const username = await getUsernameById(user.id)
  if (username) {
    revalidatePath(`/${username}`)
  }

  return { success: true }
}

export async function updateStoreDesign(data: {
  template_id?: string
  accent_color?: string
  card_bg_color?: string
  font_family?: string
}): Promise<StoreSettingsResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  // Only update columns that exist in the database
  const updateData: Record<string, string | undefined> = {}
  if (data.template_id) updateData.template_id = data.template_id
  if (data.accent_color) updateData.accent_color = data.accent_color
  if (data.card_bg_color) updateData.card_bg_color = data.card_bg_color
  if (data.font_family) updateData.font_family = data.font_family

  const { error } = await supabase
    .from('users')
    .update(updateData)
    .eq('id', user.id)

  if (error) return { error: error.message }

  revalidatePath('/dashboard/my-store')

  // Revalidate storefront for immediate visibility
  const username = await getUsernameById(user.id)
  if (username) {
    revalidatePath(`/${username}`)
  }

  return { success: true }
}
