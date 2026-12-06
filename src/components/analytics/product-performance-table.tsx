'use client'

import { useState, useMemo } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, DollarSign } from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { ProductFunnelItem } from '@/lib/queries/analytics'

type SortColumn = 'views' | 'purchases' | 'conversion' | 'revenue'
type SortDirection = 'asc' | 'desc'

type Props = {
  data: ProductFunnelItem[]
}

function formatCurrency(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

function formatConversion(purchases: number, views: number): string {
  if (views === 0) return '--'
  return `${((purchases / views) * 100).toFixed(1)}%`
}

function getConversionValue(purchases: number, views: number): number {
  if (views === 0) return 0
  return (purchases / views) * 100
}

const PAGE_SIZE = 10

export function ProductPerformanceTable({ data }: Props) {
  const [sort, setSort] = useState<{ column: SortColumn; direction: SortDirection }>({
    column: 'revenue',
    direction: 'desc',
  })
  const [currentPage, setCurrentPage] = useState(1)

  const sortedData = useMemo(() => {
    const sorted = [...data].sort((a, b) => {
      let aValue: number
      let bValue: number

      switch (sort.column) {
        case 'views':
          aValue = a.views
          bValue = b.views
          break
        case 'purchases':
          aValue = a.purchases
          bValue = b.purchases
          break
        case 'conversion':
          aValue = getConversionValue(a.purchases, a.views)
          bValue = getConversionValue(b.purchases, b.views)
          break
        case 'revenue':
          aValue = a.revenueCents
          bValue = b.revenueCents
          break
      }

      return sort.direction === 'asc' ? aValue - bValue : bValue - aValue
    })

    return sorted
  }, [data, sort])

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return sortedData.slice(start, start + PAGE_SIZE)
  }, [sortedData, currentPage])

  const totalPages = Math.ceil(data.length / PAGE_SIZE)

  const handleSort = (column: SortColumn) => {
    setSort((prev) => ({
      column,
      direction: prev.column === column && prev.direction === 'desc' ? 'asc' : 'desc',
    }))
    setCurrentPage(1)
  }

  const SortIcon = ({ column }: { column: SortColumn }) => {
    if (sort.column !== column) {
      return <ChevronDown className="h-4 w-4 opacity-30" />
    }
    return sort.direction === 'asc' ? (
      <ChevronUp className="h-4 w-4" />
    ) : (
      <ChevronDown className="h-4 w-4" />
    )
  }

  // Table header row
  const tableHeader = (
    <div className="grid grid-cols-5 border-b border-gray-200 pb-3 px-6">
      <span className="text-sm font-medium text-gray-500">Product</span>
      <span className="text-sm font-medium text-gray-500 text-center">Views</span>
      <span className="text-sm font-medium text-gray-500 text-center">Orders</span>
      <span className="text-sm font-medium text-gray-500 text-center">{"Conversion %"}</span>
      <span className="text-sm font-medium text-gray-500 text-right">Revenue</span>
    </div>
  )

  if (data.length === 0) {
    return (
      <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white py-6">
        {tableHeader}
        <div className="py-16 flex flex-col items-center justify-center">
          {/* Empty-state illustration */}
          <div className="relative mb-6">
            <div className="w-20 h-20 rounded-full bg-gray-200 flex items-center justify-center">
              <div className="flex gap-2">
                <div className="w-3 h-3 rounded-full bg-white" />
                <div className="w-3 h-3 rounded-full bg-white" />
              </div>
            </div>
            <div className="absolute -top-2 right-0 w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center">
              <DollarSign className="size-3 text-gray-400" />
            </div>
          </div>
          <p className="text-lg font-bold text-black">Nothing to report yet</p>
          <p className="text-sm text-gray-500 mt-1">
            Numbers appear after your first visit or sale.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="px-6 py-4 text-left font-medium text-gray-500 whitespace-nowrap">
                Product
              </th>
              <th
                className="px-6 py-4 text-center font-medium text-gray-500 whitespace-nowrap cursor-pointer hover:text-black transition-colors select-none"
                onClick={() => handleSort('views')}
              >
                <span className="inline-flex items-center gap-1 justify-center">
                  Views
                  <SortIcon column="views" />
                </span>
              </th>
              <th
                className="px-6 py-4 text-center font-medium text-gray-500 whitespace-nowrap cursor-pointer hover:text-black transition-colors select-none"
                onClick={() => handleSort('purchases')}
              >
                <span className="inline-flex items-center gap-1 justify-center">
                  Orders
                  <SortIcon column="purchases" />
                </span>
              </th>
              <th
                className="px-6 py-4 text-center font-medium text-gray-500 whitespace-nowrap cursor-pointer hover:text-black transition-colors select-none"
                onClick={() => handleSort('conversion')}
              >
                <span className="inline-flex items-center gap-1 justify-center">
                  {"Conversion %"}
                  <SortIcon column="conversion" />
                </span>
              </th>
              <th
                className="px-6 py-4 text-right font-medium text-gray-500 whitespace-nowrap cursor-pointer hover:text-black transition-colors select-none"
                onClick={() => handleSort('revenue')}
              >
                <span className="inline-flex items-center gap-1 justify-end">
                  Revenue
                  <SortIcon column="revenue" />
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {paginatedData.map((item) => (
              <tr key={item.productId} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4 font-medium text-black max-w-[250px] truncate">
                  {item.productTitle}
                </td>
                <td className="px-6 py-4 text-center tabular-nums text-black">
                  {formatNumber(item.views)}
                </td>
                <td className="px-6 py-4 text-center tabular-nums text-black">
                  {formatNumber(item.purchases)}
                </td>
                <td className="px-6 py-4 text-center tabular-nums text-black">
                  {formatConversion(item.purchases, item.views)}
                </td>
                <td className="px-6 py-4 text-right tabular-nums font-medium text-black">
                  {formatCurrency(item.revenueCents)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200">
          <p className="text-sm text-gray-500">
            Showing {(currentPage - 1) * PAGE_SIZE + 1}-
            {Math.min(currentPage * PAGE_SIZE, data.length)} of {data.length}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => p - 1)}
              disabled={currentPage <= 1}
              className="rounded-full border-gray-200 text-gray-500"
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => p + 1)}
              disabled={currentPage >= totalPages}
              className="rounded-full border-gray-200 text-gray-500"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
