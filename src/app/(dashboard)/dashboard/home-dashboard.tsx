'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { HomeKpiSection } from '@/components/home/home-kpi-section'
import { HomeChart } from '@/components/home/home-chart'
import type { StoreAnalyticsWithChange, DateRange, TimeSeriesPoint, TimeSeriesMetric } from '@/lib/queries/analytics'

type Props = {
  analyticsData: StoreAnalyticsWithChange
  timeSeries: Record<'visits' | 'revenue' | 'leads', TimeSeriesPoint[]>
  initialDateRange: DateRange
  initialCustomDays?: number
  username: string
}

const dateRangeOptions: { value: DateRange; label: string }[] = [
  { value: '7d', label: 'Last 7 Days' },
  { value: '14d', label: 'Last 14 Days' },
  { value: '30d', label: 'Last 30 Days' },
]

export function HomeDashboard({ analyticsData, timeSeries, initialDateRange, initialCustomDays, username }: Props) {
  const [selectedMetric, setSelectedMetric] = useState<TimeSeriesMetric>('visits')
  const [customModalOpen, setCustomModalOpen] = useState(false)
  const [customDays, setCustomDays] = useState(initialCustomDays || 7)
  const [activeRange, setActiveRange] = useState<DateRange>(initialDateRange)
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function handleDateRangeChange(range: DateRange) {
    if (range === 'custom') {
      setCustomModalOpen(true)
    } else {
      setActiveRange(range)
      window.history.replaceState(null, '', `/dashboard?range=${range}`)
      startTransition(() => {
        router.refresh()
      })
    }
  }

  function handleCustomRangeApply() {
    setCustomModalOpen(false)
    setActiveRange('custom')
    window.history.replaceState(null, '', `/dashboard?range=custom&days=${customDays}`)
    startTransition(() => {
      router.refresh()
    })
  }

  const currentTimeSeries = timeSeries[selectedMetric]

  // Format username for greeting
  const formattedName = username.charAt(0).toUpperCase() + username.slice(1)

  return (
    <div className="p-6 md:p-8 space-y-6 bg-white min-h-[calc(100vh-64px)]">
      {/* Page heading */}
      <h1 className="text-2xl md:text-3xl font-bold text-black">
        {formattedName}, here are your store numbers
      </h1>

      {/* Date range pill buttons */}
      <div className="flex flex-wrap gap-2">
        {dateRangeOptions.map((option) => (
          <button
            key={option.value}
            onClick={() => handleDateRangeChange(option.value)}
            className={cn(
              'px-4 py-2 text-sm font-medium rounded-full transition-all active:scale-95 cursor-pointer',
              activeRange === option.value
                ? 'bg-black text-white'
                : 'bg-white text-black hover:bg-gray-50 border border-gray-200'
            )}
          >
            {option.label}
          </button>
        ))}
        {/* Custom Range pill */}
        <button
          onClick={() => handleDateRangeChange('custom')}
          className={cn(
            'px-4 py-2 text-sm font-medium rounded-full transition-all active:scale-95 cursor-pointer',
            activeRange === 'custom'
              ? 'bg-black text-white'
              : 'bg-white text-black hover:bg-gray-50 border border-gray-200'
          )}
        >
          Custom Range
        </button>
      </div>

      {/* Custom Date Range Modal */}
      <Dialog open={customModalOpen} onOpenChange={setCustomModalOpen}>
        <DialogContent className="sm:max-w-[360px]">
          <DialogHeader>
            <DialogTitle>Custom Date Range</DialogTitle>
            <DialogDescription>
              Select a custom date range between 7 and 30 days.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <label htmlFor="custom-days" className="text-sm font-medium">
              Number of days
            </label>
            <div className="flex items-center gap-4 mt-2">
              <input
                id="custom-days"
                type="range"
                min={7}
                max={30}
                value={customDays}
                onChange={(e) => setCustomDays(parseInt(e.target.value, 10))}
                className="flex-1"
              />
              <span className="w-12 text-sm font-medium text-center">{customDays}</span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>7 days</span>
              <span>30 days</span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCustomModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCustomRangeApply}>
              Apply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* KPI Cards - flat, no wrapper card */}
      <div className={isPending ? 'opacity-50 pointer-events-none transition-opacity' : 'transition-opacity'}>
        <HomeKpiSection
          data={analyticsData}
          selectedMetric={selectedMetric}
          onMetricChange={setSelectedMetric}
        />
      </div>

      {/* Chart */}
      <div className={isPending ? 'opacity-50 pointer-events-none transition-opacity' : 'transition-opacity'}>
        <HomeChart
          data={currentTimeSeries}
          metric={selectedMetric}
          dateRange={initialDateRange}
          customDays={initialCustomDays}
        />
      </div>
    </div>
  )
}
