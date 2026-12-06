'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { addKeyword, updateKeyword } from '@/lib/actions/autodm'
import type { KeywordDisplayItem } from './keyword-list'

interface ProductOption {
  id: string
  title: string
  slug: string
}

interface KeywordFormProps {
  products: ProductOption[]
  keyword?: KeywordDisplayItem
  open: boolean
  onOpenChange: (open: boolean) => void
  storeUrl: string
}

/**
 * KeywordForm - Modal form for adding or editing a keyword.
 * Shows a preview of the reply text followed by the product URL.
 */
export function KeywordForm({
  products,
  keyword,
  open,
  onOpenChange,
  storeUrl,
}: KeywordFormProps) {
  const isEditing = !!keyword

  const [keywordText, setKeywordText] = useState(keyword?.keyword || '')
  const [productId, setProductId] = useState(keyword?.product_id || '')
  const [replyMessage, setReplyMessage] = useState(keyword?.reply_message || '')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  // Reset form when dialog opens/closes or keyword changes
  const resetForm = () => {
    setKeywordText(keyword?.keyword || '')
    setProductId(keyword?.product_id || '')
    setReplyMessage(keyword?.reply_message || '')
    setError(null)
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      resetForm()
    }
    onOpenChange(newOpen)
  }

  const selectedProduct = products.find((p) => p.id === productId)
  const productUrl = selectedProduct
    ? `${storeUrl}/${selectedProduct.slug}`
    : '{product_url}'

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!keywordText.trim()) {
      setError('Keyword is required')
      return
    }

    if (!productId) {
      setError('Please select a product')
      return
    }

    if (!replyMessage.trim()) {
      setError('Reply text is required')
      return
    }

    startTransition(async () => {
      if (isEditing && keyword) {
        const result = await updateKeyword(keyword.id, {
          keyword: keywordText.toLowerCase().trim(),
          replyMessage: replyMessage.trim(),
        })

        if (result.error) {
          setError(result.error)
        } else {
          toast.success('Keyword updated')
          onOpenChange(false)
        }
      } else {
        const result = await addKeyword({
          productId,
          keyword: keywordText.toLowerCase().trim(),
          replyMessage: replyMessage.trim(),
        })

        if (result.error) {
          setError(result.error)
        } else {
          toast.success('Keyword added')
          onOpenChange(false)
        }
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Edit keyword' : 'Add keyword'}</DialogTitle>
            <DialogDescription>
              Save a word, the product it points to and the reply text. Sending
              replies is not implemented yet.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Keyword input */}
            <div className="space-y-2">
              <Label htmlFor="keyword">Keyword</Label>
              <Input
                id="keyword"
                value={keywordText}
                onChange={(e) => setKeywordText(e.target.value)}
                placeholder="e.g. guide"
                disabled={isPending}
              />
              <p className="text-xs text-muted-foreground">
                Saved in lowercase.
              </p>
            </div>

            {/* Product select */}
            <div className="space-y-2">
              <Label htmlFor="product">Product</Label>
              <Select
                value={productId}
                onValueChange={setProductId}
                disabled={isPending || isEditing}
              >
                <SelectTrigger id="product">
                  <SelectValue placeholder="Select a product" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isEditing && (
                <p className="text-xs text-muted-foreground">
                  The product is fixed. To use another product, delete this keyword and add a new one.
                </p>
              )}
            </div>

            {/* Reply message */}
            <div className="space-y-2">
              <Label htmlFor="reply">Reply text</Label>
              <Textarea
                id="reply"
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder="Text to show before the product link"
                rows={3}
                disabled={isPending}
              />
            </div>

            {/* Preview */}
            <div className="space-y-2">
              <Label>Preview</Label>
              <div className="rounded-md bg-muted p-3 text-sm whitespace-pre-wrap">
                {replyMessage || 'Reply text'}
                {'\n\n'}
                Get it here: {productUrl}
              </div>
            </div>

            {/* Error display */}
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Saving...' : isEditing ? 'Save changes' : 'Add keyword'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
