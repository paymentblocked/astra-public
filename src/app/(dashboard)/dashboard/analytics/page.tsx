import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'
import { DashboardTopbar } from '@/components/dashboard/dashboard-topbar'
import {
  getStoreAnalyticsWithChange,
  getTrafficSourceCounts,
  getProductFunnelData,
  getTimeSeriesData,
} from '@/lib/queries/analytics'
import { AnalyticsMetricsSection } from '@/components/analytics/analytics-metrics-section'
import { TrafficSourcesChart } from '@/components/analytics/traffic-sources-chart'
import { ProductFunnel } from '@/components/analytics/product-funnel'
import { ProductPerformanceTable } from '@/components/analytics/product-performance-table'
import { AnalyticsPageClient } from './client'

type DateRange = '7d' | '14d' | '30d' | 'all'

const validRanges: DateRange[] = ['7d', '14d', '30d', 'all']

function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

function formatCurrency(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}

type Props = {
  searchParams: Promise<{ range?: string }>
}

export default async function AnalyticsPage({ searchParams }: Props) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('username')
    .eq('id', user.id)
    .single()

  // Parse and validate date range
  const params = await searchParams
  const rangeParam = params.range
  const dateRange: DateRange = validRanges.includes(rangeParam as DateRange)
    ? (rangeParam as DateRange)
    : '7d'

  // Map analytics page range to time series range
  const timeSeriesRange = dateRange === 'all' ? '30d' : dateRange as '7d' | '14d' | '30d'

  // Fetch analytics data in parallel
  const [analytics, trafficSources, funnelData, visitsTimeSeries, revenueTimeSeries, leadsTimeSeries] = await Promise.all([
    getStoreAnalyticsWithChange(user.id, dateRange),
    getTrafficSourceCounts(user.id, dateRange),
    getProductFunnelData(user.id, dateRange),
    getTimeSeriesData(user.id, timeSeriesRange, 'visits'),
    getTimeSeriesData(user.id, timeSeriesRange, 'revenue'),
    getTimeSeriesData(user.id, timeSeriesRange, 'leads'),
  ])

  const timeSeriesMap = {
    visits: visitsTimeSeries,
    revenue: revenueTimeSeries,
    leads: leadsTimeSeries,
  }

  // Transform traffic sources: 6 categories to 3 display categories
  const trafficData = {
    direct: trafficSources.direct,
    social: trafficSources.instagram + trafficSources.tiktok + trafficSources.twitter,
    referral: trafficSources.google + trafficSources.other,
  }

  return (
    <>
      <DashboardTopbar pageTitle="Analytics" username={profile?.username || ''} />
      <div className="p-6 md:p-8 space-y-6">
        {/* Date range pills + data sections wrapped for pending state */}
        <AnalyticsPageClient currentRange={dateRange}>
          {/* Main metrics card with bar chart */}
          <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6 space-y-8">
            <AnalyticsMetricsSection
              kpiItems={[
                { metric: 'visits', title: 'Store Visits', value: formatNumber(analytics.totalVisits), icon: 'eye' },
                { metric: 'revenue', title: 'Total Revenue', value: formatCurrency(analytics.totalRevenueCents), icon: 'dollar' },
                { metric: 'leads', title: 'Leads', value: formatNumber(analytics.totalLeads), icon: 'users' },
              ]}
              timeSeriesMap={timeSeriesMap}
              dateRange={dateRange}
            />
          </div>

          {/* Traffic sources and product funnel */}
          <div className="grid gap-6 lg:grid-cols-2">
            <TrafficSourcesChart data={trafficData} />
            <ProductFunnel data={funnelData} />
          </div>

          {/* Product performance table */}
          <ProductPerformanceTable data={funnelData} />
        </AnalyticsPageClient>
      </div>
    </>
  )
}
