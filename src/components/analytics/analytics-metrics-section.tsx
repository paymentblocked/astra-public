'use client'

import { useState } from 'react'

import { KpiCards, type KpiMetric } from '@/components/analytics/kpi-card'
import { AnalyticsBarChart } from '@/components/analytics/analytics-bar-chart'
import type { TimeSeriesPoint, TimeSeriesMetric } from '@/lib/queries/analytics'

type KpiItem = {
  metric: KpiMetric
  title: string
  value: string
  icon: 'eye' | 'dollar' | 'users'
}

type Props = {
  kpiItems: KpiItem[]
  timeSeriesMap: Record<TimeSeriesMetric, TimeSeriesPoint[]>
  dateRange: string
}

export function AnalyticsMetricsSection({ kpiItems, timeSeriesMap, dateRange }: Props) {
  const [selectedMetric, setSelectedMetric] = useState<KpiMetric>('visits')

  return (
    <>
      <KpiCards
        items={kpiItems}
        selected={selectedMetric}
        onSelect={setSelectedMetric}
      />
      <AnalyticsBarChart
        data={timeSeriesMap[selectedMetric]}
        metric={selectedMetric}
        dateRange={dateRange}
      />
    </>
  )
}
