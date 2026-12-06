'use server'

import { headers } from 'next/headers'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { parseTrafficSource } from '@/lib/utils/traffic-source'

/**
 * Track a store visit with traffic source attribution.
 * Uses store_visits table (store-level, distinct from product-level page_views).
 *
 * @param userId - The store owner's user ID
 */
export async function trackStoreVisit(userId: string) {
  try {
    const headersList = await headers()
    const referer = headersList.get('referer')
    const source = parseTrafficSource(referer)

    await supabaseAdmin.from('store_visits').insert({
      user_id: userId,
      source,
    })
  } catch (error) {
    // Silently fail - don't block page render for analytics
    console.error('Failed to track store visit:', error)
  }
}
