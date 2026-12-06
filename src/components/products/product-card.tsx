'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { StatusBadge } from '@/components/products/status-badge'
import { deleteProduct, updateProductStatus } from '@/lib/actions/products'
import { GripVertical, MoreHorizontal, Pencil, Eye, EyeOff, Trash2, Loader2 } from 'lucide-react'
import type { Product, ProductStatus } from '@/types/products'

type Props = {
  product: Product
  onStatusChange?: (id: string, status: ProductStatus) => void
  onDelete?: (id: string) => void
}

/**
 * Second line of the card: the type name for the two types that are always
 * free, otherwise the price.
 */
function productSummary(product: Product): string {
  if (product.type === 'collect_emails') return 'Email signup'
  if (product.type === 'url_media') return 'Link'
  if (product.price_cents === 0) return 'Free'
  return `$${(product.price_cents / 100).toFixed(2)}`
}

export function ProductCard({ product, onStatusChange, onDelete }: Props) {
  const [isUpdating, setIsUpdating] = useState(false)

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: product.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  const handleStatusChange = async (newStatus: ProductStatus) => {
    setIsUpdating(true)
    const result = await updateProductStatus(product.id, newStatus)
    setIsUpdating(false)

    if (result.success) {
      onStatusChange?.(product.id, newStatus)
    } else {
      // TODO: Show toast with error
      console.error('[ProductCard] Status update failed:', result.error)
    }
  }

  const handleDelete = async () => {
    setIsUpdating(true)
    const result = await deleteProduct(product.id)
    setIsUpdating(false)

    if (result.success) {
      onDelete?.(product.id)
    } else {
      console.error('[ProductCard] Delete failed:', result.error)
    }
  }

  return (
    <div ref={setNodeRef} style={style}>
      <Card className="overflow-hidden group">
        {/* Card image */}
        <div className="relative aspect-[4/3] bg-muted">
          {product.cover_image_url ? (
            <Image
              src={product.cover_image_url}
              alt={product.title}
              fill
              className="object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
              No image
            </div>
          )}
          {/* Drag handle overlay */}
          <button
            {...attributes}
            {...listeners}
            className="absolute top-2 left-2 p-1.5 bg-white/90 rounded-md opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
          >
            <GripVertical className="size-4 text-muted-foreground" />
          </button>
          {/* Status badge overlay */}
          <div className="absolute top-2 right-2">
            <StatusBadge status={product.status} />
          </div>
        </div>

        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="font-medium truncate">{product.title}</h3>
              <p className="text-sm text-muted-foreground">
                {productSummary(product)}
              </p>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="shrink-0" disabled={isUpdating}>
                  {isUpdating ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <MoreHorizontal className="size-4" />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link href={`/dashboard/products/${product.slug}/edit`}>
                    <Pencil className="size-4 mr-2" />
                    Edit
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                {product.status !== 'PUBLISHED' && (
                  <DropdownMenuItem onClick={() => handleStatusChange('PUBLISHED')}>
                    <Eye className="size-4 mr-2" />
                    Publish
                  </DropdownMenuItem>
                )}
                {product.status === 'PUBLISHED' && (
                  <DropdownMenuItem onClick={() => handleStatusChange('UNPUBLISHED')}>
                    <EyeOff className="size-4 mr-2" />
                    Unpublish
                  </DropdownMenuItem>
                )}
                {product.status !== 'DRAFT' && (
                  <DropdownMenuItem onClick={() => handleStatusChange('DRAFT')}>
                    <Pencil className="size-4 mr-2" />
                    Move to draft
                  </DropdownMenuItem>
                )}

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={handleDelete}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="size-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// Overlay component for drag preview (no useSortable hooks)
export function ProductCardOverlay({ product }: { product: Product }) {
  return (
    <Card className="overflow-hidden shadow-xl rotate-3">
      <div className="relative aspect-[4/3] bg-muted">
        {product.cover_image_url ? (
          <Image
            src={product.cover_image_url}
            alt={product.title}
            fill
            className="object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
            No image
          </div>
        )}
        <div className="absolute top-2 right-2">
          <StatusBadge status={product.status} />
        </div>
      </div>
      <CardContent className="p-4">
        <h3 className="font-medium truncate">{product.title}</h3>
        <p className="text-sm text-muted-foreground">
          {productSummary(product)}
        </p>
      </CardContent>
    </Card>
  )
}
