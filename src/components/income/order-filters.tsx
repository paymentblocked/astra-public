'use client'

import { Plus, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { OrderFilters as Filters, ProductOption } from '@/lib/queries/income'

type Props = {
  products: ProductOption[]
  filters: Filters
  onFilterChange: (filters: Filters) => void
}

/** Pill-style filter button */
function FilterPill({
  label,
  active,
  onClear,
  children,
}: {
  label: string
  active: boolean
  onClear: () => void
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={
            'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ' +
            (active
              ? 'border-black bg-gray-100 text-black'
              : 'border-gray-200 text-gray-500 hover:border-gray-400')
          }
        >
          {active ? (
            <X className="size-3.5" onClick={(e) => { e.stopPropagation(); onClear(); }} />
          ) : (
            <Plus className="size-3.5" />
          )}
          {label}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-52 p-2" align="start">
        {children}
      </PopoverContent>
    </Popover>
  )
}

export function OrderFilters({ products, filters, onFilterChange }: Props) {
  const [emailInput, setEmailInput] = useState(filters.email || '')

  useEffect(() => {
    const timer = setTimeout(() => {
      if (emailInput !== (filters.email || '')) {
        onFilterChange({ ...filters, email: emailInput || undefined })
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [emailInput, filters, onFilterChange])

  useEffect(() => {
    setEmailInput(filters.email || '')
  }, [filters.email])

  const handleDateRangeChange = useCallback(
    (value: string) => {
      onFilterChange({
        ...filters,
        dateRange: value === 'all' ? undefined : (value as Filters['dateRange']),
      })
    },
    [filters, onFilterChange]
  )

  const handleProductChange = useCallback(
    (value: string) => {
      onFilterChange({
        ...filters,
        productId: value === 'all' ? undefined : value,
      })
    },
    [filters, onFilterChange]
  )

  const handleStatusChange = useCallback(
    (value: string) => {
      onFilterChange({
        ...filters,
        status: value === 'all' ? undefined : (value as Filters['status']),
      })
    },
    [filters, onFilterChange]
  )

  const clearFilter = useCallback(
    (key: keyof Filters) => {
      const newFilters = { ...filters }
      delete newFilters[key]
      if (key === 'email') setEmailInput('')
      onFilterChange(newFilters)
    },
    [filters, onFilterChange]
  )

  return (
    <div className="flex flex-wrap gap-2">
      {/* Date */}
      <FilterPill label="Date" active={!!filters.dateRange} onClear={() => clearFilter('dateRange')}>
        <Select value={filters.dateRange || 'all'} onValueChange={handleDateRangeChange}>
          <SelectTrigger className="w-full h-9 border-gray-200">
            <SelectValue placeholder="All time" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All time</SelectItem>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </FilterPill>

      {/* Email */}
      <FilterPill label="Email" active={!!filters.email} onClear={() => clearFilter('email')}>
        <Input
          type="text"
          placeholder="Search email..."
          value={emailInput}
          onChange={(e) => setEmailInput(e.target.value)}
          className="h-9 border-gray-200"
        />
      </FilterPill>

      {/* Product */}
      <FilterPill label="Product" active={!!filters.productId} onClear={() => clearFilter('productId')}>
        <Select value={filters.productId || 'all'} onValueChange={handleProductChange}>
          <SelectTrigger className="w-full h-9 border-gray-200">
            <SelectValue placeholder="All products" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All products</SelectItem>
            {products.map((product) => (
              <SelectItem key={product.id} value={product.id}>
                {product.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterPill>

      {/* Status */}
      <FilterPill label="Status" active={!!filters.status} onClear={() => clearFilter('status')}>
        <Select value={filters.status || 'all'} onValueChange={handleStatusChange}>
          <SelectTrigger className="w-full h-9 border-gray-200">
            <SelectValue placeholder="All status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All status</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="refunded">Refunded</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
          </SelectContent>
        </Select>
      </FilterPill>
    </div>
  )
}
