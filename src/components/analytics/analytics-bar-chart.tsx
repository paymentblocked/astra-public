'use client'

import { Bar, BarChart, XAxis, YAxis, Tooltip } from 'recharts'

import { ChartContainer, type ChartConfig } from '@/components/ui/chart'
import type { TimeSeriesPoint, TimeSeriesMetric } from '@/lib/queries/analytics'

type Props = {
  data: TimeSeriesPoint[]
  metric: TimeSeriesMetric
  dateRange: string
}

const metricLabels: Record<TimeSeriesMetric, string> = {
  visits: 'Store Visits',
  revenue: 'Revenue',
  leads: 'Leads',
}

function formatDateLabel(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00')
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function formatTooltipValue(value: number, metric: TimeSeriesMetric): string {
  if (metric === 'revenue') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value)
  }
  return new Intl.NumberFormat('en-US').format(value)
}

/**
 * Fill in every date in the selected range so all days appear on the X-axis.
 * Days with no data get a value of 0; existing data points are merged in.
 */
function fillDateRange(data: TimeSeriesPoint[], dateRange: string): TimeSeriesPoint[] {
  const now = new Date()
  const daysMap: Record<string, number> = { '7d': 7, '14d': 14, '30d': 30, all: 30 }
  const days = daysMap[dateRange] || 30

  // Build a lookup from existing data
  const dataMap = new Map<string, number>()
  data.forEach((point) => {
    dataMap.set(point.date, point.value)
  })

  // Generate every day in the range
  const points: TimeSeriesPoint[] = []
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
    const key = date.toISOString().split('T')[0]
    points.push({ date: key, value: dataMap.get(key) ?? 0 })
  }
  return points
}

// Custom rounded bar shape
function RoundedBar(props: Record<string, unknown>) {
  const { x, y, width, height, fill } = props as {
    x: number
    y: number
    width: number
    height: number
    fill: string
  }
  if (!height || height <= 0) return null
  const radius = Math.min(6, width / 2)

  return (
    <path
      d={`
        M ${x},${y + height}
        L ${x},${y + radius}
        Q ${x},${y} ${x + radius},${y}
        L ${x + width - radius},${y}
        Q ${x + width},${y} ${x + width},${y + radius}
        L ${x + width},${y + height}
        Z
      `}
      fill={fill}
    />
  )
}

// Custom tooltip matching the clean design
function CustomTooltip({
  active,
  payload,
  metric,
}: {
  active?: boolean
  payload?: Array<{ payload: TimeSeriesPoint; value: number }>
  label?: string
  metric: TimeSeriesMetric
}) {
  if (!active || !payload?.length) return null
  const point = payload[0]

  return (
    <div className="rounded-lg border border-gray-200 bg-white px-3 py-2 shadow-md">
      <p className="text-xs text-gray-500">{formatDateLabel(point.payload.date)}</p>
      <p className="text-sm font-semibold text-black">
        {formatTooltipValue(point.value, metric)}
      </p>
    </div>
  )
}

export function AnalyticsBarChart({ data, metric, dateRange }: Props) {
  const chartConfig = {
    value: {
      label: metricLabels[metric],
      color: '#0a0a0a',
    },
  } satisfies ChartConfig

  // Always fill the full date range so every day shows on the X-axis
  const chartData = fillDateRange(data, dateRange)

  // Show every label for 7d, every other for 14d/30d
  const tickInterval = dateRange === '7d' ? 0 : 1

  return (
    <ChartContainer config={chartConfig} className="h-[350px] w-full">
      <BarChart
        data={chartData}
        accessibilityLayer
        margin={{ top: 10, right: 20, left: 10, bottom: 10 }}
        barCategoryGap="40%"
      >
        <XAxis
          dataKey="date"
          tickLine={false}
          tickMargin={16}
          axisLine={false}
          tickFormatter={(value) => formatDateLabel(value)}
          tick={{ fill: '#9ca3af', fontSize: 12 }}
          interval={tickInterval}
        />
        <YAxis hide domain={[0, 'auto']} />
        <Tooltip
          content={<CustomTooltip metric={metric} />}
          cursor={{ fill: 'transparent' }}
        />
        <Bar
          dataKey="value"
          fill="#0a0a0a"
          shape={<RoundedBar />}
          maxBarSize={48}
        />
      </BarChart>
    </ChartContainer>
  )
}
