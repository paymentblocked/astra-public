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
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { IPhonePreview } from '@/components/my-store/iphone-preview'
import { ProductCardPreviewContent } from '@/components/my-store/product-card-preview-content'
import { Loader2, ImagePlus, Video, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import type { Product, WebinarMetadata } from '@/types/products'

// Webinar-specific form schema
const webinarFormSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  description: z.string().max(500).optional(),
  coverImageUrl: z.string().url('Card image is required'),
  priceCents: z.number().min(0),
  scheduledDate: z.string().min(1, 'Date is required'),
  scheduledTime: z.string().min(1, 'Time is required'),
  durationMinutes: z.number().min(15, 'Minimum 15 minutes').max(480, 'Maximum 8 hours'),
  meetingProvider: z.enum(['zoom', 'google_meet']).nullable(),
})

type WebinarFormData = z.infer<typeof webinarFormSchema>

const DURATION_OPTIONS = [
  { value: 15, label: '15 minutes' },
  { value: 30, label: '30 minutes' },
  { value: 45, label: '45 minutes' },
  { value: 60, label: '1 hour' },
  { value: 90, label: '1.5 hours' },
  { value: 120, label: '2 hours' },
  { value: 180, label: '3 hours' },
  { value: 240, label: '4 hours' },
]

type Props = {
  userId: string
  product: Product
  templateId?: string
  accentColor?: string
  cardBgColor?: string
  fontFamily?: string
}

