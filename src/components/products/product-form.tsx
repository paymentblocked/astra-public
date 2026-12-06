'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { useForm, Controller, type UseFormReturn } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  productSchema,
  type ProductFormSchema,
} from '@/lib/validations/products'
import { createProduct, updateProduct } from '@/lib/actions/products'
import { uploadCoverImage } from '@/lib/storage'
import { uploadProductFile } from '@/lib/storage'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Switch } from '@/components/ui/switch'
import { Loader2, ImagePlus, FileUp, Check } from 'lucide-react'
import type { ProductFormData } from '@/types/products'

/**
 * Warns the user before leaving the page if there are unsaved changes.
 */
function useUnsavedChangesWarning(isDirty: boolean) {
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [isDirty])
}

type Props = {
  userId: string
  onSuccess: (productId: string, title: string, newSlug?: string) => void
  initialData?: ProductFormData
  submitLabel?: string
  autoPublish?: boolean
  mode?: 'create' | 'edit'
  productId?: string // Required for edit mode
  externalForm?: UseFormReturn<ProductFormSchema> // For parent-controlled form
  children?: React.ReactNode // For additional content like file upload
  hideTypeSelector?: boolean // Hide type selector when type is pre-determined by route
}

export function ProductForm({
  userId,
  onSuccess,
  initialData,
  submitLabel = 'Create product',
  autoPublish = false,
  mode = 'create',
  productId,
  externalForm,
  children,
  hideTypeSelector = false,
}: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  // Cover image upload state
  const [isUploadingCover, setIsUploadingCover] = useState(false)
  const coverInputRef = useRef<HTMLInputElement>(null)

  // Product file upload state
  const [isUploadingFile, setIsUploadingFile] = useState(false)
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const defaultValues: ProductFormSchema = initialData
    ? initialData.type === 'digital_product'
      ? {
          type: 'digital_product',
          title: initialData.title,
          description: initialData.description ?? '',
          coverImageUrl: initialData.coverImageUrl,
          priceCents: initialData.priceCents,
          callToAction: initialData.callToAction ?? '',
          fileUrl: initialData.fileUrl ?? '',
        }
      : initialData.type === 'collect_emails'
        ? {
            type: 'collect_emails',
            title: initialData.title,
            description: initialData.description ?? '',
            coverImageUrl: initialData.coverImageUrl ?? '',
            callToAction: initialData.callToAction ?? '',
          }
        : {
            // url_media and webinar have their own forms; start from an empty download
            type: 'digital_product',
            title: '',
            description: '',
            coverImageUrl: '',
            priceCents: 0,
            callToAction: '',
            fileUrl: '',
          }
    : {
        type: 'digital_product',
        title: '',
        description: '',
        coverImageUrl: '',
        priceCents: 0,
        callToAction: '',
        fileUrl: '',
      }

  const internalForm = useForm<ProductFormSchema>({
    resolver: zodResolver(productSchema),
    mode: 'onChange',
    defaultValues,
  })

  // Use external form if provided, otherwise use internal form
  const form = externalForm ?? internalForm

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    formState: { errors, isDirty },
  } = form

  // Unsaved changes warning in edit mode
  useUnsavedChangesWarning(mode === 'edit' && isDirty)

  const productType = watch('type')
  const coverImageUrl = watch('coverImageUrl')
  const description = watch('description')
  const priceCents =
    productType === 'digital_product'
      ? (watch as (name: 'priceCents') => number)('priceCents')
      : 0
  const [isFreeToggle, setIsFreeToggle] = useState(
    initialData?.type === 'digital_product'
      ? initialData.priceCents === 0
      : true
  )

  // Handle cover image upload
  const handleCoverSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      setIsUploadingCover(true)
      try {
        const publicUrl = await uploadCoverImage(userId, file)
        setValue('coverImageUrl', publicUrl, { shouldValidate: true })
      } catch (err) {
        console.error('[ProductForm] Cover upload error:', err)
        setSubmitError('Image upload failed. Please try again.')
      } finally {
        setIsUploadingCover(false)
        e.target.value = ''
      }
    },
    [userId, setValue]
  )

  // Handle product file upload
  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      setIsUploadingFile(true)
      try {
        const { url } = await uploadProductFile(userId, file)
        setValue('fileUrl' as 'fileUrl', url, { shouldValidate: true })
        setUploadedFileName(file.name)
      } catch (err) {
        console.error('[ProductForm] File upload error:', err)
        setSubmitError('File upload failed. Please try again.')
      } finally {
        setIsUploadingFile(false)
        e.target.value = ''
      }
    },
    [userId, setValue]
  )

  // Submit handler
  async function onSubmit(data: ProductFormSchema) {
    setIsSubmitting(true)
    setSubmitError(null)

    if (mode === 'edit' && productId) {
      // Edit mode: call updateProduct (only digital_product and collect_emails supported in this form)
      let payload: Partial<ProductFormData> & { type: ProductFormData['type'] }
      if (data.type === 'digital_product') {
        payload = {
          type: 'digital_product',
          title: data.title,
          description: data.description || undefined,
          coverImageUrl: data.coverImageUrl,
          priceCents: isFreeToggle ? 0 : data.priceCents,
          callToAction: data.callToAction || undefined,
        }
      } else if (data.type === 'collect_emails') {
        payload = {
          type: 'collect_emails',
          title: data.title,
          description: data.description || undefined,
          coverImageUrl: data.coverImageUrl,
          callToAction: data.callToAction || undefined,
        }
      } else {
        // Only downloads and email signups are editable in this form
        setSubmitError('This product type cannot be edited in this form.')
        setIsSubmitting(false)
        return
      }

      const result = await updateProduct(productId, payload)

      if (result.error) {
        setSubmitError(result.error)
        setIsSubmitting(false)
        return
      }

      onSuccess(productId, data.title, result.slug)
      setIsSubmitting(false)
    } else {
      // Create mode: call createProduct
      const payload: ProductFormData & { userId: string; isOnboarding?: boolean } =
        data.type === 'digital_product'
          ? {
              type: 'digital_product',
              title: data.title,
              description: data.description || undefined,
              coverImageUrl: data.coverImageUrl,
              priceCents: isFreeToggle ? 0 : data.priceCents,
              callToAction: data.callToAction || undefined,
              fileUrl: data.fileUrl || undefined,
              userId,
              isOnboarding: autoPublish,
            }
          : data.type === 'collect_emails'
            ? {
                type: 'collect_emails',
                title: data.title,
                description: data.description || undefined,
                coverImageUrl: data.coverImageUrl || '',
                callToAction: data.callToAction || undefined,
                userId,
                isOnboarding: autoPublish,
              }
            : {
                // Other types are never submitted from this form
                type: 'digital_product',
                title: data.title,
                description: data.description || undefined,
                coverImageUrl: '',
                priceCents: 0,
                userId,
                isOnboarding: autoPublish,
              }

      const result = await createProduct(payload)

      if (result.error) {
        setSubmitError(result.error)
        setIsSubmitting(false)
        return
      }

      if (result.productId) {
        onSuccess(result.productId, data.title)
      }
    }
  }

  const isUploading = isUploadingCover || isUploadingFile

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Product type selection - hidden when type is pre-determined by route */}
      {!hideTypeSelector && (
        <div className="space-y-3">
          <Label className="mb-1.5">Product type</Label>
          <Controller
            control={control}
            name="type"
            render={({ field }) => (
              <RadioGroup
                value={field.value}
                onValueChange={(val) => {
                  field.onChange(val)
                  // Reset type-specific fields when switching
                  if (val === 'collect_emails') {
                    // Keep common fields, clear digital-specific
                  } else {
                    setValue('priceCents' as 'priceCents', 0)
                    setIsFreeToggle(true)
                  }
                }}
                className="grid grid-cols-2 gap-3"
              >
                <label
                  className={`flex items-center gap-3 rounded-lg border-2 p-4 cursor-pointer transition-colors ${
                    productType === 'digital_product'
                      ? 'border-black bg-gray-50'
                      : 'border-border hover:border-gray-400'
                  }`}
                >
                  <RadioGroupItem value="digital_product" />
                  <div>
                    <p className="font-medium text-sm">Download</p>
                    <p className="text-xs text-muted-foreground">
                      A file buyers receive
                    </p>
                  </div>
                </label>
                <label
                  className={`flex items-center gap-3 rounded-lg border-2 p-4 cursor-pointer transition-colors ${
                    productType === 'collect_emails'
                      ? 'border-black bg-gray-50'
                      : 'border-border hover:border-gray-400'
                  }`}
                >
                  <RadioGroupItem value="collect_emails" />
                  <div>
                    <p className="font-medium text-sm">Email signup</p>
                    <p className="text-xs text-muted-foreground">
                      A free form that saves contacts
                    </p>
                  </div>
                </label>
              </RadioGroup>
            )}
          />
        </div>
      )}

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
          ) : coverImageUrl ? (
            <img
              src={coverImageUrl}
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
        <Label htmlFor="product-title" className="mb-1.5">
          Title
        </Label>
        <Input
          id="product-title"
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
        <Label htmlFor="product-description" className="mb-1.5">
          Description{' '}
          <span className="text-muted-foreground font-normal">(optional)</span>
        </Label>
        <Textarea
          id="product-description"
          placeholder="One or two lines shown on the card"
          maxLength={500}
          {...register('description')}
        />
        <div className="flex justify-end">
          <span className="text-xs text-muted-foreground">
            {description?.length ?? 0}/500
          </span>
        </div>
      </div>

      {/* Digital product specific: Price toggle + file upload */}
      {productType === 'digital_product' && (
        <>
          {/* Free / Paid toggle */}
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
                      setValue('priceCents' as 'priceCents', 0)
                    }
                  }}
                />
                <span className="text-sm text-muted-foreground">Paid</span>
              </div>
            </div>

            {!isFreeToggle && (
              <div className="space-y-1.5">
                <Label htmlFor="product-price" className="mb-1.5">
                  Price (USD)
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    $
                  </span>
                  <Input
                    id="product-price"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    className="pl-7"
                    value={priceCents > 0 ? (priceCents / 100).toFixed(2) : ''}
                    onChange={(e) => {
                      const dollars = parseFloat(e.target.value)
                      const cents = isNaN(dollars)
                        ? 0
                        : Math.round(dollars * 100)
                      setValue('priceCents' as 'priceCents', cents, {
                        shouldValidate: true,
                      })
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* File upload (optional) - only shown in create mode without external form */}
          {mode === 'create' && !externalForm && (
            <div className="space-y-1.5">
              <Label className="mb-1.5">
                File{' '}
                <span className="text-muted-foreground font-normal">
                  (optional)
                </span>
              </Label>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingFile}
                className="w-full shadow-md rounded-lg py-4 flex flex-col items-center justify-center gap-2 hover:shadow-lg hover:bg-gray-50 transition-colors cursor-pointer"
              >
                {isUploadingFile ? (
                  <Loader2 className="size-6 animate-spin text-muted-foreground" />
                ) : uploadedFileName ? (
                  <div className="flex items-center gap-2 text-green-600">
                    <Check className="size-5" />
                    <span className="text-sm font-medium">{uploadedFileName}</span>
                  </div>
                ) : (
                  <>
                    <FileUp className="size-6 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">
                      Choose a file
                    </span>
                  </>
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleFileSelect}
              />
            </div>
          )}
        </>
      )}

      {/* Call to action */}
      <div className="space-y-1.5">
        <Label htmlFor="product-cta" className="mb-1.5">
          Button text{' '}
          <span className="text-muted-foreground font-normal">(optional)</span>
        </Label>
        <Input
          id="product-cta"
          placeholder="Button text"
          autoComplete="off"
          {...register('callToAction')}
        />
      </div>

      {/* Children slot (e.g. FileUploadZone in edit mode) */}
      {children}

      {/* Error */}
      {submitError && (
        <p className="text-sm text-destructive text-center">{submitError}</p>
      )}

      {/* Submit */}
      <Button
        type="submit"
        size="lg"
        className="w-full bg-black hover:bg-gray-800"
        disabled={isSubmitting || isUploading}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            {mode === 'edit' ? 'Saving...' : 'Creating...'}
          </>
        ) : (
          submitLabel
        )}
      </Button>
    </form>
  )
}
