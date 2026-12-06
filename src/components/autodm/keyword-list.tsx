'use client'

import { useState, useTransition } from 'react'
import { Pencil, Trash2, MessageSquare } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { deleteKeyword } from '@/lib/actions/autodm'

/**
 * Keyword display type (with product title joined)
 */
export interface KeywordDisplayItem {
  id: string
  keyword: string
  reply_message: string
  product_id: string
  product_title: string
  trigger_count: number
  is_active: boolean
}

interface KeywordListProps {
  keywords: KeywordDisplayItem[]
  onEdit: (keyword: KeywordDisplayItem) => void
}

/**
 * KeywordList - Table of saved keywords.
 * Columns: keyword, product, reply text, stored trigger count, edit/delete.
 */
export function KeywordList({ keywords, onEdit }: KeywordListProps) {
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const handleDelete = () => {
    if (!deleteId) return

    startTransition(async () => {
      const result = await deleteKeyword(deleteId)
      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success('Keyword deleted')
      }
      setDeleteId(null)
    })
  }

  if (keywords.length === 0) {
    return (
      <div className="rounded-xl border bg-card p-8 flex flex-col items-center text-center space-y-4">
        <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
          <MessageSquare className="h-6 w-6 text-muted-foreground" />
        </div>
        <div className="space-y-1">
          <p className="font-medium">No keywords yet</p>
          <p className="text-sm text-muted-foreground">
            Add a keyword, a product and the reply text to save with it.
          </p>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="rounded-xl border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="text-left px-4 py-3 text-sm font-medium">Keyword</th>
                <th className="text-left px-4 py-3 text-sm font-medium">Product</th>
                <th className="text-left px-4 py-3 text-sm font-medium hidden md:table-cell">
                  Reply text
                </th>
                <th className="text-center px-4 py-3 text-sm font-medium">Triggers</th>
                <th className="text-right px-4 py-3 text-sm font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {keywords.map((keyword) => (
                <tr key={keyword.id} className="border-b last:border-b-0">
                  <td className="px-4 py-3">
                    <code className="bg-muted px-2 py-1 rounded text-sm font-mono">
                      {keyword.keyword}
                    </code>
                  </td>
                  <td className="px-4 py-3 text-sm">{keyword.product_title}</td>
                  <td className="px-4 py-3 text-sm text-muted-foreground hidden md:table-cell max-w-xs truncate">
                    {keyword.reply_message}
                  </td>
                  <td className="px-4 py-3 text-center text-sm tabular-nums">
                    {keyword.trigger_count}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onEdit(keyword)}
                      >
                        <Pencil className="h-4 w-4" />
                        <span className="sr-only">Edit</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setDeleteId(keyword.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">Delete</span>
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete confirmation dialog */}
      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete keyword?</DialogTitle>
            <DialogDescription>
              The keyword and its reply text will be deleted. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isPending}>
              {isPending ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
