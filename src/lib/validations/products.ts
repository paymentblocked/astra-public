import { z } from 'zod'

export const productSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('digital_product'),
    title: z.string().min(1, 'Product name is required').max(100),
    thumbnailTitle: z.string().max(100).optional(),
    description: z.string().max(500).optional(),
    coverImageUrl: z.string().url('Cover image is required'),
    priceCents: z.number().min(0),
    callToAction: z.string().min(1).max(50).optional(),
    fileUrl: z.string().optional(),
    productPageImageUrl: z.string().optional(),
    descriptionBody: z.string().max(2000).optional(),
    bottomTitle: z.string().max(100).optional(),
    discountPriceCents: z.number().min(0).optional(),
    customFields: z.array(z.object({
      type: z.enum(['phone', 'text', 'multiple_choice', 'dropdown', 'checkboxes']),
      label: z.string().min(1).max(50),
      options: z.array(z.string()).optional(),
    })).optional(),
    deliveryMode: z.enum(['file', 'url_redirect']).optional(),
    redirectUrl: z.string().url().optional(),
    redirectProductName: z.string().max(100).optional(),
  }),
  z.object({
    type: z.literal('collect_emails'),
    title: z.string().min(1, 'Product name is required').max(50),
    description: z.string().max(100).optional(),
    coverImageUrl: z.string().url('Cover image is required'),
    callToAction: z.string().min(1).max(50).optional(),
    customFields: z.array(z.object({
      type: z.enum(['phone', 'text', 'multiple_choice', 'dropdown', 'checkboxes']),
      label: z.string().min(1).max(50),
      options: z.array(z.string()).optional(),
    })).optional(),
    deliveryMode: z.enum(['file', 'url_redirect']).optional(),
    attachmentUrl: z.string().url().optional(),
    redirectUrl: z.string().url().optional(),
    redirectProductName: z.string().max(100).optional(),
  }),
  // url_media: a card that redirects to an external address
  z.object({
    type: z.literal('url_media'),
    title: z.string().min(1, 'Title is required').max(100),
    description: z.string().max(500).optional(),
    coverImageUrl: z.string().url('Cover image is required'),
    redirectUrl: z.string().url('Valid URL is required'),
    callToAction: z.string().min(1).max(50).optional(),
  }),
  // Webinar: scheduling fields only; no meeting link is generated yet
  z.object({
    type: z.literal('webinar'),
    title: z.string().min(1, 'Title is required').max(100),
    description: z.string().max(500).optional(),
    coverImageUrl: z.string().url('Cover image is required'),
    priceCents: z.number().min(0),
    scheduledAt: z.string().datetime('Valid date and time required'),
    durationMinutes: z.number().min(15).max(480),
    meetingProvider: z.enum(['zoom', 'google_meet']).nullable(),
    callToAction: z.string().min(1).max(50).optional(), // For compatibility
  }),
])

export type ProductFormSchema = z.infer<typeof productSchema>

/**
 * Schema for updating a product. All fields optional except type (discriminator).
 * Uses discriminatedUnion so type-specific fields remain correctly typed.
 */
export const updateProductSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('digital_product'),
    title: z.string().min(1, 'Product name is required').max(100).optional(),
    thumbnailTitle: z.string().max(100).optional(),
    description: z.string().max(500).optional(),
    coverImageUrl: z.string().url('Cover image must be a valid URL').optional(),
    priceCents: z.number().min(0).optional(),
    callToAction: z.string().min(1).max(50).optional(),
    fileUrl: z.string().optional(),
    productPageImageUrl: z.string().optional(),
    descriptionBody: z.string().max(2000).optional(),
    bottomTitle: z.string().max(100).optional(),
    discountPriceCents: z.number().min(0).optional(),
    customFields: z.array(z.object({
      type: z.enum(['phone', 'text', 'multiple_choice', 'dropdown', 'checkboxes']),
      label: z.string().min(1).max(50),
      options: z.array(z.string()).optional(),
    })).optional(),
    deliveryMode: z.enum(['file', 'url_redirect']).optional(),
    redirectUrl: z.string().url().optional(),
    redirectProductName: z.string().max(100).optional(),
  }),
  z.object({
    type: z.literal('collect_emails'),
    title: z.string().min(1, 'Product name is required').max(50).optional(),
    description: z.string().max(100).optional(),
    coverImageUrl: z.string().url('Cover image must be a valid URL').optional(),
    callToAction: z.string().min(1).max(50).optional(),
    customFields: z.array(z.object({
      type: z.enum(['phone', 'text', 'multiple_choice', 'dropdown', 'checkboxes']),
      label: z.string().min(1).max(50),
      options: z.array(z.string()).optional(),
    })).optional(),
    deliveryMode: z.enum(['file', 'url_redirect']).optional(),
    attachmentUrl: z.string().url().optional(),
    redirectUrl: z.string().url().optional(),
    redirectProductName: z.string().max(100).optional(),
  }),
  // url_media: a card that redirects to an external address
  z.object({
    type: z.literal('url_media'),
    title: z.string().min(1, 'Title is required').max(100).optional(),
    description: z.string().max(500).optional(),
    coverImageUrl: z.string().url('Cover image must be a valid URL').optional(),
    redirectUrl: z.string().url('Valid URL is required').optional(),
    callToAction: z.string().min(1).max(50).optional(),
  }),
  // Webinar: scheduling fields only; no meeting link is generated yet
  z.object({
    type: z.literal('webinar'),
    title: z.string().min(1, 'Title is required').max(100).optional(),
    description: z.string().max(500).optional(),
    coverImageUrl: z.string().url('Cover image must be a valid URL').optional(),
    priceCents: z.number().min(0).optional(),
    scheduledAt: z.string().datetime().optional(),
    durationMinutes: z.number().min(15).max(480).optional(),
    meetingProvider: z.enum(['zoom', 'google_meet']).nullable().optional(),
    callToAction: z.string().min(1).max(50).optional(),
  }),
])

export type UpdateProductSchema = z.infer<typeof updateProductSchema>

/**
 * Stricter validation for publishing a product.
 * Ensures required fields are present before a product can go live.
 */
export const publishRequirementsSchema = z.object({
  title: z.string().min(1, 'Title is required for publishing'),
  coverImageUrl: z.string().url('Cover image is required for publishing'),
})

export type PublishRequirementsSchema = z.infer<typeof publishRequirementsSchema>
