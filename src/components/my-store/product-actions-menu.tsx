'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { DeleteProductDialog } from '@/components/my-store/delete-product-dialog'
import { updateProductStatus, deleteProduct, duplicateProduct } from '@/lib/actions/products'
import {
  MoreVertical,
  Pencil,
  EyeOff,
  Copy,
  Trash2,
  Loader2,
} from 'lucide-react'
import type { Product, ProductStatus } from '@/types/products'

type Props = {
  product: Product
  onStatusChange?: (id: string, status: ProductStatus) => void
  onDelete?: (id: string) => void
  onDuplicate?: (product: Product) => void
}

export function ProductActionsMenu({
  product,
  onStatusChange,
  onDelete,
  onDuplicate,
}: Props) {
  const [isLoading, setIsLoading] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)

  const handleStatusChange = async (newStatus: ProductStatus) => {
    setIsLoading(true)
    const result = await updateProductStatus(product.id, newStatus)
    setIsLoading(false)

    if (result.success) {
      onStatusChange?.(product.id, newStatus)
    } else {
      console.error('[ProductActionsMenu] Status update failed:', result.error)
      toast.error(result.error || 'Failed to update status')
    }
  }

  const handleDuplicate = async () => {
    setIsLoading(true)
    const result = await duplicateProduct(product.id)
    setIsLoading(false)

    if (result.success && result.product) {
      onDuplicate?.(result.product)
      toast.success('Product duplicated')
    } else {
      console.error('[ProductActionsMenu] Duplicate failed:', result.error)
      toast.error(result.error || 'Failed to duplicate product')
    }
  }

  const handleDelete = async () => {
    const result = await deleteProduct(product.id)

    if (result.success) {
      setDeleteDialogOpen(false)
      onDelete?.(product.id)
      toast.success('Product deleted')
    } else {
      console.error('[ProductActionsMenu] Delete failed:', result.error)
      toast.error(result.error || 'Failed to delete product')
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 size-8 text-[#8b95a5] hover:text-[#1e3a5f]"
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <MoreVertical className="size-4" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48 rounded-lg shadow-lg border border-[#e8eaef]">
          <DropdownMenuItem asChild className="text-[#1e3a5f] focus:text-[#1e3a5f] py-2.5 cursor-pointer">
            <Link href={`/dashboard/products/${product.slug}/edit`}>
              <Pencil className="size-4 mr-3 text-[#8b95a5]" />
              Edit Product
            </Link>
          </DropdownMenuItem>
          {product.status === 'PUBLISHED' && (
            <DropdownMenuItem
              onClick={() => handleStatusChange('UNPUBLISHED')}
              className="text-[#1e3a5f] focus:text-[#1e3a5f] py-2.5 cursor-pointer"
            >
              <EyeOff className="size-4 mr-3 text-[#8b95a5]" />
              Unpublish
            </DropdownMenuItem>
          )}
          {product.status !== 'PUBLISHED' && (
            <DropdownMenuItem
              onClick={() => handleStatusChange('PUBLISHED')}
              className="text-[#1e3a5f] focus:text-[#1e3a5f] py-2.5 cursor-pointer"
            >
              <EyeOff className="size-4 mr-3 text-[#8b95a5]" />
              Publish
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            onClick={handleDuplicate}
            className="text-[#1e3a5f] focus:text-[#1e3a5f] py-2.5 cursor-pointer"
          >
            <Copy className="size-4 mr-3 text-[#8b95a5]" />
            Duplicate Product
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => setDeleteDialogOpen(true)}
            className="text-red-600 focus:text-red-600 py-2.5 cursor-pointer"
          >
            <Trash2 className="size-4 mr-3 text-red-500" />
            Delete Product
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DeleteProductDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        productTitle={product.title}
        onConfirm={handleDelete}
      />
    </>
  )
}
