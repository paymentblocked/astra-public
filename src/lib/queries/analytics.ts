import { unstable_cache, revalidateTag } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase/admin'
import type { TrafficSource } from '@/lib/utils/traffic-source'

// Home page date range (simplified)
export type DateRange = '7d' | '14d' | '30d' | 'custom'

// Extended date range type for analytics page backward compatibility
export type ExtendedDateRange = '7d' | '14d' | '30d' | 'all' | 'custom'

function getStartDate(range: ExtendedDateRange, customDays?: number): string | null {
  if (range === 'all') return null
  if (range === 'custom' && customDays) {
    return new Date(Date.now() - customDays * 24 * 60 * 60 * 1000).toISOString()
  }
  const daysMap: Record<string, number> = { '7d': 7, '14d': 14, '30d': 30 }
  const days = daysMap[range] || 7
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
}

/**
 * Get store-level analytics: total visits, total revenue, total leads.
 * Cached for 5 minutes.
 */
export const getStoreAnalytics = unstable_cache(
  async (userId: string, dateRange: ExtendedDateRange) => {
    const startDate = getStartDate(dateRange)

    // Total store visits
    let visitsQuery = supabaseAdmin
      .from('store_visits')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
    if (startDate) visitsQuery = visitsQuery.gte('visited_at', startDate)
    const { count: totalVisits } = await visitsQuery

    // Total revenue from purchases (need to join through products)
    const { data: products } = await supabaseAdmin
      .from('products')
      .select('id')
      .eq('user_id', userId)

    const productIds = products?.map(p => p.id) || []

    let revenueCents = 0
    let totalOrders = 0
    if (productIds.length > 0) {
      let purchasesQuery = supabaseAdmin
        .from('purchases')
        .select('amount_cents')
        .in('product_id', productIds)
        .eq('status', 'completed')
      if (startDate) purchasesQuery = purchasesQuery.gte('created_at', startDate)
      const { data: purchases } = await purchasesQuery

      totalOrders = purchases?.length || 0
      revenueCents = purchases?.reduce((sum, p) => sum + (p.amount_cents || 0), 0) || 0
    }

    // Total leads (email subscribers)
    let leadsQuery = supabaseAdmin
      .from('email_subscribers')
      .select('*', { count: 'exact', head: true })
    if (productIds.length > 0) {
      leadsQuery = leadsQuery.in('product_id', productIds)
    }
    if (startDate) leadsQuery = leadsQuery.gte('subscribed_at', startDate)
    const { count: totalLeads } = await leadsQuery

    return {
      totalVisits: totalVisits || 0,
      totalRevenueCents: revenueCents,
      totalOrders,
      totalLeads: totalLeads || 0,
    }
  },
  ['store-analytics'],
  { revalidate: 300, tags: ['analytics'] }
)

/**
 * Get traffic source breakdown for Analytics page.
 * Returns counts per source category.
 * Cached for 5 minutes.
 */
export const getTrafficSourceCounts = unstable_cache(
  async (userId: string, dateRange: ExtendedDateRange) => {
    const startDate = getStartDate(dateRange)

    let query = supabaseAdmin
      .from('store_visits')
      .select('source')
      .eq('user_id', userId)
    if (startDate) query = query.gte('visited_at', startDate)

    const { data } = await query

    // Aggregate in JS (small dataset after user filter)
    const counts: Record<TrafficSource, number> = {
      direct: 0,
      instagram: 0,
      tiktok: 0,
      twitter: 0,
      google: 0,
      other: 0,
    }
    data?.forEach(row => {
      const source = row.source as TrafficSource
      counts[source] = (counts[source] || 0) + 1
    })

    return counts
  },
  ['traffic-sources'],
  { revalidate: 300, tags: ['analytics'] }
)

export type ProductFunnelItem = {
  productId: string
  productTitle: string
  views: number
  purchases: number
  revenueCents: number
}

/**
 * Get product funnel data: views, purchases, and revenue per product.
 * Cached for 5 minutes.
 */
