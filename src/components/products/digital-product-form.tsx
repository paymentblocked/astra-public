'use client'

import { useState, useRef, useCallback } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useRouter } from 'next/navigation'
import { createProduct, updateProduct } from '@/lib/actions/products'
import { uploadCoverImage, uploadProductFile } from '@/lib/storage'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Switch } from '@/components/ui/switch'
import { IPhonePreview } from '@/components/my-store/iphone-preview'
import { ProductCardPreviewContent } from '@/components/my-store/product-card-preview-content'
import { ProductDetailPreviewContent } from '@/components/my-store/product-detail-preview-content'
import { RichTextEditor } from '@/components/ui/rich-text-editor'
import {
  Loader2,
  ImagePlus,
  Image,
  FileUp,
  Check,
  Plus,
  X,
  User,
  Mail,
  ExternalLink,
} from 'lucide-react'
import { toast } from 'sonner'

// Custom field types
const CUSTOM_FIELD_TYPES = [
  { value: 'phone' as const, label: 'Phone' },
  { value: 'text' as const, label: 'Text' },
  { value: 'multiple_choice' as const, label: 'Multiple choice' },
  { value: 'dropdown' as const, label: 'Dropdown' },
  { value: 'checkboxes' as const, label: 'Checkboxes' },
] as const

type CustomFieldType = 'phone' | 'text' | 'multiple_choice' | 'dropdown' | 'checkboxes'

const HAS_OPTIONS: CustomFieldType[] = ['multiple_choice', 'dropdown', 'checkboxes']

// Local form schema
const digitalProductFormSchema = z.object({
  title: z.string().max(50),
  thumbnailTitle: z.string().max(50).optional(),
  description: z.string().max(100).optional(),
  coverImageUrl: z.string(),
  callToAction: z.string().max(50).optional(),
  priceCents: z.number().min(0),
  fileUrl: z.string().optional(),
  productPageImageUrl: z.string().optional(),
  descriptionBody: z.string().max(2000).optional(),
  bottomTitle: z.string().max(100).optional(),
  discountPriceCents: z.number().min(0).optional(),
  isDiscountEnabled: z.boolean().optional(),
  customFields: z.array(
    z.object({
      id: z.string(),
      type: z.enum(['phone', 'text', 'multiple_choice', 'dropdown', 'checkboxes']),
      label: z.string().max(50),
      options: z.array(z.string()),
    })
  ),
  deliveryMode: z.enum(['file', 'url_redirect']),
  redirectUrl: z.string().optional(),
  redirectProductName: z.string().max(100).optional(),
})

type DigitalProductFormData = z.infer<typeof digitalProductFormSchema>

type DigitalProductMetadata = {
  thumbnail_title?: string
  call_to_action?: string
  product_page_image_url?: string
  description_body?: string
  bottom_title?: string
  discount_price_cents?: number
  custom_fields?: { type: CustomFieldType; label: string; options?: string[] }[]
  delivery_mode?: 'file' | 'url_redirect'
  redirect_url?: string | null
  redirect_product_name?: string | null
}

type Props = {
  userId: string
  mode?: 'create' | 'edit'
  product?: { id: string; title: string; description: string | null; cover_image_url: string | null; price_cents: number; metadata: Record<string, unknown>; product_files?: { file_name: string; file_url?: string }[] }
  templateId?: string
  accentColor?: string
  cardBgColor?: string
  fontFamily?: string
}

