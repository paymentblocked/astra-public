'use client'

import { ChevronLeft, ChevronRight, DollarSign } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import type { Order } from '@/lib/queries/income'

type Props = {
  orders: Order[]
  total: number
  page: number
  pageSize: number
  onPageChange: (page: number) => void
}

function formatDate(dateString: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(dateString))
}

function formatCurrency(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}

export function OrdersTable({
  orders,
  total,
  page,
  pageSize,
  onPageChange,
}: Props) {
  const totalPages = Math.ceil(total / pageSize)
  const startItem = (page - 1) * pageSize + 1
  const endItem = Math.min(page * pageSize, total)

  const handleRowClick = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email)
      toast.success('Email copied')
    } catch {
      toast.error('Failed to copy email')
    }
  }

  // Table header row - always visible
  const tableHeader = (
    <div className="grid grid-cols-4 border-b border-gray-200 pb-3">
      <span className="text-sm font-medium text-gray-500">Date</span>
      <span className="text-sm font-medium text-gray-500">Email</span>
      <span className="text-sm font-medium text-gray-500">Product</span>
      <span className="text-sm font-medium text-gray-500 text-right">Amount</span>
    </div>
  )

  if (orders.length === 0) {
    return (
      <div>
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
          <p className="text-lg font-bold text-black">No orders found</p>
          <p className="text-sm text-gray-500 mt-1">Try a different filter.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="pb-3 text-left font-medium text-gray-500 whitespace-nowrap">
                Date
              </th>
              <th className="pb-3 text-left font-medium text-gray-500 whitespace-nowrap">
                Email
              </th>
              <th className="pb-3 text-left font-medium text-gray-500 whitespace-nowrap">
                Product
              </th>
              <th className="pb-3 text-right font-medium text-gray-500 whitespace-nowrap">
                Amount
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {orders.map((order) => (
              <tr
                key={order.id}
                onClick={() => handleRowClick(order.buyer_email)}
                className="hover:bg-gray-50 cursor-pointer transition-colors"
              >
                <td className="py-3 whitespace-nowrap text-black">
                  {formatDate(order.created_at)}
                </td>
                <td className="py-3 whitespace-nowrap max-w-[200px] truncate text-black">
                  {order.buyer_email}
                </td>
                <td className="py-3 whitespace-nowrap max-w-[200px] truncate text-black">
                  {order.product_title}
                </td>
                <td className="py-3 text-right whitespace-nowrap font-medium text-black">
                  {formatCurrency(order.amount_cents)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-gray-500">
            Showing {startItem}-{endItem} of {total}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1}
              className="rounded-full border-gray-200 text-gray-500"
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages}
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
