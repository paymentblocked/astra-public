'use client'

import { useState, useRef, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useRouter } from 'next/navigation'
import { updateProduct } from '@/lib/actions/products'
import { uploadCoverImage } from '@/lib/storage'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { IPhonePreview } from '@/components/my-store/iphone-preview'
import { ProductCardPreviewContent } from '@/components/my-store/product-card-preview-content'
import { Loader2, ImagePlus, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import type { Product, UrlMediaMetadata } from '@/types/products'

// Link form schema
const urlMediaFormSchema = z.object({
  title: z.string().max(100),
  description: z.string().max(500).optional(),
  coverImageUrl: z.string(),
  redirectUrl: z.string(),
})

type UrlMediaFormData = z.infer<typeof urlMediaFormSchema>

type Props = {
  userId: string
  product: Product
  templateId?: string
  accentColor?: string
  cardBgColor?: string
  fontFamily?: string
}

export function UrlMediaFormEdit({ userId, product, templateId, accentColor, cardBgColor, fontFamily }: Props) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isUploadingCover, setIsUploadingCover] = useState(false)
  const coverInputRef = useRef<HTMLInputElement>(null)

  // Extract metadata
  const metadata = product.metadata as UrlMediaMetadata | undefined

  const {
    register,
    watch,
    setValue,
    formState: { isDirty },
  } = useForm<UrlMediaFormData>({
    resolver: zodResolver(urlMediaFormSchema),
    defaultValues: {
      title: product.title,
      description: product.description ?? '',
      coverImageUrl: product.cover_image_url ?? '',
      redirectUrl: metadata?.redirect_url ?? '',
    },
  })

  // Watch all values for live preview
  const watchedValues = watch()

  // Handle cover image upload
  const handleCoverSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      setIsUploadingCover(true)
      try {
        const publicUrl = await uploadCoverImage(userId, file)
        setValue('coverImageUrl', publicUrl, { shouldValidate: true, shouldDirty: true })
      } catch (err) {
        console.error('[UrlMediaFormEdit] Cover upload error:', err)
        setSubmitError('Image upload failed. Please try again.')
      } finally {
        setIsUploadingCover(false)
        e.target.value = ''
      }
    },
    [userId, setValue]
  )

  // Submit handler
  async function onSubmit(data: UrlMediaFormData) {
    setIsSubmitting(true)
    setSubmitError(null)

    const result = await updateProduct(product.id, {
      type: 'url_media',
      title: data.title,
      description: data.description || undefined,
      coverImageUrl: data.coverImageUrl,
      redirectUrl: data.redirectUrl,
    })

    if (result.error) {
      setSubmitError(result.error)
      setIsSubmitting(false)
      return
    }

    toast.success('Product updated')
    if (result.slug) {
      // Slug changed (title was updated) - navigate to the new URL
      router.replace(`/dashboard/products/${result.slug}/edit`)
    } else {
      router.refresh()
    }
    setIsSubmitting(false)
  }

  // Custom validation + toast errors
  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault()
    const values = watchedValues

    if (!values.coverImageUrl) {
      toast.error('Card image is required')
      return
    }
    if (!values.title?.trim()) {
      toast.error('Card title is required')
      return
    }
    if (!values.redirectUrl?.trim()) {
      toast.error('Enter a web address')
      return
    }

    try {
      new URL(values.redirectUrl)
    } catch {
      toast.error('That web address is not valid')
      return
    }

    onSubmit(values as UrlMediaFormData)
  }

  return (
    <div className="flex gap-8">
      {/* Form panel */}
      <div className="flex-1 min-w-0">
      <form onSubmit={handleFormSubmit} className="rounded-xl shadow-md bg-card p-6 space-y-6">
        {/* Card image upload */}
        <div className="space-y-1.5">
          <Label className="mb-1.5">Card image</Label>
          <button
            type="button"
            onClick={() => coverInputRef.current?.click()}
            disabled={isUploadingCover}
            className="w-full h-40 shadow-md rounded-lg flex flex-col items-center justify-center gap-2 hover:shadow-lg hover:bg-gray-50 transition-colors cursor-pointer overflow-hidden"
          >
            {isUploadingCover ? (
              <Loader2 className="size-8 animate-spin text-muted-foreground" />
            ) : watchedValues.coverImageUrl ? (
              <img
                src={watchedValues.coverImageUrl}
                alt="Card image"
                className="w-full h-full object-cover"
              />
            ) : (
              <>
                <ImagePlus className="size-8 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  Choose an image
                </span>
              </>
            )}
          </button>
          <input
            ref={coverInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleCoverSelect}
          />
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <Label htmlFor="url-media-title">Card title</Label>
          <Input
            id="url-media-title"
            placeholder="Name shown on the store card"
            autoComplete="off"
            {...register('title')}
          />
        </div>

        {/* Destination address */}
        <div className="space-y-1.5">
          <Label htmlFor="url-media-redirect">Web address</Label>
          <div className="relative">
            <ExternalLink className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              id="url-media-redirect"
              type="url"
              placeholder="https://example.com/your-link"
              className="pl-10"
              {...register('redirectUrl')}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            The card opens this address in the visitor&apos;s browser.
          </p>
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <Label htmlFor="url-media-description">
            Description{' '}
            <span className="text-muted-foreground font-normal">(optional)</span>
          </Label>
          <Textarea
            id="url-media-description"
            placeholder="One or two lines shown on the card"
            maxLength={500}
            {...register('description')}
          />
          <div className="flex justify-end">
            <span className="text-xs text-muted-foreground">
              {watchedValues.description?.length ?? 0}/500
            </span>
          </div>
        </div>

        {/* Error message */}
        {submitError && (
          <p className="text-sm text-destructive text-center">{submitError}</p>
        )}

        {/* Submit button */}
        <Button
          type="submit"
          size="lg"
          className="w-full bg-black hover:bg-gray-800"
          disabled={isSubmitting || isUploadingCover || !isDirty}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Saving...
            </>
          ) : (
            'Save changes'
          )}
        </Button>
      </form>
      </div>

      {/* Live preview in a phone frame; hidden on small screens */}
      <div className="hidden lg:block w-80 shrink-0">
        <IPhonePreview>
          <ProductCardPreviewContent
            product={{
              title: watchedValues.title,
              description: watchedValues.description,
              coverImageUrl: watchedValues.coverImageUrl,
              type: 'url_media',
            }}
            templateId={templateId}
            accentColor={accentColor}
            cardBgColor={cardBgColor}
            fontFamily={fontFamily}
          />
        </IPhonePreview>
      </div>
    </div>
  )
}
