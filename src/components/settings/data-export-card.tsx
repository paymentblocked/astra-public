'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Download, FileSpreadsheet } from 'lucide-react'

type Product = {
  id: string
  title: string
}

type Props = {
  products: Product[]
}

export function DataExportCard({ products }: Props) {
  const [subscriberProductId, setSubscriberProductId] = useState('all')
  const [salesProductId, setSalesProductId] = useState('all')
  const [error, setError] = useState<string | null>(null)

  async function handleExport(type: 'subscribers' | 'sales') {
    setError(null)
    const productId = type === 'subscribers' ? subscriberProductId : salesProductId
    const url = `/api/export/${type}?productId=${productId}`

    try {
      const response = await fetch(url)

      if (!response.ok) {
        const data = await response.json()
        setError(data.error || 'Export failed')
        return
      }

      // Trigger download
      const blob = await response.blob()
      const downloadUrl = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = downloadUrl
      a.download = `${type}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(downloadUrl)
    } catch {
      setError('Export failed. Please try again.')
    }
  }

  return (
    <div className="space-y-6 max-w-xl">
      {error && (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
          {error}
        </div>
      )}

      {/* Subscribers Export */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            Export Subscribers
          </CardTitle>
          <CardDescription>
            Download email addresses collected from your products
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <Select value={subscriberProductId} onValueChange={setSubscriberProductId}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Select product" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Products</SelectItem>
                {products.map((product) => (
                  <SelectItem key={product.id} value={product.id}>
                    {product.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={() => handleExport('subscribers')}>
              <Download className="h-4 w-4 mr-2" />
              Download CSV
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Columns: email, timestamp, product
          </p>
        </CardContent>
      </Card>

      {/* Sales Export */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            Export Sales
          </CardTitle>
          <CardDescription>
            Download your completed sales and order details
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <Select value={salesProductId} onValueChange={setSalesProductId}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Select product" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Products</SelectItem>
                {products.map((product) => (
                  <SelectItem key={product.id} value={product.id}>
                    {product.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={() => handleExport('sales')}>
              <Download className="h-4 w-4 mr-2" />
              Download CSV
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Columns: product, email, date, amount
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
