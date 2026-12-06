'use server'

import { createClient } from '@/lib/supabase/server'

/**
 * Track a page view for a product.
 * Uses existing page_views table with RLS policy "Anyone can log page views".
 */
export async function trackPageView(productId: string) {
  try {
    const supabase = await createClient()
    await supabase.from('page_views').insert({ product_id: productId })
  } catch (error) {
    // Silently fail - don't block page render for analytics
    console.error('Failed to track page view:', error)
  }
}
