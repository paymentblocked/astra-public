// ============================================================================
// CLIENT-SAFE CUSTOMER UTILITIES
// ============================================================================
// This file contains customer-related types and pure functions that can be
// safely imported by client components. It has no server-side dependencies
// (no supabaseAdmin, no 'use server', etc.).

/**
 * Customer type for display in components.
 */
export type Customer = {
  id: string
  email: string
  name: string | null
  phone: string | null
  lifetime_value_cents: number
  order_count: number
  created_at: string
  last_product_title: string | null
  has_active_subscription: boolean
}

/**
 * Auto-tags that can be applied to customers.
 */
export type CustomerTag = 'Repeat buyer' | 'High spender' | 'New customer' | 'Subscribed'

/**
 * Product option for filter dropdowns.
 */
export type ProductOption = {
  id: string
  title: string
}

/**
 * Filters for customer queries.
 */
export type CustomerFilters = {
  search?: string
  productId?: string
  dateRange?: '7d' | '30d' | '90d' | 'all'
  tag?: CustomerTag
}

/**
 * Result shape for paginated customer queries.
 */
export type CustomersResult = {
  customers: Customer[]
  total: number
  page: number
  pageSize: number
}

/**
 * Derive auto-tags from customer data.
 * Tag thresholds:
 * - "New customer": created_at within last 30 days AND order_count <= 1
 * - "Repeat buyer": order_count >= 2
 * - "High spender": lifetime_value_cents >= 10000 ($100+)
 * - "Subscribed": has_active_subscription === true (placeholder for future)
 *
 * This is a pure function with no server dependencies, safe for client use.
 */
export function deriveCustomerTags(customer: Customer): CustomerTag[] {
  const tags: CustomerTag[] = []

  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  const isNew = new Date(customer.created_at) > thirtyDaysAgo && customer.order_count <= 1

  if (isNew) {
    tags.push('New customer')
  }
  if (customer.order_count >= 2) {
    tags.push('Repeat buyer')
  }
  if (customer.lifetime_value_cents >= 10000) {
    tags.push('High spender')
  }
  if (customer.has_active_subscription) {
    tags.push('Subscribed')
  }

  return tags
}
