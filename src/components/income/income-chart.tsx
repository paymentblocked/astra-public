'use client'

import { Area, AreaChart, XAxis, CartesianGrid } from 'recharts'

import { ChartContainer, type ChartConfig } from '@/components/ui/chart'

/**
 * Generate placeholder date labels for the income chart x-axis.
 * Shows ~30 days worth of dates ending today.
 */
function generatePlaceholderData(): { date: string; value: number }[] {
  const now = new Date()
  const points: { date: string; value: number }[] = []
  for (let i = 29; i >= 0; i--) {
    const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
    points.push({ date: date.toISOString().split('T')[0], value: 0 })
  }
  return points
}

function formatDateLabel(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', { month: 'short', day: '2-digit' })
}

const chartConfig = {
  value: {
    label: 'Revenue',
    color: '#000000',
  },
} satisfies ChartConfig

export function IncomeChart() {
  const chartData = generatePlaceholderData()

  return (
    <ChartContainer config={chartConfig} className="h-[180px] w-full">
      <AreaChart data={chartData} accessibilityLayer margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
        <defs>
          <linearGradient id="incomeColorValue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#000000" stopOpacity={0.05} />
            <stop offset="95%" stopColor="#000000" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
        <XAxis
          dataKey="date"
          tickLine={false}
          tickMargin={8}
          axisLine={false}
          tickFormatter={(value) => formatDateLabel(value)}
          tick={{ fill: '#9ca3af', fontSize: 11 }}
          interval="preserveStartEnd"
        />
        <Area
          type="monotone"
          dataKey="value"
          stroke="#000000"
          strokeWidth={2}
          fill="url(#incomeColorValue)"
        />
      </AreaChart>
    </ChartContainer>
  )
}
