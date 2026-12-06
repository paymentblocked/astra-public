'use client'

import { useCallback, useState, useTransition } from 'react'

import { AddContactModal } from '@/components/customers/add-contact-modal'
import { CsvExportButton } from '@/components/customers/csv-export-button'
import { CustomerFilters } from '@/components/customers/customer-filters'
import { CustomersTable } from '@/components/customers/customers-table'
import type {
  Customer,
  CustomerFilters as Filters,
  CustomersResult,
  ProductOption,
} from '@/lib/queries/customer-utils'

type Props = {
  initialCustomers: Customer[]
  initialTotal: number
  products: ProductOption[]
  getCustomersAction: (
    filters: Filters,
    page: number
  ) => Promise<CustomersResult>
  addCustomerAction: (data: { name: string; email: string; phone: string }) => Promise<void>
}

export function CustomersPageClient({
  initialCustomers,
  initialTotal,
  products,
  getCustomersAction,
  addCustomerAction,
}: Props) {
  const [customers, setCustomers] = useState<Customer[]>(initialCustomers)
  const [total, setTotal] = useState(initialTotal)
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState<Filters>({})
  const [isPending, startTransition] = useTransition()

  const pageSize = 25

  const fetchCustomers = useCallback(
    (newFilters: Filters, newPage: number) => {
      startTransition(async () => {
        const result = await getCustomersAction(newFilters, newPage)
        setCustomers(result.customers)
        setTotal(result.total)
        setPage(result.page)
      })
    },
    [getCustomersAction]
  )

  const handleFilterChange = useCallback(
    (newFilters: Filters) => {
      setFilters(newFilters)
      // Reset to page 1 when filters change
      fetchCustomers(newFilters, 1)
    },
    [fetchCustomers]
  )

  const handlePageChange = useCallback(
    (newPage: number) => {
      fetchCustomers(filters, newPage)
    },
    [filters, fetchCustomers]
  )

  const handleAddContact = useCallback(
    async (data: { name: string; email: string; phone: string }) => {
      await addCustomerAction(data)
      // Refresh the customer list
      fetchCustomers(filters, 1)
    },
    [addCustomerAction, filters, fetchCustomers]
  )

  return (
    <div className="space-y-4">
      {/* Header with title and actions */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Your Customers</h2>
        <div className="flex items-center gap-2">
          <CsvExportButton customers={customers} />
          <AddContactModal onAdd={handleAddContact} />
        </div>
      </div>

      {/* Filters */}
      <CustomerFilters
        products={products}
        filters={filters}
        onFilterChange={handleFilterChange}
      />

      {/* Table with loading state */}
      <div className={isPending ? 'opacity-60 pointer-events-none' : ''}>
        <CustomersTable
          customers={customers}
          total={total}
          page={page}
          pageSize={pageSize}
          onPageChange={handlePageChange}
        />
      </div>
    </div>
  )
}
