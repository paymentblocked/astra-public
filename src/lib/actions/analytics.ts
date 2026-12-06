'use server'

import { createClient } from '@/lib/supabase/server'

export type ProductAnalytics = {
  id: string
  title: string
  type: string
  cover_image_url: string | null
  views: number
  sales: number
  revenue_cents: number
  signups: number
  // Daily data for sparklines (last 30 days)
  daily_views: number[]
  daily_sales: number[]
  daily_signups: number[]
}

export type AnalyticsResult = {
  products?: ProductAnalytics[]
  error?: string
}

export async function getProductAnalytics(): Promise<AnalyticsResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  // Step 1: Get user's published products
  const { data: products, error: productsError } = await supabase
    .from('products')
    .select('id, title, type, cover_image_url')
    .eq('user_id', user.id)
    .eq('status', 'PUBLISHED')
    .is('deleted_at', null)
    .order('display_order', { ascending: true })

  if (productsError) return { error: productsError.message }
  if (!products?.length) return { products: [] }

  // Step 2: For each product, get aggregated counts (30-day window)
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()

  const analyticsPromises = products.map(async (product) => {
    // Views count (page_views table)
    const { count: viewCount } = await supabase
      .from('page_views')
      .select('*', { count: 'exact', head: true })
      .eq('product_id', product.id)
      .gte('viewed_at', thirtyDaysAgo)

    // Sales count and revenue (purchases table, completed only)
    const { data: salesData } = await supabase
      .from('purchases')
      .select('amount_cents')
      .eq('product_id', product.id)
      .eq('status', 'completed')
      .gte('created_at', thirtyDaysAgo)

    const salesCount = salesData?.length || 0
    const revenueCents = salesData?.reduce((sum, p) => sum + (p.amount_cents || 0), 0) || 0

    // Signups count (email_subscribers table)
    const { count: signupCount } = await supabase
      .from('email_subscribers')
      .select('*', { count: 'exact', head: true })
      .eq('product_id', product.id)
      .gte('subscribed_at', thirtyDaysAgo)

    // Daily breakdown for sparklines (simplified: query raw data, aggregate in JS)
    // For views
    const { data: dailyViewsRaw } = await supabase
      .from('page_views')
      .select('viewed_at')
      .eq('product_id', product.id)
      .gte('viewed_at', thirtyDaysAgo)

    // For sales
    const { data: dailySalesRaw } = await supabase
      .from('purchases')
      .select('created_at')
      .eq('product_id', product.id)
      .eq('status', 'completed')
      .gte('created_at', thirtyDaysAgo)

    // For signups
    const { data: dailySignupsRaw } = await supabase
      .from('email_subscribers')
      .select('subscribed_at')
      .eq('product_id', product.id)
      .gte('subscribed_at', thirtyDaysAgo)

    // Aggregate into 30 daily buckets
    const daily_views = aggregateToDailyBuckets(dailyViewsRaw?.map(v => v.viewed_at) || [])
    const daily_sales = aggregateToDailyBuckets(dailySalesRaw?.map(s => s.created_at) || [])
    const daily_signups = aggregateToDailyBuckets(dailySignupsRaw?.map(s => s.subscribed_at) || [])

    return {
      id: product.id,
      title: product.title,
      type: product.type,
      cover_image_url: product.cover_image_url,
      views: viewCount || 0,
      sales: salesCount,
      revenue_cents: revenueCents,
      signups: signupCount || 0,
      daily_views,
      daily_sales,
      daily_signups,
    }
  })

  const analyticsResults = await Promise.all(analyticsPromises)
  return { products: analyticsResults }
}

// Helper: aggregate timestamps into 30 daily buckets (oldest to newest)
function aggregateToDailyBuckets(timestamps: (string | null)[]): number[] {
  const buckets = new Array(30).fill(0)
  const now = new Date()

  timestamps.forEach(ts => {
    if (!ts) return
    const date = new Date(ts)
    const daysAgo = Math.floor((now.getTime() - date.getTime()) / (24 * 60 * 60 * 1000))
    if (daysAgo >= 0 && daysAgo < 30) {
      buckets[29 - daysAgo]++ // Index 0 = oldest, 29 = today
    }
  })

  return buckets
}

/**
 * Track a click on a link product (type url_media).
 * Fire-and-forget: we don't wait for or depend on the result.
 * This uses the anonymous/public insert policy on link_clicks.
 */
export async function trackLinkClick(productId: string): Promise<{ success: boolean }> {
  const supabase = await createClient()

  await supabase.from('link_clicks').insert({
    product_id: productId,
  })

  // Don't block on result - fire and forget
  return { success: true }
}
