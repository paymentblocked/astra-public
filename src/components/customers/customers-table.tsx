'use client'

import { ChevronLeft, ChevronRight, Users } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { CustomerTags } from '@/components/customers/customer-tags'
import { deriveCustomerTags, type Customer } from '@/lib/queries/customer-utils'

type Props = {
  customers: Customer[]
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

function truncate(str: string | null, maxLength: number): string {
  if (!str) return '-'
  if (str.length <= maxLength) return str
  return str.slice(0, maxLength) + '...'
}

function SubscriptionBadge({ active }: { active: boolean }) {
  if (active) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
        Yes
      </span>
    )
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
      No
    </span>
  )
}

export function CustomersTable({
  customers,
  total,
  page,
  pageSize,
  onPageChange,
}: Props) {
  const totalPages = Math.ceil(total / pageSize)
  const startItem = total === 0 ? 0 : (page - 1) * pageSize + 1
  const endItem = Math.min(page * pageSize, total)

  const handleRowClick = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email)
      toast.success('Email copied')
    } catch {
      toast.error('Failed to copy email')
    }
  }

  // Empty state
  if (customers.length === 0 && page === 1) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="font-medium mb-2">No customers yet</h3>
          <p className="text-muted-foreground text-sm mb-4">
            When people purchase from your store, they&apos;ll appear here.
          </p>
          <Button asChild>
            <Link href="/dashboard/my-store">Add your first product</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  // No results for current filters
  if (customers.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">No customers matching filters</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {/* Table with horizontal scroll on mobile */}
      <div className="overflow-x-auto rounded-lg shadow-[0_1px_4px_rgba(0,0,0,0.08)]">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">
                Name
              </th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">
                Email
              </th>
              <th className="hidden sm:table-cell px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">
                Since
              </th>
              <th className="hidden sm:table-cell px-4 py-3 text-right font-medium text-muted-foreground whitespace-nowrap">
                Purchases
              </th>
              <th className="hidden sm:table-cell px-4 py-3 text-right font-medium text-muted-foreground whitespace-nowrap">
                Amount Spent
              </th>
              <th className="hidden md:table-cell px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">
                Product
              </th>
              <th className="hidden md:table-cell px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">
                Active Subscription
              </th>
              <th className="hidden lg:table-cell px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">
                Tags
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {customers.map((customer) => (
              <tr
                key={customer.id}
                onClick={() => handleRowClick(customer.email)}
                className="hover:bg-muted/30 cursor-pointer transition-colors"
              >
                <td className="px-4 py-3 whitespace-nowrap max-w-[160px] truncate">
                  {truncate(customer.name, 20)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap max-w-[200px] truncate">
                  {truncate(customer.email, 25)}
                </td>
                <td className="hidden sm:table-cell px-4 py-3 whitespace-nowrap">
                  {formatDate(customer.created_at)}
                </td>
                <td className="hidden sm:table-cell px-4 py-3 text-right whitespace-nowrap">
                  {customer.order_count}
                </td>
                <td className="hidden sm:table-cell px-4 py-3 text-right whitespace-nowrap font-medium">
                  {formatCurrency(customer.lifetime_value_cents)}
                </td>
                <td className="hidden md:table-cell px-4 py-3 whitespace-nowrap max-w-[160px] truncate text-muted-foreground">
                  {truncate(customer.last_product_title, 20)}
                </td>
                <td className="hidden md:table-cell px-4 py-3 whitespace-nowrap">
                  <SubscriptionBadge active={customer.has_active_subscription} />
                </td>
                <td className="hidden lg:table-cell px-4 py-3 whitespace-nowrap">
                  <CustomerTags tags={deriveCustomerTags(customer)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-2">
        <p className="text-sm text-muted-foreground">
          Showing {startItem}-{endItem} of {total}
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