export function WebinarFormEdit({ userId, product, templateId, accentColor, cardBgColor, fontFamily }: Props) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isUploadingCover, setIsUploadingCover] = useState(false)
  const coverInputRef = useRef<HTMLInputElement>(null)

  // Extract metadata
  const metadata = product.metadata as WebinarMetadata | undefined

  // Parse scheduled date/time from ISO string
  const parseScheduledDateTime = (isoString?: string) => {
    if (!isoString) return { date: '', time: '' }
    try {
      const dt = new Date(isoString)
      const date = dt.toISOString().split('T')[0]
      const time = dt.toTimeString().slice(0, 5)
      return { date, time }
    } catch {
      return { date: '', time: '' }
    }
  }

  const { date: initialDate, time: initialTime } = parseScheduledDateTime(metadata?.scheduled_at)
  const initialProvider = metadata?.meeting_provider ?? null

  const [isFreeToggle, setIsFreeToggle] = useState(product.price_cents === 0)
  const [selectedProvider, setSelectedProvider] = useState<'zoom' | 'google_meet' | null>(initialProvider)

  // This form does not check provider connections, so the provider is treated as not connected
  const providerConnected = false

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<WebinarFormData>({
    resolver: zodResolver(webinarFormSchema),
    defaultValues: {
      title: product.title,
      description: product.description ?? '',
      coverImageUrl: product.cover_image_url ?? '',
      priceCents: product.price_cents,
      scheduledDate: initialDate,
      scheduledTime: initialTime,
      durationMinutes: metadata?.duration_minutes ?? 60,
      meetingProvider: initialProvider,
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
        console.error('[WebinarFormEdit] Cover upload error:', err)
        setSubmitError('Image upload failed. Please try again.')
      } finally {
        setIsUploadingCover(false)
        e.target.value = ''
      }
    },
    [userId, setValue]
  )

  // Combine date and time into ISO 8601 string
  function combineDateTime(date: string, time: string): string {
    if (!date || !time) return ''
    return new Date(`${date}T${time}`).toISOString()
  }

  // Get scheduled ISO string for preview
  const scheduledAt = watchedValues.scheduledDate && watchedValues.scheduledTime
    ? combineDateTime(watchedValues.scheduledDate, watchedValues.scheduledTime)
    : undefined

  // Submit handler
  async function onSubmit(data: WebinarFormData) {
    setIsSubmitting(true)
    setSubmitError(null)

    const scheduledAtValue = combineDateTime(data.scheduledDate, data.scheduledTime)

    const result = await updateProduct(product.id, {
      type: 'webinar',
      title: data.title,
      description: data.description || undefined,
      coverImageUrl: data.coverImageUrl,
      priceCents: isFreeToggle ? 0 : data.priceCents,
      scheduledAt: scheduledAtValue,
      durationMinutes: data.durationMinutes,
      meetingProvider: selectedProvider,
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

  return (
    <div className="flex gap-8">
      {/* Form panel */}
      <div className="flex-1 min-w-0">
      <form onSubmit={handleSubmit(onSubmit)} className="rounded-xl shadow-md bg-card p-6 space-y-6">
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
          {errors.coverImageUrl && (
            <p className="text-sm text-destructive">
              {errors.coverImageUrl.message}
            </p>
          )}
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <Label htmlFor="webinar-title">Card title</Label>
          <Input
            id="webinar-title"
            placeholder="Name shown on the store card"
            autoComplete="off"
            {...register('title')}
          />
          {errors.title && (
            <p className="text-sm text-destructive">{errors.title.message}</p>
          )}
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <Label htmlFor="webinar-description">
            Description{' '}
            <span className="text-muted-foreground font-normal">(optional)</span>
          </Label>
          <Textarea
            id="webinar-description"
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

        {/* Price toggle */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="mb-0">Price</Label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Free</span>
              <Switch
                checked={!isFreeToggle}
                onCheckedChange={(checked) => {
                  setIsFreeToggle(!checked)
                  if (!checked) {
                    setValue('priceCents', 0, { shouldDirty: true })
                  }
                }}
              />
              <span className="text-sm text-muted-foreground">Paid</span>
            </div>
          </div>

          {!isFreeToggle && (
            <div className="space-y-1.5">
              <Label htmlFor="webinar-price">Price (USD)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  $
                </span>
                <Input
                  id="webinar-price"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  className="pl-7"
                  value={watchedValues.priceCents > 0 ? (watchedValues.priceCents / 100).toFixed(2) : ''}
                  onChange={(e) => {
                    const dollars = parseFloat(e.target.value)
                    const cents = isNaN(dollars) ? 0 : Math.round(dollars * 100)
                    setValue('priceCents', cents, { shouldValidate: true, shouldDirty: true })
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Date and Time */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="webinar-date">Date</Label>
            <Input
              id="webinar-date"
              type="date"
              min={new Date().toISOString().split('T')[0]}
              {...register('scheduledDate')}
            />
            {errors.scheduledDate && (
              <p className="text-sm text-destructive">
                {errors.scheduledDate.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="webinar-time">Time</Label>
            <Input
              id="webinar-time"
              type="time"
              {...register('scheduledTime')}
            />
            {errors.scheduledTime && (
              <p className="text-sm text-destructive">
                {errors.scheduledTime.message}
              </p>
            )}
          </div>
        </div>

        {/* Duration */}
        <div className="space-y-1.5">
          <Label htmlFor="webinar-duration">Duration</Label>
          <Select
            defaultValue={String(metadata?.duration_minutes ?? 60)}
            onValueChange={(val) =>
              setValue('durationMinutes', parseInt(val, 10), { shouldValidate: true, shouldDirty: true })
            }
          >
            <SelectTrigger id="webinar-duration">
              <SelectValue placeholder="Select duration" />
            </SelectTrigger>
            <SelectContent>
              {DURATION_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value.toString()}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.durationMinutes && (
            <p className="text-sm text-destructive">
              {errors.durationMinutes.message}
            </p>
          )}
        </div>

        {/* Meeting provider selection */}
        <div className="space-y-3">
          <Label>Meeting provider</Label>
          <div className="grid grid-cols-2 gap-3">
            {/* Zoom option */}
            <button
              type="button"
              onClick={() => setSelectedProvider('zoom')}
              className={`flex items-center gap-3 rounded-lg border-2 p-4 cursor-pointer transition-colors ${
                selectedProvider === 'zoom'
                  ? 'border-black bg-gray-50'
                  : 'border-border hover:border-gray-400'
              }`}
            >
              <Video className="size-5 text-blue-600" />
              <div className="text-left">
                <p className="font-medium text-sm">Zoom</p>
              </div>
            </button>

            {/* Google Meet option */}
            <button
              type="button"
              onClick={() => setSelectedProvider('google_meet')}
              className={`flex items-center gap-3 rounded-lg border-2 p-4 cursor-pointer transition-colors ${
                selectedProvider === 'google_meet'
                  ? 'border-black bg-gray-50'
                  : 'border-border hover:border-gray-400'
              }`}
            >
              <Video className="size-5 text-green-600" />
              <div className="text-left">
                <p className="font-medium text-sm">Google Meet</p>
              </div>
            </button>
          </div>

          {/* Notice shown when the selected provider is not connected */}
          {selectedProvider && !providerConnected && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800">
              <AlertCircle className="size-5 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium">
                  {selectedProvider === 'zoom' ? 'Zoom' : 'Google Meet'} is not connected
                </p>
                <p className="text-amber-700 mt-0.5">
                  Connect it under{' '}
                  <a
                    href="/dashboard/settings/integrations"
                    className="underline hover:text-amber-900"
                  >
                    Settings &gt; Integrations
                  </a>
                  .
                </p>
              </div>
            </div>
          )}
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
              priceCents: isFreeToggle ? 0 : watchedValues.priceCents,
              type: 'webinar',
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
