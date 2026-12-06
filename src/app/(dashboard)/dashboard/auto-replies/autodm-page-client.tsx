'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { AutoDMStatus } from '@/components/autodm/autodm-status'
import { KeywordList, type KeywordDisplayItem } from '@/components/autodm/keyword-list'
import { KeywordForm } from '@/components/autodm/keyword-form'
import type { IntegrationDisplay } from '@/types/integrations'

interface ProductOption {
  id: string
  title: string
  slug: string
}

interface AutoDMPageClientProps {
  integration: IntegrationDisplay | null
  needsReconnect: boolean
  enabled: boolean
  keywords: KeywordDisplayItem[]
  products: ProductOption[]
  storeUrl: string
  successMessage: string | null
  errorMessage: string | null
}

/**
 * AutoDMPageClient - Client component for the auto-replies page.
 * Handles toasts, the keyword form dialog and edit mode.
 */
export function AutoDMPageClient({
  integration,
  needsReconnect,
  enabled,
  keywords,
  products,
  storeUrl,
  successMessage,
  errorMessage,
}: AutoDMPageClientProps) {
  const router = useRouter()
  const [showForm, setShowForm] = useState(false)
  const [editingKeyword, setEditingKeyword] = useState<KeywordDisplayItem | undefined>()

  // Show toasts for URL params
  useEffect(() => {
    if (successMessage) {
      toast.success(successMessage)
      // Clear URL params
      router.replace('/dashboard/auto-replies')
    }
    if (errorMessage) {
      toast.error(errorMessage)
      // Clear URL params
      router.replace('/dashboard/auto-replies')
    }
  }, [successMessage, errorMessage, router])

  const handleEdit = (keyword: KeywordDisplayItem) => {
    setEditingKeyword(keyword)
    setShowForm(true)
  }

  const handleFormClose = (open: boolean) => {
    setShowForm(open)
    if (!open) {
      setEditingKeyword(undefined)
    }
  }

  // If no integration (just showing toasts for non-connected state)
  if (!integration) {
    return null
  }

  return (
    <>
      {/* Connection status and on/off setting */}
      <AutoDMStatus
        connected={true}
        username={integration.provider_username}
        avatarUrl={integration.provider_avatar_url}
        enabled={enabled}
        needsReconnect={needsReconnect}
      />

      {/* Keywords section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Keywords</h2>
            <p className="text-sm text-muted-foreground">
              Each keyword is saved with a product link and reply text. Sending replies is not implemented yet.
            </p>
          </div>
          {products.length > 0 && (
            <Button onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add keyword
            </Button>
          )}
        </div>

        {/* Shown when there is no published product */}
        {products.length === 0 && (
          <div className="rounded-xl border bg-card p-6 text-center space-y-2">
            <p className="text-sm text-muted-foreground">
              Publish a product before adding a keyword.
            </p>
            <Button asChild variant="outline" size="sm">
              <a href="/dashboard/products/new">Create product</a>
            </Button>
          </div>
        )}

        {/* Keywords list */}
        {products.length > 0 && <KeywordList keywords={keywords} onEdit={handleEdit} />}
      </div>

      {/* Keyword form modal */}
      <KeywordForm
        products={products}
        keyword={editingKeyword}
        open={showForm}
        onOpenChange={handleFormClose}
        storeUrl={storeUrl}
      />
    </>
  )
}