export const getProductFunnelData = unstable_cache(
  async (userId: string, dateRange: ExtendedDateRange): Promise<ProductFunnelItem[]> => {
    const startDate = getStartDate(dateRange)

    // Get user's products
    const { data: products } = await supabaseAdmin
      .from('products')
      .select('id, title')
      .eq('user_id', userId)
      .eq('status', 'PUBLISHED')
      .is('deleted_at', null)

    if (!products?.length) return []

    // Get views, purchases, and revenue per product
    const funnelData = await Promise.all(
      products.map(async (product) => {
        // Views from page_views table
        let viewsQuery = supabaseAdmin
          .from('page_views')
          .select('*', { count: 'exact', head: true })
          .eq('product_id', product.id)
        if (startDate) viewsQuery = viewsQuery.gte('viewed_at', startDate)
        const { count: views } = await viewsQuery

        // Purchases with revenue
        let purchasesQuery = supabaseAdmin
          .from('purchases')
          .select('amount_cents')
          .eq('product_id', product.id)
          .eq('status', 'completed')
        if (startDate) purchasesQuery = purchasesQuery.gte('created_at', startDate)
        const { data: purchaseRows } = await purchasesQuery

        const purchases = purchaseRows?.length || 0
        const revenueCents = purchaseRows?.reduce((sum, p) => sum + (p.amount_cents || 0), 0) || 0

        return {
          productId: product.id,
          productTitle: product.title,
          views: views || 0,
          purchases,
          revenueCents,
        }
      })
    )

    return funnelData
  },
  ['product-funnel'],
  { revalidate: 300, tags: ['analytics'] }
)

/**
 * Get previous period date range for percent change calculations.
 */
function getPreviousPeriodDates(range: ExtendedDateRange, customDays?: number): { start: string; end: string } | null {
  if (range === 'all') return null
  let days: number
  if (range === 'custom' && customDays) {
    days = customDays
  } else {
    const daysMap: Record<string, number> = { '7d': 7, '14d': 14, '30d': 30 }
    days = daysMap[range] || 7
  }
  const now = Date.now()
  const end = new Date(now - days * 24 * 60 * 60 * 1000).toISOString()
  const start = new Date(now - days * 2 * 24 * 60 * 60 * 1000).toISOString()
  return { start, end }
}

/**
 * Calculate percent change between two values.
 * Returns 0 if previous is 0 (to avoid division by zero).
 */
function calculatePercentChange(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0
  return Math.round(((current - previous) / previous) * 100)
}

export type StoreAnalyticsWithChange = {
  totalVisits: number
  totalVisitsChange: number | null
  totalRevenueCents: number
  totalRevenueChange: number | null
  totalLeads: number
  totalLeadsChange: number | null
}

/**
 * Get store-level analytics with percent change compared to previous period.
 * Cached for 5 minutes.
 */
export const getStoreAnalyticsWithChange = unstable_cache(
  async (userId: string, dateRange: ExtendedDateRange, customDays?: number): Promise<StoreAnalyticsWithChange> => {
    const startDate = getStartDate(dateRange, customDays)
    const previousPeriod = getPreviousPeriodDates(dateRange, customDays)

    // Get user's products for filtering purchases/leads
    const { data: products } = await supabaseAdmin
      .from('products')
      .select('id')
      .eq('user_id', userId)

    const productIds = products?.map(p => p.id) || []

    // --- Current Period ---

    // Total store visits (current)
    let visitsQuery = supabaseAdmin
      .from('store_visits')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
    if (startDate) visitsQuery = visitsQuery.gte('visited_at', startDate)
    const { count: totalVisits } = await visitsQuery

    // Total revenue from purchases (current)
    let revenueCents = 0
    if (productIds.length > 0) {
      let purchasesQuery = supabaseAdmin
        .from('purchases')
        .select('amount_cents')
        .in('product_id', productIds)
        .eq('status', 'completed')
      if (startDate) purchasesQuery = purchasesQuery.gte('created_at', startDate)
      const { data: purchases } = await purchasesQuery

      revenueCents = purchases?.reduce((sum, p) => sum + (p.amount_cents || 0), 0) || 0
    }

    // Total leads (current)
    let leadsQuery = supabaseAdmin
      .from('email_subscribers')
      .select('*', { count: 'exact', head: true })
    if (productIds.length > 0) {
      leadsQuery = leadsQuery.in('product_id', productIds)
    }
    if (startDate) leadsQuery = leadsQuery.gte('subscribed_at', startDate)
    const { count: totalLeads } = await leadsQuery

    // --- Previous Period (for change calculation) ---

    if (!previousPeriod) {
      // 'all' date range - no previous period comparison
      return {
        totalVisits: totalVisits || 0,
        totalVisitsChange: null,
        totalRevenueCents: revenueCents,
        totalRevenueChange: null,
        totalLeads: totalLeads || 0,
        totalLeadsChange: null,
      }
    }

    // Previous visits
    const { count: prevVisits } = await supabaseAdmin
      .from('store_visits')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('visited_at', previousPeriod.start)
      .lt('visited_at', previousPeriod.end)

    // Previous revenue
    let prevRevenueCents = 0
    if (productIds.length > 0) {
      const { data: prevPurchases } = await supabaseAdmin
        .from('purchases')
        .select('amount_cents')
        .in('product_id', productIds)
        .eq('status', 'completed')
        .gte('created_at', previousPeriod.start)
        .lt('created_at', previousPeriod.end)

      prevRevenueCents = prevPurchases?.reduce((sum, p) => sum + (p.amount_cents || 0), 0) || 0
    }

    // Previous leads
    let prevLeadsQuery = supabaseAdmin
      .from('email_subscribers')
      .select('*', { count: 'exact', head: true })
      .gte('subscribed_at', previousPeriod.start)
      .lt('subscribed_at', previousPeriod.end)
    if (productIds.length > 0) {
      prevLeadsQuery = prevLeadsQuery.in('product_id', productIds)
    }
    const { count: prevLeads } = await prevLeadsQuery

    return {
      totalVisits: totalVisits || 0,
      totalVisitsChange: calculatePercentChange(totalVisits || 0, prevVisits || 0),
      totalRevenueCents: revenueCents,
      totalRevenueChange: calculatePercentChange(revenueCents, prevRevenueCents),
      totalLeads: totalLeads || 0,
      totalLeadsChange: calculatePercentChange(totalLeads || 0, prevLeads || 0),
    }
  },
  ['store-analytics-with-change'],
  { revalidate: 300, tags: ['analytics'] }
)

