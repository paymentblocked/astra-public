import { unstable_cache } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase/admin'

// ============================================================================
// TYPES
// ============================================================================

export type RevenueSummary = {
  totalRevenueCents: number
  availableForCashoutCents: number
  availableSoonCents: number
}

/**
 * Get revenue summary for the Income page.
 * Returns total revenue, withdrawable, and available soon amounts.
 * Cached for 5 minutes.
 */
export const getRevenueSummary = unstable_cache(
  async (userId: string): Promise<RevenueSummary> => {
    // Get user's products
    const { data: products } = await supabaseAdmin
      .from('products')
      .select('id')
      .eq('user_id', userId)

    const productIds = products?.map(p => p.id) || []

    let totalRevenueCents = 0

    if (productIds.length > 0) {
      // Sum completed purchases for user's products
      const { data: purchases } = await supabaseAdmin
        .from('purchases')
        .select('amount_cents')
        .in('product_id', productIds)
        .eq('status', 'completed')

      totalRevenueCents = purchases?.reduce((sum, p) => sum + (p.amount_cents || 0), 0) || 0
    }

    // availableForCashoutCents is always 0 because payouts are not implemented.
    // availableSoonCents is the full revenue until payout logic exists.
    return {
      totalRevenueCents,
      availableForCashoutCents: 0,
      availableSoonCents: totalRevenueCents,
    }
  },
  ['revenue-summary'],
  { revalidate: 300, tags: ['income'] }
)

// ============================================================================
// ORDERS
// ============================================================================

export type Order = {
  id: string
  created_at: string
  buyer_email: string
  buyer_name: string | null
  product_title: string
  amount_cents: number
  status: 'pending' | 'completed' | 'refunded' | 'failed'
  payment_method: string | null
  discount_code: string | null
}

export type OrderFilters = {
  dateRange?: '7d' | '30d' | '90d' | 'all'
  email?: string
  productId?: string
  status?: 'pending' | 'completed' | 'refunded' | 'failed'
}

export type OrdersResult = {
  orders: Order[]
  total: number
  page: number
  pageSize: number
}

/**
 * Get paginated orders with filtering for the Income page.
 * Uses service role to join purchases with products.
 * Cached for 60 seconds (shorter TTL for fresher order data).
 */
export async function getOrders(
  userId: string,
  filters: OrderFilters = {},
  page: number = 1,
  pageSize: number = 20
): Promise<OrdersResult> {
  // Build the query
  let query = supabaseAdmin
    .from('purchases')
    .select(
      `
      id,
      created_at,
      buyer_email,
      buyer_name,
      amount_cents,
      status,
      payment_method,
      discount_code,
      products!inner(title, user_id)
    `,
      { count: 'exact' }
    )
    .eq('products.user_id', userId)

  // Apply date range filter
  if (filters.dateRange && filters.dateRange !== 'all') {
    const now = new Date()
    let daysAgo: number
    switch (filters.dateRange) {
      case '7d':
        daysAgo = 7
        break
      case '30d':
        daysAgo = 30
        break
      case '90d':
        daysAgo = 90
        break
      default:
        daysAgo = 0
    }
    if (daysAgo > 0) {
      const startDate = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000)
      query = query.gte('created_at', startDate.toISOString())
    }
  }

  // Apply email filter (case-insensitive partial match)
  if (filters.email) {
    query = query.ilike('buyer_email', `%${filters.email}%`)
  }

  // Apply product filter
  if (filters.productId) {
    query = query.eq('product_id', filters.productId)
  }

  // Apply status filter
  if (filters.status) {
    query = query.eq('status', filters.status)
  }

  // Apply ordering and pagination
  query = query
    .order('created_at', { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1)

  const { data, count, error } = await query

  if (error) {
    console.error('Error fetching orders:', error)
    return { orders: [], total: 0, page, pageSize }
  }

  // Transform data to Order type
  // Note: products is returned as an object when using !inner join
  const orders: Order[] = (data || []).map((row) => {
    const products = row.products as unknown as { title: string; user_id: string }
    return {
      id: row.id,
      created_at: row.created_at,
      buyer_email: row.buyer_email,
      buyer_name: row.buyer_name,
      product_title: products.title,
      amount_cents: row.amount_cents,
      status: row.status as Order['status'],
      payment_method: row.payment_method,
      discount_code: row.discount_code,
    }
  })

  return {
    orders,
    total: count || 0,
    page,
    pageSize,
  }
}

// Cached version for initial page load
export const getOrdersCached = unstable_cache(
  async (
    userId: string,
    filters: OrderFilters = {},
    page: number = 1,
    pageSize: number = 20
  ) => {
    return getOrders(userId, filters, page, pageSize)
  },
  ['income-orders'],
  { revalidate: 60, tags: ['income-orders'] }
)

// ============================================================================
// USER PRODUCTS (for filter dropdown)
// ============================================================================

export type ProductOption = {
  id: string
  title: string
}

/**
 * Get user's products for the filter dropdown.
 * Returns array of { id, title } pairs.
 */
export const getUserProducts = unstable_cache(
  async (userId: string): Promise<ProductOption[]> => {
    const { data, error } = await supabaseAdmin
      .from('products')
      .select('id, title')
      .eq('user_id', userId)
      .is('deleted_at', null)
      .order('title', { ascending: true })

    if (error) {
      console.error('Error fetching user products:', error)
      return []
    }

    return data || []
  },
  ['user-products'],
  { revalidate: 300, tags: ['products'] }
)
