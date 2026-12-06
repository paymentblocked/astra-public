import Image from 'next/image'
import { Eye, ShoppingCart, Mail, DollarSign, Package } from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'
import { MetricSparkline } from './metric-sparkline'
import type { ProductAnalytics } from '@/lib/actions/analytics'

type Props = {
  product: ProductAnalytics
}

function formatCurrency(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(cents / 100)
}

export function AnalyticsCard({ product }: Props) {
  const isDigitalProduct = product.type === 'digital_product'
  const isCollectEmails = product.type === 'collect_emails'

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex gap-4">
          {/* Cover image */}
          <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-md bg-muted">
            {product.cover_image_url ? (
              <Image
                src={product.cover_image_url}
                alt={product.title}
                width={64}
                height={64}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                <Package className="h-6 w-6" />
              </div>
            )}
          </div>

          {/* Product info and metrics */}
          <div className="flex-1 min-w-0">
            <h3 className="font-medium truncate">{product.title}</h3>

            <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {/* Views - show for all products */}
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-muted-foreground" />
                <span>{product.views}</span>
                <MetricSparkline data={product.daily_views} color="#6366f1" />
              </div>

              {/* Sales - show for digital products */}
              {isDigitalProduct && (
                <>
                  <div className="flex items-center gap-2">
                    <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                    <span>{product.sales}</span>
                    <MetricSparkline data={product.daily_sales} color="#22c55e" />
                  </div>
                  <div className="flex items-center gap-2 col-span-2">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{formatCurrency(product.revenue_cents)}</span>
                  </div>
                </>
              )}

              {/* Signups - show for collect_emails products */}
              {isCollectEmails && (
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span>{product.signups}</span>
                  <MetricSparkline data={product.daily_signups} color="#f59e0b" />
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