/**
 * Invalidate analytics cache after data mutation.
 * Call this after purchase completes or email signup.
 */
export function invalidateAnalyticsCache() {
  // In Next.js 15, revalidateTag requires a cache profile as second argument
  revalidateTag('analytics', 'default')
}

// --- Time Series for Home Page Chart ---

export type TimeSeriesPoint = {
  date: string  // YYYY-MM-DD or YYYY-MM
  value: number
}

export type TimeSeriesMetric = 'visits' | 'revenue' | 'leads'

/**
 * Get time series data for Home page chart.
 * Groups data by day.
 * Cached for 5 minutes.
 */
export const getTimeSeriesData = unstable_cache(
  async (userId: string, dateRange: DateRange, metric: TimeSeriesMetric, customDays?: number): Promise<TimeSeriesPoint[]> => {
    // DateRange includes 'custom' now, handle accordingly
    const startDate = getStartDate(dateRange, customDays) as string

    if (metric === 'visits') {
      // Query store_visits
      const { data } = await supabaseAdmin
        .from('store_visits')
        .select('visited_at')
        .eq('user_id', userId)
        .gte('visited_at', startDate)
      return aggregateByDate(data || [], 'visited_at')
    }

    if (metric === 'revenue') {
      // Query purchases through products
      const { data: products } = await supabaseAdmin
        .from('products')
        .select('id')
        .eq('user_id', userId)
      const productIds = products?.map(p => p.id) || []
      if (productIds.length === 0) return []

      const { data } = await supabaseAdmin
        .from('purchases')
        .select('created_at, amount_cents')
        .in('product_id', productIds)
        .eq('status', 'completed')
        .gte('created_at', startDate)
      return aggregateRevenue(data || [])
    }

    if (metric === 'leads') {
      // Query email_subscribers
      const { data: products } = await supabaseAdmin
        .from('products')
        .select('id')
        .eq('user_id', userId)
      const productIds = products?.map(p => p.id) || []

      const { data } = await supabaseAdmin
        .from('email_subscribers')
        .select('subscribed_at')
        .in('product_id', productIds.length > 0 ? productIds : [])
        .gte('subscribed_at', startDate)
      return aggregateByDate(data || [], 'subscribed_at')
    }

    return []
  },
  ['time-series'],
  { revalidate: 300, tags: ['analytics'] }
)

function aggregateByDate(
  data: Array<Record<string, string>>,
  dateField: string
): TimeSeriesPoint[] {
  const counts = new Map<string, number>()
  data.forEach(row => {
    const date = new Date(row[dateField])
    const key = date.toISOString().split('T')[0]
    counts.set(key, (counts.get(key) || 0) + 1)
  })
  return Array.from(counts.entries())
    .map(([date, value]) => ({ date, value }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

function aggregateRevenue(
  data: Array<{ created_at: string; amount_cents: number }>
): TimeSeriesPoint[] {
  const sums = new Map<string, number>()
  data.forEach(row => {
    const date = new Date(row.created_at)
    const key = date.toISOString().split('T')[0]
    sums.set(key, (sums.get(key) || 0) + (row.amount_cents || 0))
  })
  // Convert cents to dollars for chart display
  return Array.from(sums.entries())
    .map(([date, cents]) => ({ date, value: cents / 100 }))
    .sort((a, b) => a.date.localeCompare(b.date))
}
