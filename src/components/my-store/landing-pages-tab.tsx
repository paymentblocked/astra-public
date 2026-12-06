'use client'

import { useState, useTransition } from 'react'
import { Copy, Trash2, ExternalLink, Plus } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  createLandingPage,
  deleteLandingPage,
  type LandingPageWithProduct,
} from '@/lib/actions/landing-pages'

type Product = {
  id: string
  title: string
  description: string | null
  slug: string
  type: string
  price_cents: number | null
  cover_image_url: string | null
}

type LandingPagesTabProps = {
  products: Product[]
  username: string
  initialLandingPages: LandingPageWithProduct[]
  onProductSelect?: (product: Product | null) => void
}

/**
 * Tab for creating and managing unlisted product links.
 * Each link is a tokenised URL that opens one product without listing it on the public page.
 */
export function LandingPagesTab({
  products,
  username,
  initialLandingPages,
  onProductSelect,
}: LandingPagesTabProps) {
  const [selectedProductId, setSelectedProductId] = useState<string>('')
  const [label, setLabel] = useState('')
  const [landingPages, setLandingPages] = useState<LandingPageWithProduct[]>(initialLandingPages)
  const [isPending, startTransition] = useTransition()
  const [showForm, setShowForm] = useState(false)

  // Get full URL for clipboard
  const getFullUrl = (token: string) => {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/${username}/p/${token}`
    }
    return `/${username}/p/${token}`
  }

  // Handle product selection - update preview
  const handleProductChange = (productId: string) => {
    setSelectedProductId(productId)
    if (onProductSelect) {
      const product = products.find((p) => p.id === productId) || null
      onProductSelect(product)
    }
  }

  // Copy URL to clipboard
  const copyToClipboard = async (token: string) => {
    const url = getFullUrl(token)
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Copied to clipboard')
    } catch {
      // Fallback for older browsers
      const textArea = document.createElement('textarea')
      textArea.value = url
      document.body.appendChild(textArea)
      textArea.select()
      document.execCommand('copy')
      document.body.removeChild(textArea)
      toast.success('Copied to clipboard')
    }
  }

  // Create a new unlisted link
  const handleGenerate = () => {
    if (!selectedProductId) return

    startTransition(async () => {
      const result = await createLandingPage(selectedProductId, label || undefined)

      if (result.error) {
        toast.error(result.error)
        return
      }

      if (result.success && result.landingPage) {
        // Find the product to add to our list
        const product = products.find((p) => p.id === selectedProductId)
        if (product) {
          const newLandingPage: LandingPageWithProduct = {
            id: result.landingPage.id,
            token: result.landingPage.token,
            label: label || null,
            views: 0,
            created_at: new Date().toISOString(),
            product,
          }
          setLandingPages([newLandingPage, ...landingPages])
        }

        // Copy to clipboard automatically
        await copyToClipboard(result.landingPage.token)

        // Reset form
        setSelectedProductId('')
        setLabel('')
        setShowForm(false)
        if (onProductSelect) {
          onProductSelect(null)
        }

        toast.success('Unlisted link created')
      }
    })
  }

  // Delete an unlisted link
  const handleDelete = (id: string) => {
    startTransition(async () => {
      const result = await deleteLandingPage(id)

      if (result.error) {
        toast.error(result.error)
        return
      }

      setLandingPages(landingPages.filter((lp) => lp.id !== id))
      toast.success('Unlisted link deleted')
    })
  }

  // Empty state - no unlisted links yet
  if (landingPages.length === 0 && !showForm) {
    return (
      <div className="flex items-start gap-12 py-8">
        {/* Left side - text and button */}
        <div className="flex-1">
          <h1 className="text-4xl font-bold text-black leading-tight">
            Unlisted product links
          </h1>
          <p className="mt-4 text-gray-500 max-w-md leading-relaxed">
            Create a link to a product that does not appear on your public page. Share it only with the people you choose.
          </p>
          <Button
            onClick={() => setShowForm(true)}
            className="mt-6 bg-black hover:bg-gray-800 text-white h-11 px-8 rounded-lg font-medium"
          >
            <Plus className="size-4 mr-2" />
            New unlisted link
          </Button>
        </div>

        {/* Right side - illustration placeholder */}
        <div className="hidden lg:block w-48 shrink-0">
          <div className="bg-gray-50 rounded-xl p-4 space-y-3">
            <div className="bg-gray-100 rounded-lg h-24 flex items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-gray-200" />
            </div>
            <div className="space-y-2">
              <div className="h-3 bg-gray-200 rounded w-3/4" />
              <div className="h-2 bg-gray-200 rounded w-1/2" />
            </div>
            <div className="h-16 bg-gray-100 rounded" />
            <div className="h-16 bg-gray-100 rounded" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Create form - shown when the form is open or links already exist */}
      {(showForm || landingPages.length > 0) && (
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-black">New unlisted link</h2>
          <p className="mt-1 text-sm text-gray-500">
            Pick a product and, if you like, a label to tell your links apart.
          </p>

          <div className="mt-4 space-y-4">
            {/* Product dropdown */}
            <div>
              <label className="text-sm font-medium text-black">Product</label>
              <Select value={selectedProductId} onValueChange={handleProductChange}>
                <SelectTrigger className="mt-1.5 border-gray-200">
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
            </div>

            {/* Optional label input */}
            <div>
              <label className="text-sm font-medium text-black">Label (optional)</label>
              <Input
                className="mt-1.5 border-gray-200"
                placeholder="e.g. Newsletter, Workshop attendees"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </div>

            {/* Create button */}
            <Button
              onClick={handleGenerate}
              disabled={!selectedProductId || isPending}
              className="bg-black hover:bg-gray-800 text-white"
            >
              {isPending ? 'Creating...' : 'Create link'}
            </Button>
          </div>
        </div>
      )}

      {/* Existing Links Section */}
      {landingPages.length > 0 && (
        <div className="rounded-xl border border-[#e8eaef] bg-white p-6">
          <h2 className="text-lg font-semibold text-[#1e3a5f]">Your unlisted links</h2>

          <div className="mt-4 space-y-3">
            {landingPages.map((lp) => (
              <div
                key={lp.id}
                className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-lg border border-[#e8eaef] bg-white"
              >
                {/* Product info */}
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-[#1e3a5f] truncate">{lp.product.title}</div>
                  {lp.label && (
                    <div className="text-xs text-[#8b95a5]">{lp.label}</div>
                  )}
                  <div className="mt-1 text-xs text-[#8b95a5] truncate">
                    {getFullUrl(lp.token)}
                  </div>
                </div>

                {/* View count */}
                <div className="text-xs text-[#8b95a5]">
                  {lp.views} {lp.views === 1 ? 'view' : 'views'}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon-sm"
                    onClick={() => copyToClipboard(lp.token)}
                    title="Copy URL"
                    className="border-[#e8eaef] text-[#8b95a5] hover:text-[#5c6ac4]"
                  >
                    <Copy className="size-4" />
                  </Button>
                  <a
                    href={getFullUrl(lp.token)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button 
                      variant="outline" 
                      size="icon-sm" 
                      title="Open in new tab"
                      className="border-[#e8eaef] text-[#8b95a5] hover:text-[#5c6ac4]"
                    >
                      <ExternalLink className="size-4" />
                    </Button>
                  </a>
                  <Button
                    variant="outline"
                    size="icon-sm"
                    onClick={() => handleDelete(lp.id)}
                    disabled={isPending}
                    title="Delete"
                    className="border-[#e8eaef] text-[#ff6b6b] hover:text-[#ff5252] hover:border-[#ff6b6b]"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
