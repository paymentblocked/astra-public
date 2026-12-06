'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

// Type for landing page with product info
export type LandingPageWithProduct = {
  id: string
  token: string
  label: string | null
  views: number
  created_at: string
  product: {
    id: string
    title: string
    description: string | null
    slug: string
    type: string
    price_cents: number | null
    cover_image_url: string | null
  }
}

// Type for public landing page lookup
export type LandingPageData = {
  landingPage: {
    id: string
    token: string
    label: string | null
    views: number
  }
  product: {
    id: string
    title: string
    description: string | null
    slug: string
    type: string
    price_cents: number | null
    cover_image_url: string | null
    metadata: Record<string, unknown> | null
  }
  user: {
    id: string
    username: string
    display_name: string | null
    avatar_url: string | null
    accent_color: string | null
  }
}

/**
 * Generate a unique 16-character hex token.
 * Uses crypto.randomUUID() and takes first 16 chars for shorter URLs.
 */
function generateToken(): string {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 16)
}

/**
 * Create a new landing page for a product.
 * Returns the landing page with its unique URL.
 */
export async function createLandingPage(
  productId: string,
  label?: string
): Promise<{ success?: boolean; error?: string; landingPage?: { id: string; token: string; url: string } }> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Verify user owns the product
  const { data: product, error: productError } = await supabase
    .from('products')
    .select('id, user_id')
    .eq('id', productId)
    .eq('user_id', user.id)
    .single()

  if (productError || !product) {
    return { error: 'Product not found or not owned by you' }
  }

  // Get username for URL generation
  const { data: userData } = await supabase
    .from('users')
    .select('username')
    .eq('id', user.id)
    .single()

  if (!userData?.username) {
    return { error: 'Username not found' }
  }

  // Generate unique token
  const token = generateToken()

  // Insert landing page
  const { data: landingPage, error: insertError } = await supabase
    .from('landing_pages')
    .insert({
      user_id: user.id,
      product_id: productId,
      token,
      label: label || null,
    })
    .select('id, token')
    .single()

  if (insertError || !landingPage) {
    console.error('[createLandingPage] Insert error:', insertError)
    return { error: 'Could not create the unlisted link' }
  }

  // Build URL
  const url = `/${userData.username}/p/${landingPage.token}`

  revalidatePath('/dashboard/my-store')

  return {
    success: true,
    landingPage: {
      id: landingPage.id,
      token: landingPage.token,
      url,
    },
  }
}

/**
 * Fetch all landing pages for a user with product details.
 * Ordered by created_at DESC (most recent first).
 */
export async function getLandingPages(
  userId: string
): Promise<{ landingPages?: LandingPageWithProduct[]; error?: string }> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user || user.id !== userId) {
    return { error: 'Not authenticated' }
  }

  const { data, error } = await supabase
    .from('landing_pages')
    .select(`
      id,
      token,
      label,
      views,
      created_at,
      products!inner (
        id,
        title,
        description,
        slug,
        type,
        price_cents,
        cover_image_url
      )
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[getLandingPages] Query error:', error)
    return { error: 'Could not load unlisted links' }
  }

  // Transform the data to match our type
  const landingPages: LandingPageWithProduct[] = (data || []).map((item) => ({
    id: item.id,
    token: item.token,
    label: item.label,
    views: item.views,
    created_at: item.created_at,
    product: item.products as unknown as LandingPageWithProduct['product'],
  }))

  return { landingPages }
}

/**
 * Delete a landing page by ID.
 * Verifies ownership before deletion.
 */
export async function deleteLandingPage(
  id: string
): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Delete with ownership check
  const { error } = await supabase
    .from('landing_pages')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    console.error('[deleteLandingPage] Delete error:', error)
    return { error: 'Could not delete the unlisted link' }
  }

  revalidatePath('/dashboard/my-store')

  return { success: true }
}

/**
 * Fetch a landing page by token for public rendering.
 * Includes product details and user info.
 * Used by the public /{username}/p/{token} route.
 */
export async function getLandingPageByToken(
  token: string
): Promise<LandingPageData | null> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('landing_pages')
    .select(`
      id,
      token,
      label,
      views,
      user_id,
      products!inner (
        id,
        title,
        description,
        slug,
        type,
        price_cents,
        cover_image_url,
        metadata
      )
    `)
    .eq('token', token)
    .single()

  if (error || !data) {
    return null
  }

  // Fetch user info
  const { data: userData, error: userError } = await supabase
    .from('users')
    .select('id, username, display_name, avatar_url, accent_color')
    .eq('id', data.user_id)
    .single()

  if (userError || !userData) {
    return null
  }

  // Increment views (fire and forget)
  supabase
    .from('landing_pages')
    .update({ views: (data.views || 0) + 1 })
    .eq('id', data.id)
    .then(() => {})

  const product = data.products as unknown as LandingPageData['product']

  return {
    landingPage: {
      id: data.id,
      token: data.token,
      label: data.label,
      views: data.views,
    },
    product,
    user: userData,
  }
}
