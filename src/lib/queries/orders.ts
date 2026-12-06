import { supabaseAdmin } from '@/lib/supabase/admin'

export type Order = {
  id: string
  productId: string
  productTitle: string
  buyerEmail: string
  buyerName: string | null
  amountCents: number
  status: string
  createdAt: string
}

type OrderFilters = {
  status?: string
  productId?: string
  email?: string
  startDate?: string
  endDate?: string
}

/**
 * Get paginated orders for Income page.
 * Uses cursor-based pagination for consistent performance.
 *
 * @param userId - The store owner's user ID
 * @param cursor - ISO timestamp of last item (for pagination)
 * @param limit - Number of items per page (default 20)
 * @param filters - Optional filters for status, product, email, date range
 */
export async function getOrders(
  userId: string,
  cursor?: string,
  limit: number = 20,
  filters?: OrderFilters
): Promise<{ orders: Order[]; nextCursor: string | null }> {
  // Get user's product IDs first
  const { data: products } = await supabaseAdmin
    .from('products')
    .select('id, title')
    .eq('user_id', userId)

  if (!products?.length) {
    return { orders: [], nextCursor: null }
  }

  const productMap = new Map(products.map(p => [p.id, p.title]))
  const productIds = products.map(p => p.id)

  // Build orders query
  let query = supabaseAdmin
    .from('purchases')
    .select('id, product_id, buyer_email, buyer_name, amount_cents, status, created_at')
    .in('product_id', productIds)
    .order('created_at', { ascending: false })
    .limit(limit)

  // Apply cursor for pagination
  if (cursor) {
    query = query.lt('created_at', cursor)
  }

  // Apply filters
  if (filters?.status) {
    query = query.eq('status', filters.status)
  }
  if (filters?.productId) {
    query = query.eq('product_id', filters.productId)
  }
  if (filters?.email) {
    query = query.ilike('buyer_email', `%${filters.email}%`)
  }
  if (filters?.startDate) {
    query = query.gte('created_at', filters.startDate)
  }
  if (filters?.endDate) {
    query = query.lte('created_at', filters.endDate)
  }

  const { data, error } = await query

  if (error) {
    console.error('Error fetching orders:', error)
    return { orders: [], nextCursor: null }
  }

  // Transform to Order type with product title
  const orders: Order[] = (data || []).map(row => ({
    id: row.id,
    productId: row.product_id,
    productTitle: productMap.get(row.product_id) || 'Unknown Product',
    buyerEmail: row.buyer_email,
    buyerName: row.buyer_name,
    amountCents: row.amount_cents,
    status: row.status,
    createdAt: row.created_at,
  }))

  // Determine next cursor
  const nextCursor = data?.length === limit
    ? data[data.length - 1].created_at
    : null

  return { orders, nextCursor }
}

/**
 * Get order statistics for Income page header.
 * Returns total revenue, withdrawable, and available soon.
 *
 * @param userId - The store owner's user ID
 */
export async function getOrderStats(userId: string) {
  // Get user's product IDs
  const { data: products } = await supabaseAdmin
    .from('products')
    .select('id')
    .eq('user_id', userId)

  if (!products?.length) {
    return {
      totalRevenueCents: 0,
      availableForCashoutCents: 0, // Always 0: payouts are not implemented
      availableSoonCents: 0, // Always 0: payouts are not implemented
    }
  }

  const productIds = products.map(p => p.id)

  // Get all completed purchases
  const { data: purchases } = await supabaseAdmin
    .from('purchases')
    .select('amount_cents')
    .in('product_id', productIds)
    .eq('status', 'completed')

  const totalRevenueCents = purchases?.reduce(
    (sum, p) => sum + (p.amount_cents || 0),
    0
  ) || 0

  // Both payout amounts are always 0 because payouts are not implemented
  return {
    totalRevenueCents,
    availableForCashoutCents: 0,
    availableSoonCents: 0,
  }
}
