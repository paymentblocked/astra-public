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
import { IPhonePreview } from '@/components/my-store/iphone-preview'
import { ProductCardPreviewContent } from '@/components/my-store/product-card-preview-content'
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
const collectEmailsFormSchema = z.object({
  title: z.string(),
  description: z.string().max(100).optional(),
  coverImageUrl: z.string(),
  callToAction: z.string().max(50).optional(),
  customFields: z.array(
    z.object({
      id: z.string(),
      type: z.enum(['phone', 'text', 'multiple_choice', 'dropdown', 'checkboxes']),
      label: z.string().max(50),
      options: z.array(z.string()),
    })
  ),
  deliveryMode: z.enum(['file', 'url_redirect']),
  attachmentUrl: z.string().optional(),
  redirectUrl: z.string().optional(),
  redirectProductName: z.string().max(100).optional(),
})

type CollectEmailsFormData = z.infer<typeof collectEmailsFormSchema>

type CollectEmailsMetadata = {
  call_to_action?: string
  custom_fields?: { type: 'phone' | 'text' | 'multiple_choice' | 'dropdown' | 'checkboxes'; label: string; options?: string[] }[]
  delivery_mode?: 'file' | 'url_redirect'
  attachment_url?: string | null
  redirect_url?: string | null
  redirect_product_name?: string | null
}

type Props = {
  userId: string
  mode?: 'create' | 'edit'
  product?: { id: string; title: string; description: string | null; cover_image_url: string | null; metadata: Record<string, unknown> }
  templateId?: string
  accentColor?: string
  cardBgColor?: string
  fontFamily?: string
}

export function CollectEmailsForm({
  userId,
  mode = 'create',
  product,
  templateId,
  accentColor,
  cardBgColor,
  fontFamily,
}: Props) {
  const isEdit = mode === 'edit' && !!product
  const meta = isEdit ? (product.metadata as CollectEmailsMetadata) : undefined
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<'card' | 'product'>('card')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isUploadingCover, setIsUploadingCover] = useState(false)
  const [isUploadingFile, setIsUploadingFile] = useState(false)
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    formState: { errors },
  } = useForm<CollectEmailsFormData>({
    resolver: zodResolver(collectEmailsFormSchema),
    defaultValues: {
      title: isEdit ? product.title : '',
      description: isEdit ? (product.description ?? '') : '',
      coverImageUrl: isEdit ? (product.cover_image_url ?? '') : '',
      callToAction: isEdit ? (meta?.call_to_action ?? 'Sign up') : 'Sign up',
      customFields: isEdit && meta?.custom_fields
        ? meta.custom_fields.map((f) => ({ id: crypto.randomUUID(), type: f.type, label: f.label, options: f.options ?? [] }))
        : [],
      deliveryMode: isEdit ? (meta?.delivery_mode ?? 'file') : 'file',
      attachmentUrl: isEdit ? (meta?.attachment_url ?? '') : '',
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
        console.error('[CollectEmailsForm] Cover upload error:', err)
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
        const result = await uploadProductFile(userId, file)
        setValue('attachmentUrl', result.url)
        setUploadedFileName(file.name)
      } catch (err) {
        console.error('[CollectEmailsForm] File upload error:', err)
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

  // Custom form submit handler with toast validation
  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault()
    const values = watchedValues

    // Validate required fields and show toast for first missing one
    if (!values.coverImageUrl) {
      toast.error('Card image is required')
      setActiveTab('card')
      return
    }
    if (!values.title?.trim()) {
      toast.error('Card title is required')
      setActiveTab('card')
      return
    }

    // Validate Product tab fields based on delivery mode
    if (values.deliveryMode === 'file' && !values.attachmentUrl) {
      toast.error('Upload a file, or switch delivery to Link')
      setActiveTab('product')
      return
    }
    if (values.deliveryMode === 'url_redirect' && !values.redirectUrl?.trim()) {
      toast.error('Enter the link subscribers should receive')
      setActiveTab('product')
      return
    }

    // All validations passed, submit
    onSubmit(values as CollectEmailsFormData)
  }

  // Submit handler
  async function onSubmit(data: CollectEmailsFormData) {
    setIsSubmitting(true)
    setSubmitError(null)

    const formPayload = {
      type: 'collect_emails' as const,
      title: data.title,
      description: data.description || undefined,
      coverImageUrl: data.coverImageUrl,
      callToAction: data.callToAction || undefined,
      customFields: data.customFields.map((f) => ({
        type: f.type,
        label: f.label,
        options: f.options.length > 0 ? f.options : undefined,
      })),
      deliveryMode: data.deliveryMode,
      attachmentUrl:
        data.deliveryMode === 'file' ? data.attachmentUrl || undefined : undefined,
      redirectUrl:
        data.deliveryMode === 'url_redirect'
          ? data.redirectUrl || undefined
          : undefined,
      redirectProductName:
        data.deliveryMode === 'url_redirect'
          ? data.redirectProductName || undefined
          : undefined,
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
            <Mail className="size-4" /> Delivery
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

                {/* Title */}
                <div className="space-y-1.5">
                  <Label htmlFor="ce-title">Card title</Label>
                  <Input
                    id="ce-title"
                    placeholder="Name shown on the store card"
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

                {/* Description */}
                <div className="space-y-1.5">
                  <Label htmlFor="ce-description">Description</Label>
                  <Textarea
                    id="ce-description"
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
                  <Label htmlFor="ce-cta">Button text</Label>
                  <Input
                    id="ce-cta"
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

              {/* Step 3 — Buyer details */}
              <div className="space-y-3">
                <h3 className="text-base font-semibold">Step 3 — Buyer details <span className="text-black">*</span></h3>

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

          {/* ── Delivery tab ── */}
          <div
            className={activeTab === 'product' ? 'block' : 'hidden'}
          >
            <div className="rounded-xl shadow-md bg-card p-6 space-y-6">
              <h3 className="text-base font-semibold">
                File <span className="text-black">*</span>
              </h3>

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
                          setValue('attachmentUrl', '')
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
                    <Label htmlFor="ce-redirect-url">Link</Label>
                    <div className="relative">
                      <ExternalLink className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                      <Input
                        id="ce-redirect-url"
                        type="url"
                        placeholder="https://example.com/your-resource"
                        className="pl-10"
                        {...register('redirectUrl')}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ce-redirect-name">Link label</Label>
                    <Input
                      id="ce-redirect-name"
                      placeholder="Name shown to the subscriber"
                      maxLength={100}
                      autoComplete="off"
                      {...register('redirectProductName')}
                    />
                  </div>
                </div>
              )}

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
                  disabled={isSubmitting || isUploadingCover || isUploadingFile}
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
          <ProductCardPreviewContent
            product={{
              title: watchedValues.title,
              description: watchedValues.description,
              coverImageUrl: watchedValues.coverImageUrl,
              callToAction: watchedValues.callToAction,
              type: 'collect_emails',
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
