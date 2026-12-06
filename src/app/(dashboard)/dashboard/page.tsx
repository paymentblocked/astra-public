import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'
import { checkStripeConnectStatus } from '@/lib/actions/stripe-connect'
import { DashboardTopbar } from '@/components/dashboard/dashboard-topbar'
import { OnboardingChecklist } from '@/components/checklist/onboarding-checklist'
import type { ChecklistState } from '@/lib/actions/checklist'
import { getStoreAnalyticsWithChange, getTimeSeriesData } from '@/lib/queries/analytics'
import type { DateRange, TimeSeriesPoint } from '@/lib/queries/analytics'
import { HomeDashboard } from './home-dashboard'

type DashboardPageProps = {
  searchParams: Promise<{ stripe_connect?: string; range?: string; days?: string }>
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  // Next.js 15 async searchParams
  const params = await searchParams

  // Check if returning from Stripe Connect onboarding
  if (params?.stripe_connect === 'complete') {
    await checkStripeConnectStatus()
    // Redirect to clean URL (remove query param)
    redirect('/dashboard')
  }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // Fetch profile with onboarding and checklist data
  const { data: profile } = await supabase
    .from('users')
    .select('username, onboarding_completed_at, checklist_state, avatar_url')
    .eq('id', user.id)
    .single()

  // Check if onboarding is incomplete - show checklist
  if (!profile?.onboarding_completed_at) {
    // Count products for checklist state
    const { count: productCount } = await supabase
      .from('products')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)

    // Build checklist state from query results
    const dbState = (profile?.checklist_state as ChecklistState) || {}
    const checklistState: ChecklistState = {
      profile_picture: !!profile?.avatar_url,
      social_links: dbState.social_links ?? false,
      stripe_connect: dbState.stripe_connect ?? 'pending',
      first_product: (productCount ?? 0) > 0,
    }

    return (
      <>
        <DashboardTopbar pageTitle="Home" username={profile?.username || ''} />
        <div className="p-6 md:p-8 bg-[#f8fafc] min-h-[calc(100vh-64px)]">
          <OnboardingChecklist
            initialState={checklistState}
            userId={user.id}
            initialAvatarUrl={profile?.avatar_url}
            username={profile?.username || 'there'}
          />
        </div>
      </>
    )
  }

  // Onboarding complete - show KPI dashboard
  const dateRange = (params.range as DateRange) || '7d'
  const customDays = params.days ? parseInt(params.days, 10) : undefined

  // Fetch analytics data and time series in parallel
  const [analyticsData, visitsTimeSeries, revenueTimeSeries, leadsTimeSeries] = await Promise.all([
    getStoreAnalyticsWithChange(user.id, dateRange, customDays),
    getTimeSeriesData(user.id, dateRange, 'visits', customDays),
    getTimeSeriesData(user.id, dateRange, 'revenue', customDays),
    getTimeSeriesData(user.id, dateRange, 'leads', customDays),
  ])

  const timeSeries: Record<'visits' | 'revenue' | 'leads', TimeSeriesPoint[]> = {
    visits: visitsTimeSeries,
    revenue: revenueTimeSeries,
    leads: leadsTimeSeries,
  }

  return (
    <>
      <DashboardTopbar pageTitle="Home" username={profile?.username || ''} />
      <HomeDashboard
        analyticsData={analyticsData}
        timeSeries={timeSeries}
        initialDateRange={dateRange}
        initialCustomDays={customDays}
        username={profile?.username || ''}
      />
    </>
  )
}
