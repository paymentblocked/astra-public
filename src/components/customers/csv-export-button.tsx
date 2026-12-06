'use client'

import { Download } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { deriveCustomerTags, type Customer } from '@/lib/queries/customer-utils'

type Props = {
  customers: Customer[]
}

function formatDate(dateString: string): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(dateString))
}

function escapeCSV(value: string | null): string {
  if (value === null || value === undefined) return ''
  const str = String(value)
  // Escape quotes by doubling them and wrap in quotes if contains comma, quote, or newline
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function CsvExportButton({ customers }: Props) {
  const handleDownload = () => {
    // CSV headers
    const headers = [
      'Name',
      'Email',
      'Since',
      'Purchases',
      'Amount Spent',
      'Product',
      'Active Subscription',
      'Tags',
    ]

    // CSV rows
    const rows = customers.map((customer) => [
      escapeCSV(customer.name),
      escapeCSV(customer.email),
      formatDate(customer.created_at),
      String(customer.order_count),
      (customer.lifetime_value_cents / 100).toFixed(2), // Format as decimal (12.99)
      escapeCSV(customer.last_product_title),
      customer.has_active_subscription ? 'Yes' : 'No',
      escapeCSV(deriveCustomerTags(customer).join(', ')),
    ])

    // Build CSV string
    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.join(',')),
    ].join('\n')

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    // Generate filename with current date
    const today = new Date().toISOString().split('T')[0]
    link.href = url
    link.download = `customers-${today}.csv`

    // Trigger download
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleDownload}
      disabled={customers.length === 0}
    >
      <Download className="h-4 w-4" />
      Download CSV
    </Button>
  )
}
