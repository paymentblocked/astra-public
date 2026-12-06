'use client'

import {
  Package,
  Mail,
  Link,
  Video,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ProductTypeConfig } from '@/types/products'

/**
 * Map of icon names to Lucide icon components.
 * Used for dynamic icon rendering based on ProductTypeConfig.icon string.
 */
const icons: Record<string, LucideIcon> = {
  Package,
  Mail,
  Link,
  Video,
}

type Props = {
  config: ProductTypeConfig
  onClick?: () => void
}

/**
 * A single product type card for the type selection grid.
 * Shows icon, title, and description.
 */
export function ProductTypeCard({ config, onClick }: Props) {
  const IconComponent = icons[config.icon] ?? Package

  return (
    <div
      role="button"
      tabIndex={0}
      className="relative flex items-start gap-4 p-4 rounded-lg shadow-md bg-card transition-colors overflow-hidden cursor-pointer hover:shadow-lg hover:bg-gray-50 focus:outline-none"
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick?.()
        }
      }}
    >
      {/* Icon */}
      <div className={cn('p-2 rounded-lg shrink-0', config.iconBgColor)}>
        <IconComponent className="size-5" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="font-medium">{config.title}</p>
        <p className="text-sm text-muted-foreground line-clamp-2">
          {config.description}
        </p>
      </div>
    </div>
  )
}
