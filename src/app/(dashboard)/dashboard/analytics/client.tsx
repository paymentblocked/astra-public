'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

import { DateRangeSelector } from '@/components/analytics/date-range-selector'

type DateRange = '7d' | '14d' | '30d' | 'all'

type Props = {
  currentRange: DateRange
  children: React.ReactNode
}

export function AnalyticsPageClient({ currentRange, children }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [activeRange, setActiveRange] = useState<DateRange>(currentRange)

  const handleRangeChange = (value: DateRange) => {
    setActiveRange(value)
    window.history.replaceState(null, '', `/dashboard/analytics?range=${value}`)
    startTransition(() => {
      router.refresh()
    })
  }

  return (
    <div className="space-y-6">
      <DateRangeSelector value={activeRange} onChange={handleRangeChange} />
      <div className={isPending ? 'opacity-50 pointer-events-none transition-opacity space-y-6' : 'transition-opacity space-y-6'}>
        {children}
      </div>
    </div>
  )
}
