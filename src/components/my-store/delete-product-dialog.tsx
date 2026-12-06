'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Loader2 } from 'lucide-react'

type DeleteProductDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  productTitle: string
  onConfirm: () => Promise<void>
}

/**
 * Confirmation dialog for deleting a product.
 * Shows the product title. The delete is a soft delete (deleted_at is set).
 */
export function DeleteProductDialog({
  open,
  onOpenChange,
  productTitle,
  onConfirm,
}: DeleteProductDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false)

  const handleConfirm = async () => {
    setIsDeleting(true)
    try {
      await onConfirm()
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-xl p-6">
        <div className="text-center">
          <h2 className="text-xl font-bold text-[#1e3a5f]">Delete this product?</h2>
          <p className="mt-3 text-sm text-[#8b95a5]">
            &quot;{productTitle}&quot; will be removed from your store.
          </p>
        </div>

        <div className="mt-6 space-y-3">
          <Button
            onClick={handleConfirm}
            disabled={isDeleting}
            className="w-full bg-[#ff6b6b] hover:bg-[#ff5252] text-white h-11 rounded-lg font-medium"
          >
            {isDeleting ? (
              <>
                <Loader2 className="size-4 mr-2 animate-spin" />
                Deleting...
              </>
            ) : (
              'Delete product'
            )}
          </Button>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={isDeleting}
            className="w-full text-center text-sm font-medium text-[#1e3a5f] hover:text-[#5c6ac4] transition-colors py-2"
          >
            Cancel
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
