'use client'

import { useCallback, useState, useTransition } from 'react'

import { CsvExportButton } from '@/components/income/csv-export-button'
import { OrderFilters } from '@/components/income/order-filters'
import { OrdersTable } from '@/components/income/orders-table'
import type {
  Order,
  OrderFilters as Filters,
  OrdersResult,
  ProductOption,
} from '@/lib/queries/income'

type Props = {
  initialOrders: Order[]
  initialTotal: number
  products: ProductOption[]
  getOrdersAction: (
    filters: Filters,
    page: number
  ) => Promise<OrdersResult>
}

export function IncomePageClient({
  initialOrders,
  initialTotal,
  products,
  getOrdersAction,
}: Props) {
  const [orders, setOrders] = useState<Order[]>(initialOrders)
  const [total, setTotal] = useState(initialTotal)
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState<Filters>({})
  const [isPending, startTransition] = useTransition()

  const pageSize = 20

  const fetchOrders = useCallback(
    (newFilters: Filters, newPage: number) => {
      startTransition(async () => {
        const result = await getOrdersAction(newFilters, newPage)
        setOrders(result.orders)
        setTotal(result.total)
        setPage(result.page)
      })
    },
    [getOrdersAction]
  )

  const handleFilterChange = useCallback(
    (newFilters: Filters) => {
      setFilters(newFilters)
      // Reset to page 1 when filters change
      fetchOrders(newFilters, 1)
    },
    [fetchOrders]
  )

  const handlePageChange = useCallback(
    (newPage: number) => {
      fetchOrders(filters, newPage)
    },
    [filters, fetchOrders]
  )

  return (
    <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6 space-y-5">
      {/* Header with title and CSV export */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-black">Recent orders</h2>
        <CsvExportButton orders={orders} />
      </div>

      {/* Filters */}
      <OrderFilters
        products={products}
        filters={filters}
        onFilterChange={handleFilterChange}
      />

      {/* Table with loading state */}
      <div className={isPending ? 'opacity-60 pointer-events-none' : ''}>
        <OrdersTable
          orders={orders}
          total={total}
          page={page}
          pageSize={pageSize}
          onPageChange={handlePageChange}
        />
      </div>
    </div>
  )
}
