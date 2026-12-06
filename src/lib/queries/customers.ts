import { unstable_cache } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase/admin'

// Re-export client-safe types and utilities for backwards compatibility
// Client components should import directly from '@/lib/queries/customer-utils'
export {
  deriveCustomerTags,
  type Customer,
  type CustomerTag,
  type CustomerFilters,
  type CustomersResult,
  type ProductOption,
} from './customer-utils'

import type { Customer, CustomerFilters, CustomersResult } from './customer-utils'
import { deriveCustomerTags } from './customer-utils'

// ============================================================================
// GET CUSTOMERS
// ============================================================================

/**
 * Get paginated customers with filtering for the Customers page.
 * Uses service role to join customers with purchases and products.
 *
 * Query approach:
 * 1. Query customers table for the user
 * 2. For each customer, get their most recent purchase to determine last_product_title
 * 3. Filter by search, productId, dateRange
 */
export async function getCustomers(
  userId: string,
  filters: CustomerFilters = {},
  page: number = 1,
  pageSize: number = 25
): Promise<CustomersResult> {
  // First, get user's product IDs for filtering purchases
  const { data: userProducts } = await supabaseAdmin
    .from('products')
    .select('id')
    .eq('user_id', userId)

  const productIds = userProducts?.map(p => p.id) || []

  // Build the base query
  let query = supabaseAdmin
    .from('customers')
    .select('*', { count: 'exact' })
    .eq('user_id', userId)

  // Apply date range filter on customer created_at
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

  // Apply search filter (name OR email)
  if (filters.search) {
    query = query.or(`name.ilike.%${filters.search}%,email.ilike.%${filters.search}%`)
  }

  // Apply ordering and pagination
  query = query
    .order('created_at', { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1)

  const { data: customersData, count, error } = await query

  if (error) {
    console.error('Error fetching customers:', error)
    return { customers: [], total: 0, page, pageSize }
  }

  if (!customersData || customersData.length === 0) {
    return { customers: [], total: 0, page, pageSize }
  }

  // Get emails to look up purchases
  const customerEmails = customersData.map(c => c.email)

  // Get most recent purchase for each customer to find last_product_title
  // Also filter by productId if specified
  let purchasesQuery = supabaseAdmin
    .from('purchases')
    .select(`
      buyer_email,
      created_at,
      product_id,
      products!inner(id, title)
    `)
    .in('buyer_email', customerEmails)
    .eq('status', 'completed')
    .order('created_at', { ascending: false })

  // Only include purchases for this user's products
  if (productIds.length > 0) {
    purchasesQuery = purchasesQuery.in('product_id', productIds)
  }

  const { data: purchasesData } = await purchasesQuery

  // Create map of email -> most recent product title
  const emailToLastProduct = new Map<string, string>()
  const emailHasProduct = new Map<string, Set<string>>()

  if (purchasesData) {
    for (const purchase of purchasesData) {
      const products = purchase.products as unknown as { id: string; title: string }

      // Track which products each customer has purchased
      if (!emailHasProduct.has(purchase.buyer_email)) {
        emailHasProduct.set(purchase.buyer_email, new Set())
      }
      emailHasProduct.get(purchase.buyer_email)!.add(products.id)

      // Set most recent product (first one due to ORDER BY)
      if (!emailToLastProduct.has(purchase.buyer_email)) {
        emailToLastProduct.set(purchase.buyer_email, products.title)
      }
    }
  }

  // Filter by productId if specified
  let filteredCustomers = customersData
  if (filters.productId) {
    filteredCustomers = customersData.filter(c =>
      emailHasProduct.get(c.email)?.has(filters.productId!)
    )
  }

  // Transform to Customer type
  let customers: Customer[] = filteredCustomers.map(row => ({
    id: row.id,
    email: row.email,
    name: row.name,
    phone: row.phone || null,
    lifetime_value_cents: row.lifetime_value_cents || 0,
    order_count: row.order_count || 0,
    created_at: row.created_at,
    last_product_title: emailToLastProduct.get(row.email) || null,
    has_active_subscription: false, // Always false for now
  }))

  // Filter by tag if specified (client-side since tags are derived)
  if (filters.tag) {
    customers = customers.filter(customer =>
      deriveCustomerTags(customer).includes(filters.tag!)
    )
  }

  // Adjust total if we filtered by productId or tag (client-side filters)
  const actualTotal = (filters.productId || filters.tag) ? customers.length : (count || 0)

  return {
    customers,
    total: actualTotal,
    page,
    pageSize,
  }
}

// Cached version for initial page load
export const getCustomersCached = unstable_cache(
  async (
    userId: string,
    filters: CustomerFilters = {},
    page: number = 1,
    pageSize: number = 25
  ) => {
    return getCustomers(userId, filters, page, pageSize)
  },
  ['customers-list'],
  { revalidate: 60, tags: ['customers'] }
)

// ============================================================================
// CREATE CUSTOMER (Add Contact)
// ============================================================================

/**
 * Create a new customer manually (Add Contact).
 * Returns the created customer or throws on duplicate email.
 */
export async function createCustomer(
  userId: string,
  data: { name: string; email: string; phone: string }
): Promise<Customer> {
  const { data: customer, error } = await supabaseAdmin
    .from('customers')
    .insert({
      user_id: userId,
      name: data.name,
      email: data.email.toLowerCase().trim(),
      phone: data.phone,
      lifetime_value_cents: 0,
      order_count: 0,
    })
    .select()
    .single()

  if (error) {
    if (error.code === '23505') {
      // Unique constraint violation
      throw new Error('This email already exists')
    }
    throw error
  }

  return {
    ...customer,
    phone: customer.phone || null,
    last_product_title: null,
    has_active_subscription: false,
  }
}

// ============================================================================
// GET USER PRODUCTS (for filter dropdown)
// ============================================================================

// Re-export from income.ts to avoid duplication
// But keep here for explicit API - income.ts already has this
import { getUserProducts } from './income'
export { getUserProducts }
