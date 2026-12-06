import { redirect } from 'next/navigation'

import { CustomersPageClient } from '@/components/customers/customers-page-client'
import { DashboardTopbar } from '@/components/dashboard/dashboard-topbar'
import {
  createCustomer,
  getCustomers,
  getUserProducts,
  type CustomerFilters,
  type CustomersResult,
} from '@/lib/queries/customers'
import { createClient } from '@/lib/supabase/server'

export default async function CustomersPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('username')
    .eq('id', user.id)
    .single()

  // Fetch initial data in parallel
  const [customersResult, products] = await Promise.all([
    getCustomers(user.id, {}, 1, 25),
    getUserProducts(user.id),
  ])

  // Server action for fetching customers with filters
  async function getCustomersAction(
    filters: CustomerFilters,
    page: number
  ): Promise<CustomersResult> {
    'use server'
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return { customers: [], total: 0, page: 1, pageSize: 25 }
    }
    return getCustomers(user.id, filters, page, 25)
  }

  // Server action for adding a new customer
  async function addCustomerAction(
    data: { name: string; email: string; phone: string }
  ): Promise<void> {
    'use server'
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      throw new Error('Not authenticated')
    }
    await createCustomer(user.id, data)
  }

  return (
    <>
      <DashboardTopbar
        pageTitle="Customers"
        username={profile?.username || ''}
      />
      <div className="p-6 space-y-6">
        <CustomersPageClient
          initialCustomers={customersResult.customers}
          initialTotal={customersResult.total}
          products={products}
          getCustomersAction={getCustomersAction}
          addCustomerAction={addCustomerAction}
        />
      </div>
    </>
  )
}