export function DigitalProductForm({
  userId,
  mode = 'create',
  product,
  templateId,
  accentColor,
  cardBgColor,
  fontFamily,
}: Props) {
  const isEdit = mode === 'edit' && !!product
  const meta = isEdit ? (product.metadata as DigitalProductMetadata) : undefined
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<'card' | 'product'>('card')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isUploadingCover, setIsUploadingCover] = useState(false)
  const [isUploadingProductPageImage, setIsUploadingProductPageImage] = useState(false)
  const [isUploadingFile, setIsUploadingFile] = useState(false)
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null)
  const [isDiscountEnabled, setIsDiscountEnabled] = useState(
    isEdit ? !!meta?.discount_price_cents : false
  )
  const coverInputRef = useRef<HTMLInputElement>(null)
  const productPageImageRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const {
    register,
    watch,
    setValue,
    control,
    formState: { errors },
  } = useForm<DigitalProductFormData>({
    resolver: zodResolver(digitalProductFormSchema),
    defaultValues: {
      title: isEdit ? product.title : '',
      thumbnailTitle: isEdit ? (meta?.thumbnail_title ?? '') : '',
      description: isEdit ? (product.description ?? '') : '',
      coverImageUrl: isEdit ? (product.cover_image_url ?? '') : '',
      callToAction: isEdit ? ((meta?.call_to_action as string) ?? 'Purchase') : 'Purchase',
      priceCents: isEdit ? product.price_cents : 0,
      fileUrl: isEdit && product.product_files?.[0] ? (product.product_files[0].file_url ?? '') : '',
      productPageImageUrl: isEdit ? (meta?.product_page_image_url ?? '') : '',
      descriptionBody: isEdit ? (meta?.description_body ?? '') : '',
      bottomTitle: isEdit ? (meta?.bottom_title ?? '') : '',
      discountPriceCents: isEdit ? (meta?.discount_price_cents ?? 0) : 0,
      isDiscountEnabled: isEdit ? !!meta?.discount_price_cents : false,
      customFields: isEdit && meta?.custom_fields
        ? meta.custom_fields.map((f) => ({ id: crypto.randomUUID(), type: f.type, label: f.label, options: f.options ?? [] }))
        : [],
      deliveryMode: isEdit ? (meta?.delivery_mode ?? 'file') : 'file',
      redirectUrl: isEdit ? (meta?.redirect_url ?? '') : '',
      redirectProductName: isEdit ? (meta?.redirect_product_name ?? '') : '',
    },
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'customFields',
  })

  const watchedValues = watch()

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
        console.error('[DigitalProductForm] Cover upload error:', err)
        setSubmitError('Image upload failed. Please try again.')
      } finally {
        setIsUploadingCover(false)
        e.target.value = ''
      }
    },
    [userId, setValue]
  )

  // Handle product page image upload
  const handleProductPageImageSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      setIsUploadingProductPageImage(true)
      try {
        const publicUrl = await uploadCoverImage(userId, file)
        setValue('productPageImageUrl', publicUrl, { shouldValidate: true })
      } catch (err) {
        console.error('[DigitalProductForm] Product page image upload error:', err)
        setSubmitError('Image upload failed. Please try again.')
      } finally {
        setIsUploadingProductPageImage(false)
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
        const result = await uploadProductFile(userId, file)
        setValue('fileUrl', result.url)
        setUploadedFileName(file.name)
      } catch (err) {
        console.error('[DigitalProductForm] File upload error:', err)
        setSubmitError('File upload failed. Please try again.')
      } finally {
        setIsUploadingFile(false)
        e.target.value = ''
      }
    },
    [userId, setValue]
  )

  // Add custom field
  function addCustomField(type: CustomFieldType) {
    append({
      id: crypto.randomUUID(),
      type,
      label: '',
      options: [],
    })
  }

  // Submit handler
  async function onSubmit(data: DigitalProductFormData) {
    setIsSubmitting(true)
    setSubmitError(null)

    const formPayload = {
      type: 'digital_product' as const,
      title: data.title,
      thumbnailTitle: data.thumbnailTitle || undefined,
      description: data.description || undefined,
      coverImageUrl: data.coverImageUrl,
      priceCents: data.priceCents,
      callToAction: data.callToAction || undefined,
      fileUrl: data.deliveryMode === 'file' ? data.fileUrl || undefined : undefined,
      productPageImageUrl: data.productPageImageUrl || undefined,
      descriptionBody: data.descriptionBody || undefined,
      bottomTitle: data.bottomTitle || undefined,
      discountPriceCents: isDiscountEnabled ? data.discountPriceCents : undefined,
      customFields: data.customFields.map((f) => ({
        type: f.type,
        label: f.label,
        options: f.options.length > 0 ? f.options : undefined,
      })),
      deliveryMode: data.deliveryMode,
      redirectUrl: data.deliveryMode === 'url_redirect' ? data.redirectUrl || undefined : undefined,
      redirectProductName: data.deliveryMode === 'url_redirect' ? data.redirectProductName || undefined : undefined,
    }

    const result = isEdit
      ? await updateProduct(product.id, formPayload)
      : await createProduct({ ...formPayload, userId })

    if (result.error) {
      setSubmitError(result.error)
      setIsSubmitting(false)
      return
    }

    if (isEdit) {
      toast.success('Product updated')
      const newSlug = 'slug' in result ? result.slug : undefined
      if (newSlug) {
        // Slug changed (title was updated) - navigate to the new URL
        router.replace(`/dashboard/products/${newSlug}/edit`)
      } else {
        router.refresh()
      }
      setIsSubmitting(false)
    } else {
      router.push('/dashboard/my-store')
    }
  }

  // Custom validation + toast errors
  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault()
    const values = watchedValues

    // Validate required fields and show toast for first missing one
    if (!values.coverImageUrl) {
      toast.error('Card image is required')
      setActiveTab('card')
      return
    }
    if (!values.thumbnailTitle?.trim()) {
      toast.error('Card title is required')
      setActiveTab('card')
      return
    }
    if (!values.title?.trim()) {
      toast.error('Add a title on the Page tab')
      setActiveTab('product')
      return
    }

    // Validate Product Page tab fields based on delivery mode
    if (values.deliveryMode === 'file' && !values.fileUrl) {
      toast.error('Upload a file, or switch delivery to Link')
      setActiveTab('product')
      return
    }
    if (values.deliveryMode === 'url_redirect' && !values.redirectUrl?.trim()) {
      toast.error('Enter the link buyers should receive')
      setActiveTab('product')
      return
    }

    // All validations passed, submit
    onSubmit(values as DigitalProductFormData)
  }

  return (
    <div className="flex gap-8">
      {/* Form panel */}
      <div className="flex-1 min-w-0">
        {/* Tab switcher */}
        <div className="flex gap-2 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab('card')}
            className={
              'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium border transition-colors cursor-pointer ' +
              (activeTab === 'card'
                ? 'border-black text-black bg-white'
                : 'border-gray-200 text-gray-500 hover:text-black')
            }
          >
            <Image className="size-4" /> Card
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('product')}
            className={
              'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium border transition-colors cursor-pointer ' +
              (activeTab === 'product'
                ? 'border-black text-black bg-white'
                : 'border-gray-200 text-gray-500 hover:text-black')
            }
          >
            <Mail className="size-4" /> Page
          </button>
        </div>

        <form onSubmit={handleFormSubmit}>
          {/* ── Card tab ── */}
          <div
            className={activeTab === 'card' ? 'block' : 'hidden'}
          >
            <div className="rounded-xl shadow-md bg-card p-6 space-y-8">
              {/* Step 1 — Card image */}
              <div className="space-y-3">
                <h3 className="text-base font-semibold">Step 1 — Card image <span className="text-black">*</span></h3>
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

              {/* Step 2 — Card details */}
              <div className="space-y-3">
                <h3 className="text-base font-semibold">Step 2 — Card details <span className="text-black">*</span></h3>

                {/* Card title */}
                <div className="space-y-1.5">
                  <Label htmlFor="dp-thumbnail-title">Card title</Label>
                  <Input
                    id="dp-thumbnail-title"
                    placeholder="Name shown on the store card"
                    maxLength={50}
                    autoComplete="off"
                    {...register('thumbnailTitle')}
                  />
                  <div className="flex justify-end">
                    <span className="text-xs text-muted-foreground">
                      {watchedValues.thumbnailTitle?.length ?? 0}/50
                    </span>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <Label htmlFor="dp-description">Description</Label>
                  <Textarea
                    id="dp-description"
                    placeholder="One or two lines shown on the card"
                    maxLength={100}
                    {...register('description')}
                  />
                  <div className="flex justify-end">
                    <span className="text-xs text-muted-foreground">
                      {watchedValues.description?.length ?? 0}/100
                    </span>
                  </div>
                </div>

                {/* Button text */}
                <div className="space-y-1.5">
                  <Label htmlFor="dp-cta">Button text</Label>
                  <Input
                    id="dp-cta"
                    placeholder="Button text"
                    maxLength={50}
                    autoComplete="off"
                    {...register('callToAction')}
                  />
                  <div className="flex justify-end">
                    <span className="text-xs text-muted-foreground">
                      {watchedValues.callToAction?.length ?? 0}/50
                    </span>
                  </div>
                </div>
              </div>

              {/* Next button */}
              <Button
                type="button"
                size="lg"
                className="w-full bg-black hover:bg-gray-800"
                onClick={() => setActiveTab('product')}
              >
                Next
              </Button>
            </div>
          </div>

          {/* ── Page tab ── */}
          <div
            className={activeTab === 'product' ? 'block' : 'hidden'}
          >
            <div className="rounded-xl shadow-md bg-card p-6 space-y-8">

              {/* Step 1 — Page image */}
              <div className="space-y-3">
                <h3 className="text-base font-semibold">Step 1 — Page image <span className="text-black">*</span></h3>
                <button
                  type="button"
                  onClick={() => productPageImageRef.current?.click()}
                  disabled={isUploadingProductPageImage}
                  className="w-full h-40 shadow-md rounded-lg flex flex-col items-center justify-center gap-2 hover:shadow-lg hover:bg-gray-50 transition-colors cursor-pointer overflow-hidden"
                >
                  {isUploadingProductPageImage ? (
                    <Loader2 className="size-8 animate-spin text-muted-foreground" />
                  ) : watchedValues.productPageImageUrl ? (
                    <img
                      src={watchedValues.productPageImageUrl}
                      alt="Page image"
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
                  ref={productPageImageRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleProductPageImageSelect}
                />
              </div>

              {/* Step 2 — Product page */}
              <div className="space-y-3">
                <h3 className="text-base font-semibold">Step 2 — Product page <span className="text-black">*</span></h3>

                {/* Title (shared with Card tab) */}
                <div className="space-y-1.5">
                  <Label htmlFor="dp-pp-title">Title</Label>
                  <Input
                    id="dp-pp-title"
                    placeholder="Heading on the product page"
                    maxLength={50}
                    autoComplete="off"
                    {...register('title')}
                  />
                  <div className="flex justify-end">
                    <span className="text-xs text-muted-foreground">
                      {watchedValues.title?.length ?? 0}/50
                    </span>
                  </div>
                </div>

                {/* Details */}
                <div className="space-y-1.5">
                  <Label htmlFor="dp-description-body">Details</Label>
                  <RichTextEditor
                    id="dp-description-body"
                    value={watchedValues.descriptionBody ?? ''}
                    onChange={(html) => setValue('descriptionBody', html)}
                    placeholder="What is included and who it is for"
                    maxLength={2000}
                  />
                </div>

                {/* Closing heading */}
                <div className="space-y-1.5">
                  <Label htmlFor="dp-bottom-title">Closing heading</Label>
                  <Input
                    id="dp-bottom-title"
                    placeholder="Optional"
                    maxLength={100}
                    autoComplete="off"
                    {...register('bottomTitle')}
                  />
                  <div className="flex justify-end">
                    <span className="text-xs text-muted-foreground">
                      {watchedValues.bottomTitle?.length ?? 0}/100
                    </span>
                  </div>
                </div>

                {/* Button text */}
                <div className="space-y-1.5">
                  <Label htmlFor="dp-pp-cta">Button text</Label>
                  <Input
                    id="dp-pp-cta"
                    placeholder="Button text"
                    maxLength={50}
                    autoComplete="off"
                    {...register('callToAction')}
                  />
                  <div className="flex justify-end">
                    <span className="text-xs text-muted-foreground">
                      {watchedValues.callToAction?.length ?? 0}/50
                    </span>
                  </div>
                </div>
              </div>

              {/* Step 3 — Price */}
              <div className="space-y-3">
                <h3 className="text-base font-semibold">Step 3 — Price <span className="text-black">*</span></h3>

                {/* Price (USD) */}
                <div className="space-y-1.5">
                  <Label htmlFor="dp-price">Price (USD)</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                      $
                    </span>
                    <Input
                      id="dp-price"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      className="pl-7"
                      value={watchedValues.priceCents > 0 ? (watchedValues.priceCents / 100).toFixed(2) : ''}
                      onChange={(e) => {
                        const dollars = parseFloat(e.target.value)
                        const cents = isNaN(dollars) ? 0 : Math.round(dollars * 100)
                        setValue('priceCents', cents, { shouldValidate: true })
                      }}
                    />
                  </div>
                </div>

                {/* Sale price toggle */}
                <div className="flex items-center justify-between">
                  <Label htmlFor="dp-discount-toggle">Sale price</Label>
                  <Switch
                    id="dp-discount-toggle"
                    checked={isDiscountEnabled}
                    onCheckedChange={(checked) => {
                      setIsDiscountEnabled(checked)
                      if (!checked) {
                        setValue('discountPriceCents', 0)
                      }
                    }}
                  />
                </div>

                {/* Sale price input */}
                {isDiscountEnabled && (
                  <div className="space-y-1.5">
                    <Label htmlFor="dp-discount-price">Sale price (USD)</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                        $
                      </span>
                      <Input
                        id="dp-discount-price"
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        className="pl-7"
                        value={watchedValues.discountPriceCents && watchedValues.discountPriceCents > 0 ? (watchedValues.discountPriceCents / 100).toFixed(2) : ''}
                        onChange={(e) => {
                          const dollars = parseFloat(e.target.value)
                          const cents = isNaN(dollars) ? 0 : Math.round(dollars * 100)
                          setValue('discountPriceCents', cents, { shouldValidate: true })
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Step 4 — Buyer details */}
              <div className="space-y-3">
                <h3 className="text-base font-semibold">Step 4 — Buyer details <span className="text-black">*</span></h3>

                {/* Default fields: Name and Email */}
                <div className="space-y-2">
                  <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
                    <User className="size-4 text-gray-400" />
                    <span className="text-sm text-gray-500 flex-1">Name</span>
                    <span className="text-xs text-gray-400">Always collected</span>
                  </div>
                  <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
                    <Mail className="size-4 text-gray-400" />
                    <span className="text-sm text-gray-500 flex-1">Email</span>
                    <span className="text-xs text-gray-400">Always collected</span>
                  </div>
                </div>

                {/* Dynamic custom fields */}
                {fields.map((field, index) => (
                  <div
                    key={field.id}
                    className="rounded-lg border border-gray-200 p-3 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-gray-500 bg-gray-100 rounded-full px-2 py-0.5 capitalize">
                        {field.type.replace('_', ' ')}
                      </span>
                      <div className="flex-1" />
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        className="text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                    <Input
                      placeholder="Field label"
                      {...register(`customFields.${index}.label`)}
                    />
                    {HAS_OPTIONS.includes(field.type) && (
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">
                          Options (one per line)
                        </Label>
                        <Textarea
                          placeholder={"Option 1\nOption 2\nOption 3"}
                          rows={3}
                          value={watchedValues.customFields?.[index]?.options?.join('\n') ?? ''}
                          onChange={(e) => {
                            const opts = e.target.value
                              .split('\n')
                              .map((o) => o.trimStart())
                            setValue(`customFields.${index}.options`, opts)
                          }}
                        />
                      </div>
                    )}
                  </div>
                ))}

                {/* Add Field dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                    >
                      <Plus className="size-4" />
                      Add field
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    {CUSTOM_FIELD_TYPES.map((ft) => (
                      <DropdownMenuItem
                        key={ft.value}
                        onClick={() => addCustomField(ft.value)}
                        className="cursor-pointer"
                      >
                        {ft.label}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Step 5 — File */}
              <div className="space-y-3">
                <h3 className="text-base font-semibold">Step 5 — File <span className="text-black">*</span></h3>

                {/* Delivery mode pill toggle */}
                <div className="flex gap-1 p-1 bg-gray-100 rounded-full w-fit">
                  <button
                    type="button"
                    onClick={() => setValue('deliveryMode', 'file')}
                    className={
                      'rounded-full px-4 py-1.5 text-sm font-medium transition-colors cursor-pointer ' +
                      (watchedValues.deliveryMode === 'file'
                        ? 'bg-black text-white'
                        : 'bg-transparent text-gray-600 hover:text-black')
                    }
                  >
                    File
                  </button>
                  <button
                    type="button"
                    onClick={() => setValue('deliveryMode', 'url_redirect')}
                    className={
                      'rounded-full px-4 py-1.5 text-sm font-medium transition-colors cursor-pointer ' +
                      (watchedValues.deliveryMode === 'url_redirect'
                        ? 'bg-black text-white'
                        : 'bg-transparent text-gray-600 hover:text-black')
                    }
                  >
                    Link
                  </button>
                </div>

                {/* File upload mode */}
                {watchedValues.deliveryMode === 'file' && (
                  <div className="space-y-3">
                    {uploadedFileName ? (
                      <div className="flex items-center gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3">
                        <Check className="size-5 text-green-600" />
                        <span className="text-sm text-green-800 flex-1 truncate">
                          {uploadedFileName}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setUploadedFileName(null)
                            setValue('fileUrl', '')
                          }}
                          className="text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
                        >
                          <X className="size-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploadingFile}
                        className="w-full h-32 shadow-md rounded-lg flex flex-col items-center justify-center gap-2 hover:shadow-lg hover:bg-gray-50 transition-colors cursor-pointer"
                      >
                        {isUploadingFile ? (
                          <Loader2 className="size-8 animate-spin text-muted-foreground" />
                        ) : (
                          <>
                            <FileUp className="size-8 text-muted-foreground" />
                            <span className="text-sm text-muted-foreground">
                              Choose a file
                            </span>
                          </>
                        )}
                      </button>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="hidden"
                      onChange={handleFileSelect}
                    />
                  </div>
                )}

                {/* Link delivery mode */}
                {watchedValues.deliveryMode === 'url_redirect' && (
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="dp-redirect-url">Link</Label>
                      <div className="relative">
                        <ExternalLink className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                        <Input
                          id="dp-redirect-url"
                          type="url"
                          placeholder="https://example.com/your-resource"
                          className="pl-10"
                          {...register('redirectUrl')}
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="dp-redirect-name">Link label</Label>
                      <Input
                        id="dp-redirect-name"
                        placeholder="Name shown to the buyer"
                        maxLength={100}
                        autoComplete="off"
                        {...register('redirectProductName')}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Error message */}
              {submitError && (
                <p className="text-sm text-destructive text-center">
                  {submitError}
                </p>
              )}

              {/* Back / Publish buttons */}
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="flex-1"
                  onClick={() => setActiveTab('card')}
                >
                  Back
                </Button>
                <Button
                  type="submit"
                  size="lg"
                  className="flex-1 bg-black hover:bg-gray-800"
                  disabled={isSubmitting || isUploadingCover || isUploadingProductPageImage || isUploadingFile}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      {isEdit ? 'Updating...' : 'Publishing...'}
                    </>
                  ) : (
                    isEdit ? 'Update' : 'Publish'
                  )}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* Live preview in a phone frame; hidden on small screens */}
      <div className="hidden lg:block w-80 shrink-0">
        <IPhonePreview>
          {activeTab === 'card' ? (
            <ProductCardPreviewContent
              product={{
                title: watchedValues.title,
                thumbnailTitle: watchedValues.thumbnailTitle,
                description: watchedValues.description,
                coverImageUrl: watchedValues.coverImageUrl,
                callToAction: watchedValues.callToAction,
                type: 'digital_product',
              }}
              templateId={templateId}
              accentColor={accentColor}
              cardBgColor={cardBgColor}
              fontFamily={fontFamily}
            />
          ) : (
            <ProductDetailPreviewContent
              product={{
                title: watchedValues.title,
                description: watchedValues.description,
                coverImageUrl: watchedValues.coverImageUrl,
                productPageImageUrl: watchedValues.productPageImageUrl,
                descriptionBody: watchedValues.descriptionBody,
                bottomTitle: watchedValues.bottomTitle,
                priceCents: watchedValues.priceCents,
                discountPriceCents: isDiscountEnabled ? watchedValues.discountPriceCents : undefined,
                callToAction: watchedValues.callToAction,
                type: 'digital_product',
              }}
              templateId={templateId}
              accentColor={accentColor}
              fontFamily={fontFamily}
            />
          )}
        </IPhonePreview>
      </div>
    </div>
  )
}
