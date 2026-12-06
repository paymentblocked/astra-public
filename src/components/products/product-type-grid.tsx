'use client'

import Link from 'next/link'
import { ProductTypeCard } from '@/components/products/product-type-card'
import type { ProductTypeConfig } from '@/types/products'

/**
 * Product types that can be created from the picker, with their display
 * configuration. Every entry has a working editor under
 * /dashboard/products/new/<slug>.
 */
const PRODUCT_TYPES: ProductTypeConfig[] = [
  {
    type: 'digital_product',
    title: 'Download',
    description: 'Sell a file, or a link buyers receive after paying.',
    icon: 'Package',
    iconBgColor: 'bg-gray-100 text-gray-900',
  },
  {
    type: 'collect_emails',
    title: 'Email signup',
    description: 'A free form that saves each visitor as a contact.',
    icon: 'Mail',
    iconBgColor: 'bg-blue-100 text-blue-600',
  },
  {
    type: 'url_media',
    title: 'Link',
    description: 'A card that opens a web address you choose.',
    icon: 'Link',
    iconBgColor: 'bg-green-100 text-green-600',
  },
  {
    type: 'webinar',
    title: 'Webinar',
    description: 'Sell a seat for a live session. Meeting links are not generated yet.',
    icon: 'Video',
    iconBgColor: 'bg-orange-100 text-orange-600',
  },
]

/**
 * Convert product type to URL slug.
 * digital_product -> digital
 * collect_emails -> collect-emails
 * url_media -> url-media
 * webinar -> webinar
 */
function typeToSlug(type: string): string {
  switch (type) {
    case 'digital_product':
      return 'digital'
    case 'collect_emails':
      return 'collect-emails'
    case 'url_media':
      return 'url-media'
    default:
      return type
  }
}

type Props = {
  onSelect?: (type: string) => void
}

/**
 * Grid of product type cards for the selection page.
 * Two columns on desktop, one on mobile.
 */
export function ProductTypeGrid({ onSelect }: Props) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {PRODUCT_TYPES.map((config) => {
        const slug = typeToSlug(config.type)
        const href = `/dashboard/products/new/${slug}`

        if (onSelect) {
          return (
            <ProductTypeCard
              key={config.type}
              config={config}
              onClick={() => onSelect(config.type)}
            />
          )
        }

        // Link wrapper enables prefetching for instant navigation
        return (
          <Link key={config.type} href={href} className="block">
            <ProductTypeCard config={config} />
          </Link>
        )
      })}
    </div>
  )
}
