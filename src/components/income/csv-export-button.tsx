'use client'

import { Download } from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { Order } from '@/lib/queries/income'

type Props = {
  orders: Order[]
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

export function CsvExportButton({ orders }: Props) {
  const handleDownload = () => {
    // CSV headers
    const headers = [
      'Date',
      'Email',
      'Name',
      'Product',
      'Amount',
      'Status',
      'Payment Method',
      'Discount Code',
    ]

    // CSV rows
    const rows = orders.map((order) => [
      formatDate(order.created_at),
      escapeCSV(order.buyer_email),
      escapeCSV(order.buyer_name),
      escapeCSV(order.product_title),
      (order.amount_cents / 100).toFixed(2), // Format as decimal (12.99)
      order.status,
      escapeCSV(order.payment_method),
      escapeCSV(order.discount_code),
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
    link.download = `orders-${today}.csv`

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
      disabled={orders.length === 0}
      className="rounded-full border-gray-200 text-gray-500 font-medium text-xs h-8 px-4"
    >
      <Download className="h-3.5 w-3.5 mr-1.5" />
      Download CSV
    </Button>
  )
}
