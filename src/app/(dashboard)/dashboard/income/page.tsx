import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'
import { DashboardTopbar } from '@/components/dashboard/dashboard-topbar'
import {
  getRevenueSummary,
  getOrders,
  getUserProducts,
  type OrderFilters,
  type OrdersResult,
} from '@/lib/queries/income'
import { RevenueCard } from '@/components/income/revenue-card'
import { CashOutButton } from '@/components/income/cash-out-button'
import { IncomePageClient } from '@/components/income/income-page-client'
import { IncomeChart } from '@/components/income/income-chart'

export default async function IncomePage() {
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
  const [revenue, ordersResult, products] = await Promise.all([
    getRevenueSummary(user.id),
    getOrders(user.id, {}, 1, 20),
    getUserProducts(user.id),
  ])

  // Server action for fetching orders with filters
  async function getOrdersAction(
    filters: OrderFilters,
    page: number
  ): Promise<OrdersResult> {
    'use server'
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return { orders: [], total: 0, page: 1, pageSize: 20 }
    }
    return getOrders(user.id, filters, page, 20)
  }

  return (
    <>
      <DashboardTopbar pageTitle="Income" username={profile?.username || ''} />
      <div className="p-6 md:p-8 space-y-6">
        {/* Top section: total revenue on the left, payout card on the right */}
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left: Total Revenue + Chart */}
          <div className="flex-1 space-y-4">
            <RevenueCard
              title="Total Revenue"
              amount={revenue.totalRevenueCents}
              variant="hero"
            />
            <IncomeChart />
          </div>

          {/* Right: payout card */}
          <div className="lg:w-[340px] shrink-0">
            <RevenueCard
              title="Ready to pay out"
              amount={revenue.availableForCashoutCents}
              secondaryTitle="On the way"
              secondaryAmount={revenue.availableSoonCents}
              action={<CashOutButton />}
              variant="cashout"
            />
          </div>
        </div>

        {/* Orders section - client interactive */}
        <IncomePageClient
          initialOrders={ordersResult.orders}
          initialTotal={ordersResult.total}
          products={products}
          getOrdersAction={getOrdersAction}
        />
      </div>
    </>
  )
}
