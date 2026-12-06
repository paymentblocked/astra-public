'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { productSchema, type ProductFormSchema } from '@/lib/validations/products'
import { ProductForm } from '@/components/products/product-form'
import { FileUploadZone } from '@/components/products/file-upload-zone'
import { IPhonePreview } from '@/components/my-store/iphone-preview'
import { ProductCardPreviewContent } from '@/components/my-store/product-card-preview-content'
import type { Product, ProductFormData } from '@/types/products'

type Props = {
  userId: string
  product?: Product // For edit mode
  mode: 'create' | 'edit'
  defaultType?: 'digital_product' | 'collect_emails' // Pre-select type for create mode
  templateId?: string
  accentColor?: string
  cardBgColor?: string
  fontFamily?: string
}

export function ProductEditor({ userId, product, mode, defaultType, templateId, accentColor, cardBgColor, fontFamily }: Props) {
  const router = useRouter()

  // Determine initial type: from product (edit), from prop (create with type), or default to digital_product
  const initialType = product?.type ?? defaultType ?? 'digital_product'

  const defaultValues: ProductFormSchema = product
    ? product.type === 'digital_product'
      ? {
          type: 'digital_product',
          title: product.title,
          description: product.description ?? '',
          coverImageUrl: product.cover_image_url ?? '',
          priceCents: product.price_cents,
          callToAction: (product.metadata as { call_to_action?: string })?.call_to_action ?? '',
          fileUrl: '',
        }
      : {
          type: 'collect_emails',
          title: product.title,
          description: product.description ?? '',
          coverImageUrl: product.cover_image_url ?? '',
          callToAction: (product.metadata as { call_to_action?: string })?.call_to_action ?? '',
        }
    : initialType === 'collect_emails'
      ? {
          type: 'collect_emails',
          title: '',
          description: '',
          coverImageUrl: '',
          callToAction: '',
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

  const form = useForm<ProductFormSchema>({
    resolver: zodResolver(productSchema),
    mode: 'onChange',
    defaultValues,
  })

  // Watch all values for live preview
  const watchedValues = form.watch()

  const handleSuccess = (_productId: string, _title: string, newSlug?: string) => {
    if (mode === 'create') {
      // Redirect to products list after creation
      router.push('/dashboard/my-store')
    } else if (newSlug) {
      // Slug changed (title was updated) - navigate to the new URL
      router.replace(`/dashboard/products/${newSlug}/edit`)
    } else {
      // Stay on page, refresh server data
      router.refresh()
    }
  }

  return (
    <div className="flex gap-8">
      {/* Form panel */}
      <div className="flex-1 min-w-0">
        <div className="rounded-xl shadow-md bg-card p-6">
          <ProductForm
            userId={userId}
            onSuccess={handleSuccess}
            initialData={product ? {
              type: product.type,
              title: product.title,
              description: product.description ?? undefined,
              coverImageUrl: product.cover_image_url ?? '',
              ...(product.type === 'digital_product'
                ? { priceCents: product.price_cents }
                : {}),
              callToAction: (product.metadata as { call_to_action?: string })?.call_to_action,
            } as ProductFormData : undefined}
            submitLabel={mode === 'create' ? 'Create product' : 'Save changes'}
            mode={mode}
            productId={product?.id}
            externalForm={form}
            hideTypeSelector
          >
            {/* File list and uploader, shown when editing a download */}
            {mode === 'edit' && product && product.type === 'digital_product' && (
              <div className="pt-4 border-t">
                <label className="text-sm font-medium mb-1.5 block">Files</label>
                <FileUploadZone
                  productId={product.id}
                  userId={userId}
                  initialFiles={product.product_files ?? []}
                />
              </div>
            )}
          </ProductForm>
        </div>
      </div>

      {/* Live preview in a phone frame; hidden on small screens */}
      <div className="hidden lg:block w-80 shrink-0">
        <IPhonePreview>
          <ProductCardPreviewContent
            product={{
              title: watchedValues.title,
              description: watchedValues.description,
              coverImageUrl: watchedValues.coverImageUrl,
              priceCents: watchedValues.type === 'digital_product' ? watchedValues.priceCents : undefined,
              type: watchedValues.type,
              callToAction: 'callToAction' in watchedValues ? watchedValues.callToAction : undefined,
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
