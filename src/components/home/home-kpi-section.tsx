'use client'

import { Eye, DollarSign, Users, TrendingUp } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import { cn } from '@/lib/utils'
import type { StoreAnalyticsWithChange, TimeSeriesMetric } from '@/lib/queries/analytics'

type Props = {
  data: StoreAnalyticsWithChange
  selectedMetric: TimeSeriesMetric
  onMetricChange: (metric: TimeSeriesMetric) => void
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

function formatCurrency(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(cents / 100)
}

export function HomeKpiSection({ data, selectedMetric, onMetricChange }: Props) {
  const metrics: { key: TimeSeriesMetric; title: string; value: string; change: number | null; icon: LucideIcon }[] = [
    { key: 'visits', title: 'Store Visits', value: formatNumber(data.totalVisits), change: data.totalVisitsChange, icon: Eye },
    { key: 'revenue', title: 'Total Revenue', value: formatCurrency(data.totalRevenueCents), change: data.totalRevenueChange, icon: DollarSign },
    { key: 'leads', title: 'Leads', value: formatNumber(data.totalLeads), change: data.totalLeadsChange, icon: Users },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {metrics.map((metric) => {
        const isSelected = selectedMetric === metric.key
        const changeValue = metric.change ?? 0
        const Icon = metric.icon

        return (
          <button
            key={metric.key}
            onClick={() => onMetricChange(metric.key)}
            className={cn(
              'text-left transition-all rounded-xl bg-white shadow-[0_1px_4px_rgba(0,0,0,0.08)] p-5 relative overflow-hidden cursor-pointer active:scale-[0.98]',
              isSelected && 'shadow-[inset_4px_0_0_0_#000,0_1px_4px_rgba(0,0,0,0.08)]'
            )}
          >
            {/* Header with icon and title */}
            <div className="flex items-center gap-2 mb-3">
              <Icon className="size-4 text-gray-500" strokeWidth={1.5} />
              <span className="text-sm font-medium text-gray-500">{metric.title}</span>
            </div>
            
            {/* Value and change */}
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-black">
                {metric.value}
              </span>
              <span className="inline-flex items-center gap-1 text-sm text-gray-500">
                <TrendingUp className="size-3.5" />
                {changeValue}%
              </span>
            </div>
          </button>
        )
      })}
    </div>
  )
}
