import { createClient } from '@/lib/supabase/server'

/**
 * Time-based revalidation for storefront pages.
 * Public pages are cached for 5 minutes before refetching.
 */
export const revalidate = 300

/**
 * Fetch a user profile by username for the public storefront.
 * Returns null if user not found or soft-deleted.
 */
export async function getUserByUsername(username: string) {
  const supabase = await createClient()

  const { data } = await supabase
    .from('users')
    .select(
      'id, username, display_name, avatar_url, bio, accent_color, card_bg_color, store_layout, template_id, font_family'
    )
    .eq('username', username)
    .is('deleted_at', null)
    .single()

  return data
}

/**
 * Fetch published products for a user's storefront.
 * Only returns PUBLISHED products, ordered by display_order.
 */
export async function getPublishedProducts(userId: string) {
  const supabase = await createClient()

  const { data } = await supabase
    .from('products')
    .select(
      'id, title, description, slug, type, price_cents, cover_image_url, display_order, metadata'
    )
    .eq('user_id', userId)
    .eq('status', 'PUBLISHED')
    .is('deleted_at', null)
    .order('display_order', { ascending: true })

  return data ?? []
}

/**
 * Fetch a single published product by slug for the product detail page.
 * Returns null if product not found, not published, or soft-deleted.
 */
export async function getProductBySlug(userId: string, slug: string) {
  const supabase = await createClient()

  const { data } = await supabase
    .from('products')
    .select(
      'id, title, description, slug, type, price_cents, cover_image_url, user_id, metadata'
    )
    .eq('user_id', userId)
    .eq('slug', slug)
    .eq('status', 'PUBLISHED')
    .is('deleted_at', null)
    .single()

  return data
}

/**
 * Fetch social links for a user's storefront.
 * Ordered by display_order for consistent rendering.
 */
export async function getSocialLinks(userId: string) {
  const supabase = await createClient()

  const { data } = await supabase
    .from('social_links')
    .select('id, platform, url, display_order')
    .eq('user_id', userId)
    .order('display_order', { ascending: true })

  return data ?? []
}
