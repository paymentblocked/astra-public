/**
 * Product type discriminator for Single Table Inheritance.
 * Maps to the `type` CHECK constraint on the products table.
 */
export type ProductType =
  | 'digital_product'
  | 'collect_emails'
  | 'url_media'
  | 'webinar'

/**
 * Configuration for a product type card in the selection UI.
 * Used by ProductTypeGrid and ProductTypeCard components.
 */
export type ProductTypeConfig = {
  type: ProductType
  title: string
  description: string
  icon: string // Lucide icon name
  iconBgColor: string // Tailwind classes for icon background
}

/**
 * Product status for lifecycle management.
 * Maps to the `status` CHECK constraint on the products table.
 */
export type ProductStatus = 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED'

/**
 * A file attached to a digital product.
 * Maps to the product_files table.
 */
export type ProductFile = {
  id: string
  product_id: string
  file_name: string
  file_path: string
  file_size: number | null
  mime_type: string | null
  created_at: string
}

/**
 * A product as fetched from the database (with optional relations).
 * Used for displaying products in lists, detail views, and editor.
 */
export type Product = {
  id: string
  user_id: string
  type: ProductType
  title: string
  description: string | null
  slug: string
  price_cents: number
  currency: string
  cover_image_url: string | null
  status: ProductStatus
  display_order: number
  metadata: Record<string, unknown>
  created_at: string
  updated_at: string
  deleted_at: string | null
  product_files?: ProductFile[]
}

/**
 * Form data for creating/editing a product.
 * Used by the reusable ProductForm component (onboarding + dashboard).
 */
export type ProductFormData =
  | {
      type: 'digital_product'
      title: string
      thumbnailTitle?: string
      description?: string
      coverImageUrl: string
      priceCents: number
      callToAction?: string
      fileUrl?: string
      productPageImageUrl?: string
      descriptionBody?: string
      bottomTitle?: string
      discountPriceCents?: number
      customFields?: CollectEmailsCustomField[]
      deliveryMode?: 'file' | 'url_redirect'
      redirectUrl?: string
      redirectProductName?: string
    }
  | {
      type: 'collect_emails'
      title: string
      description?: string
      coverImageUrl: string
      callToAction?: string
      customFields?: CollectEmailsCustomField[]
      deliveryMode?: 'file' | 'url_redirect'
      attachmentUrl?: string
      redirectUrl?: string
      redirectProductName?: string
    }
  | {
      type: 'url_media'
      title: string
      description?: string
      coverImageUrl: string
      redirectUrl: string
      callToAction?: string
    }
  | {
      type: 'webinar'
      title: string
      description?: string
      coverImageUrl: string
      priceCents: number
      scheduledAt: string
      durationMinutes: number
      meetingProvider: 'zoom' | 'google_meet' | null
      callToAction?: string
    }

/**
 * A custom field in a collect_emails product.
 * Stored in the metadata.custom_fields JSONB array.
 */
export type CollectEmailsCustomField = {
  type: 'phone' | 'text' | 'multiple_choice' | 'dropdown' | 'checkboxes'
  label: string
  options?: string[]
}

/**
 * Metadata stored in the products.metadata JSONB column for the url_media type.
 * Contains the redirect URL for the product.
 */
export type UrlMediaMetadata = {
  redirect_url: string
}

/**
 * Metadata stored in the products.metadata JSONB column for webinar type.
 * Contains scheduling info and meeting details. meeting_url is not populated yet.
 */
export type WebinarMetadata = {
  scheduled_at: string
  duration_minutes: number
  meeting_provider: 'zoom' | 'google_meet' | null
  meeting_url: string | null // Always null for now; no provider integration generates it
}
