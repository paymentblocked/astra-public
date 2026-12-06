'use client'

import { ArrowDown } from 'lucide-react'

type Props = {
  data: Array<{ productTitle: string; views: number; purchases: number }>
}

export function ProductFunnel({ data }: Props) {
  const totalViews = data.reduce((sum, item) => sum + item.views, 0)
  const totalPurchases = data.reduce((sum, item) => sum + item.purchases, 0)
  const conversionRate =
    totalViews > 0 ? Math.round((totalPurchases / totalViews) * 100) : 0

  if (totalViews === 0) {
    return (
      <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6 h-full flex flex-col">
        <h3 className="text-base font-bold text-black">Views by product</h3>
        <div className="flex-1 flex items-end pb-4">
          <p className="text-sm text-gray-400">No data available</p>
        </div>
      </div>
    )
  }

  const purchaseBarWidth = totalViews > 0
    ? Math.max(20, Math.round((totalPurchases / totalViews) * 100))
    : 20

  return (
    <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6 h-full">
      <h3 className="text-base font-bold text-black mb-6">Views by product</h3>
      <div className="flex flex-col items-center space-y-3">
        <div className="w-full">
          <div className="flex items-center justify-between text-sm mb-1.5">
            <span className="font-medium text-black">Views</span>
            <span className="text-gray-500">{totalViews.toLocaleString()}</span>
          </div>
          <div className="h-12 w-full rounded-md bg-gray-800 flex items-center justify-center">
            <span className="text-sm font-medium text-white">100%</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-gray-400">
          <ArrowDown className="size-5" />
          <span className="text-sm font-medium">{conversionRate}% conversion</span>
          <ArrowDown className="size-5" />
        </div>

        <div className="w-full">
          <div className="flex items-center justify-between text-sm mb-1.5">
            <span className="font-medium text-black">Purchases</span>
            <span className="text-gray-500">{totalPurchases.toLocaleString()}</span>
          </div>
          <div className="flex justify-center">
            <div
              className="h-12 rounded-md bg-gray-600 flex items-center justify-center transition-all duration-300"
              style={{ width: `${purchaseBarWidth}%` }}
            >
              {conversionRate > 0 && (
                <span className="text-sm font-medium text-white">{conversionRate}%</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
