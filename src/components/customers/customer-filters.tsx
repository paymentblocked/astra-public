'use client'

import { Search, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { CustomerFilters as Filters, CustomerTag, ProductOption } from '@/lib/queries/customer-utils'

type Props = {
  products: ProductOption[]
  filters: Filters
  onFilterChange: (filters: Filters) => void
}

export function CustomerFilters({ products, filters, onFilterChange }: Props) {
  // Local state for search input (debounced)
  const [searchInput, setSearchInput] = useState(filters.search || '')

  // Debounce search filter changes (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== (filters.search || '')) {
        onFilterChange({ ...filters, search: searchInput || undefined })
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput, filters, onFilterChange])

  // Sync search input when filters change externally
  useEffect(() => {
    setSearchInput(filters.search || '')
  }, [filters.search])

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

  const handleTagChange = useCallback(
    (value: string) => {
      onFilterChange({
        ...filters,
        tag: value === 'all' ? undefined : (value as CustomerTag),
      })
    },
    [filters, onFilterChange]
  )

  const clearFilter = useCallback(
    (key: keyof Filters) => {
      const newFilters = { ...filters }
      delete newFilters[key]
      if (key === 'search') {
        setSearchInput('')
      }
      onFilterChange(newFilters)
    },
    [filters, onFilterChange]
  )

  return (
    <div className="flex flex-wrap gap-2">
      {/* Search (name and email) */}
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search name or email..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="pl-8 w-[200px] h-9"
        />
        {searchInput && (
          <button
            onClick={() => clearFilter('search')}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 hover:bg-muted rounded"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      {/* Product Filter */}
      {products.length > 0 && (
        <div className="relative">
          <Select
            value={filters.productId || 'all'}
            onValueChange={handleProductChange}
          >
            <SelectTrigger className="w-[160px] h-9">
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
          {filters.productId && (
            <button
              onClick={() => clearFilter('productId')}
              className="absolute -right-1 -top-1 p-0.5 bg-muted rounded-full hover:bg-muted-foreground/20"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      )}

      {/* Date Range Filter */}
      <div className="relative">
        <Select
          value={filters.dateRange || 'all'}
          onValueChange={handleDateRangeChange}
        >
          <SelectTrigger className="w-[130px] h-9">
            <SelectValue placeholder="Date range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All time</SelectItem>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
        {filters.dateRange && (
          <button
            onClick={() => clearFilter('dateRange')}
            className="absolute -right-1 -top-1 p-0.5 bg-muted rounded-full hover:bg-muted-foreground/20"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      {/* Tags Filter */}
      <div className="relative">
        <Select
          value={filters.tag || 'all'}
          onValueChange={handleTagChange}
        >
          <SelectTrigger className="w-[140px] h-9">
            <SelectValue placeholder="All tags" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All tags</SelectItem>
            <SelectItem value="New customer">New customer</SelectItem>
            <SelectItem value="Repeat buyer">Repeat buyer</SelectItem>
            <SelectItem value="High spender">High spender</SelectItem>
            <SelectItem value="Subscribed">Subscribed</SelectItem>
          </SelectContent>
        </Select>
        {filters.tag && (
          <button
            onClick={() => clearFilter('tag')}
            className="absolute -right-1 -top-1 p-0.5 bg-muted rounded-full hover:bg-muted-foreground/20"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  )
}
