'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { productSchema, updateProductSchema, publishRequirementsSchema } from '@/lib/validations/products'
import type { ProductFormData, Product, ProductFile, ProductStatus } from '@/types/products'

/**
 * Fetch username for a user ID (used for storefront revalidation).
 */
async function getUsernameById(userId: string): Promise<string | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('users')
    .select('username')
    .eq('id', userId)
    .single()
  return data?.username ?? null
}

/**
 * Generate a URL-friendly slug from a title.
 * Lowercase, replace non-alphanumeric with hyphens, strip consecutive/leading/trailing hyphens.
 */
function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

export async function createProduct(
  data: ProductFormData & { userId: string; isOnboarding?: boolean }
): Promise<{ error?: string; success?: boolean; productId?: string }> {
  // Validate with productSchema
  const parsed = productSchema.safeParse(data)
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]
    return { error: firstIssue?.message || 'Invalid product data' }
  }

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user || user.id !== data.userId) {
    return { error: 'Not authenticated' }
  }

  // Generate slug from title
  let slug = slugify(parsed.data.title)
  if (!slug) slug = 'product'

  // Check slug uniqueness for this user; if taken, append suffix
  let finalSlug = slug
  let suffix = 2
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const { data: existing } = await supabase
      .from('products')
      .select('id')
      .eq('user_id', user.id)
      .eq('slug', finalSlug)
      .limit(1)

    if (!existing || existing.length === 0) break
    finalSlug = `${slug}-${suffix}`
    suffix++
  }

  // Build the insert object based on product type
  let priceCents = 0
  const metadata: Record<string, unknown> = {}

  if (parsed.data.type === 'digital_product') {
    priceCents = parsed.data.priceCents
    if (parsed.data.thumbnailTitle) {
      metadata.thumbnail_title = parsed.data.thumbnailTitle
    }
    if (parsed.data.callToAction) {
      metadata.call_to_action = parsed.data.callToAction
    }
    if (parsed.data.productPageImageUrl) {
      metadata.product_page_image_url = parsed.data.productPageImageUrl
    }
    if (parsed.data.descriptionBody) {
      metadata.description_body = parsed.data.descriptionBody
    }
    if (parsed.data.bottomTitle) {
      metadata.bottom_title = parsed.data.bottomTitle
    }
    if (parsed.data.discountPriceCents !== undefined) {
      metadata.discount_price_cents = parsed.data.discountPriceCents
    }
    metadata.custom_fields = parsed.data.customFields || []
    metadata.delivery_mode = parsed.data.deliveryMode || 'file'
    metadata.redirect_url = parsed.data.redirectUrl || null
    metadata.redirect_product_name = parsed.data.redirectProductName || null
  } else if (parsed.data.type === 'collect_emails') {
    if (parsed.data.callToAction) {
      metadata.call_to_action = parsed.data.callToAction
    }
    metadata.custom_fields = parsed.data.customFields || []
    metadata.delivery_mode = parsed.data.deliveryMode || 'file'
    metadata.attachment_url = parsed.data.attachmentUrl || null
    metadata.redirect_url = parsed.data.redirectUrl || null
    metadata.redirect_product_name = parsed.data.redirectProductName || null
  } else if (parsed.data.type === 'url_media') {
    // url_media products: store redirect_url in metadata, always free
    metadata.redirect_url = parsed.data.redirectUrl
    if (parsed.data.callToAction) {
      metadata.call_to_action = parsed.data.callToAction
    }
  } else if (parsed.data.type === 'webinar') {
    priceCents = parsed.data.priceCents
    metadata.scheduled_at = parsed.data.scheduledAt
    metadata.duration_minutes = parsed.data.durationMinutes
    metadata.meeting_provider = parsed.data.meetingProvider
    metadata.meeting_url = null // No provider integration generates a meeting link yet
    if (parsed.data.callToAction) {
      metadata.call_to_action = parsed.data.callToAction
    }
  }

  const { data: inserted, error: insertError } = await supabase
    .from('products')
    .insert({
      user_id: user.id,
      type: parsed.data.type,
      title: parsed.data.title,
      description: parsed.data.description || null,
      slug: finalSlug,
      price_cents: priceCents,
      cover_image_url: parsed.data.coverImageUrl,
      status: 'PUBLISHED',
      metadata,
    })
    .select('id')
    .single()

  if (insertError || !inserted) {
    console.error('[createProduct] Insert error:', insertError)
    return { error: 'Failed to create product' }
  }

  // If digital_product and fileUrl provided (file delivery mode), insert into product_files
  if (parsed.data.type === 'digital_product' && parsed.data.deliveryMode !== 'url_redirect' && parsed.data.fileUrl) {
    const { error: fileError } = await supabase
      .from('product_files')
      .insert({
        product_id: inserted.id,
        file_url: parsed.data.fileUrl,
        file_name: 'Product file',
      })

    if (fileError) {
      console.error('[createProduct] File insert error:', fileError)
      // Non-fatal: product was created, file attachment failed
    }
  }

  // Revalidate storefront for immediate visibility
  const username = await getUsernameById(user.id)
  if (username) {
    revalidatePath(`/${username}`)
  }

  return { success: true, productId: inserted.id }
}

/**
 * Fetch all non-deleted products for a user, including product_files.
 * Ordered by display_order ASC.
 */
export async function getProducts(
  userId: string
): Promise<{ products?: Product[]; error?: string }> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user || user.id !== userId) {
    return { error: 'Not authenticated' }
  }

  const { data, error } = await supabase
    .from('products')
    .select('*, product_files(*)')
    .eq('user_id', userId)
    .is('deleted_at', null)
    .order('display_order', { ascending: true })

  if (error) {
    console.error('[getProducts] Query error:', error)
    return { error: 'Failed to fetch products' }
  }

  return { products: (data as Product[]) ?? [] }
}

/**
 * Fetch a single product by ID, including product_files.
 * Verifies the current user owns the product.
 */
export async function getProduct(
  productId: string,
  userId: string
): Promise<{ product?: Product; error?: string }> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user || user.id !== userId) {
    return { error: 'Not authenticated' }
  }

  const { data, error } = await supabase
    .from('products')
    .select('*, product_files(*)')
    .eq('id', productId)
    .eq('user_id', userId)
    .single()

  if (error || !data) {
    console.error('[getProduct] Query error:', error)
    return { error: 'Product not found' }
  }

  return { product: data as Product }
}

/**
 * Update an existing product. Only provided fields are updated.
 * If title changes, slug is regenerated with uniqueness check.
 */
export async function updateProduct(
  productId: string,
  data: Partial<ProductFormData> & { type: ProductFormData['type'] }
): Promise<{ success?: boolean; error?: string; slug?: string }> {
  // Validate with updateProductSchema
  const parsed = updateProductSchema.safeParse(data)
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]
    return { error: firstIssue?.message || 'Invalid product data' }
  }

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Verify ownership and fetch existing metadata for merge
  const { data: existing, error: fetchError } = await supabase
    .from('products')
    .select('id, user_id, slug, metadata')
    .eq('id', productId)
    .eq('user_id', user.id)
    .single()

  if (fetchError || !existing) {
    return { error: 'Product not found' }
  }

  // Build update fields
  const updates: Record<string, unknown> = {}

  if (parsed.data.title !== undefined) {
    updates.title = parsed.data.title

    // Regenerate slug
    let slug = slugify(parsed.data.title)
    if (!slug) slug = 'product'

    // Check slug uniqueness (excluding current product)
    let finalSlug = slug
    let suffix = 2
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const { data: slugExists } = await supabase
        .from('products')
        .select('id')
        .eq('user_id', user.id)
        .eq('slug', finalSlug)
        .neq('id', productId)
        .limit(1)

      if (!slugExists || slugExists.length === 0) break
      finalSlug = `${slug}-${suffix}`
      suffix++
    }

    updates.slug = finalSlug
  }

  if (parsed.data.description !== undefined) {
    updates.description = parsed.data.description || null
  }

  if (parsed.data.coverImageUrl !== undefined) {
    updates.cover_image_url = parsed.data.coverImageUrl
  }

  // Handle type-specific metadata updates
  const metadata: Record<string, unknown> = {}
  let hasMetadataUpdates = false

  if (parsed.data.type === 'digital_product') {
    if (parsed.data.thumbnailTitle !== undefined) {
      metadata.thumbnail_title = parsed.data.thumbnailTitle
      hasMetadataUpdates = true
    }
    if (parsed.data.callToAction !== undefined) {
      metadata.call_to_action = parsed.data.callToAction
      hasMetadataUpdates = true
    }
    if (parsed.data.priceCents !== undefined) {
      updates.price_cents = parsed.data.priceCents
    }
    if (parsed.data.productPageImageUrl !== undefined) {
      metadata.product_page_image_url = parsed.data.productPageImageUrl
      hasMetadataUpdates = true
    }
    if (parsed.data.descriptionBody !== undefined) {
      metadata.description_body = parsed.data.descriptionBody
      hasMetadataUpdates = true
    }
    if (parsed.data.bottomTitle !== undefined) {
      metadata.bottom_title = parsed.data.bottomTitle
      hasMetadataUpdates = true
    }
    if (parsed.data.discountPriceCents !== undefined) {
      metadata.discount_price_cents = parsed.data.discountPriceCents
      hasMetadataUpdates = true
    }
    if (parsed.data.customFields !== undefined) {
      metadata.custom_fields = parsed.data.customFields
      hasMetadataUpdates = true
    }
    if (parsed.data.deliveryMode !== undefined) {
      metadata.delivery_mode = parsed.data.deliveryMode
      hasMetadataUpdates = true
    }
    if (parsed.data.redirectUrl !== undefined) {
      metadata.redirect_url = parsed.data.redirectUrl
      hasMetadataUpdates = true
    }
    if (parsed.data.redirectProductName !== undefined) {
      metadata.redirect_product_name = parsed.data.redirectProductName
      hasMetadataUpdates = true
    }
  } else if (parsed.data.type === 'collect_emails') {
    if (parsed.data.callToAction !== undefined) {
      metadata.call_to_action = parsed.data.callToAction
      hasMetadataUpdates = true
    }
    if (parsed.data.customFields !== undefined) {
      metadata.custom_fields = parsed.data.customFields
      hasMetadataUpdates = true
    }
    if (parsed.data.deliveryMode !== undefined) {
      metadata.delivery_mode = parsed.data.deliveryMode
      hasMetadataUpdates = true
    }
    if (parsed.data.attachmentUrl !== undefined) {
      metadata.attachment_url = parsed.data.attachmentUrl
      hasMetadataUpdates = true
    }
    if (parsed.data.redirectUrl !== undefined) {
      metadata.redirect_url = parsed.data.redirectUrl
      hasMetadataUpdates = true
    }
    if (parsed.data.redirectProductName !== undefined) {
      metadata.redirect_product_name = parsed.data.redirectProductName
      hasMetadataUpdates = true
    }
  } else if (parsed.data.type === 'url_media') {
    if (parsed.data.redirectUrl !== undefined) {
      metadata.redirect_url = parsed.data.redirectUrl
      hasMetadataUpdates = true
    }
    if (parsed.data.callToAction !== undefined) {
      metadata.call_to_action = parsed.data.callToAction
      hasMetadataUpdates = true
    }
  } else if (parsed.data.type === 'webinar') {
    if (parsed.data.priceCents !== undefined) {
      updates.price_cents = parsed.data.priceCents
    }
    if (parsed.data.scheduledAt !== undefined) {
      metadata.scheduled_at = parsed.data.scheduledAt
      hasMetadataUpdates = true
    }
    if (parsed.data.durationMinutes !== undefined) {
      metadata.duration_minutes = parsed.data.durationMinutes
      hasMetadataUpdates = true
    }
    if (parsed.data.meetingProvider !== undefined) {
      metadata.meeting_provider = parsed.data.meetingProvider
      hasMetadataUpdates = true
    }
    if (parsed.data.callToAction !== undefined) {
      metadata.call_to_action = parsed.data.callToAction
      hasMetadataUpdates = true
    }
  }

  if (hasMetadataUpdates) {
    // Merge new metadata fields with existing metadata to avoid data loss
    const existingMetadata = (existing.metadata as Record<string, unknown>) ?? {}
    updates.metadata = { ...existingMetadata, ...metadata }
  }

  // Only update if there are changes
  if (Object.keys(updates).length === 0) {
    return { success: true }
  }

  const { error: updateError } = await supabase
    .from('products')
    .update(updates)
    .eq('id', productId)
    .eq('user_id', user.id)

  if (updateError) {
    console.error('[updateProduct] Update error:', updateError)
    return { error: 'Failed to update product' }
  }

  revalidatePath('/dashboard/my-store')

  // Revalidate storefront for immediate visibility
  const username = await getUsernameById(user.id)
  if (username) {
    revalidatePath(`/${username}`)
  }

  // Return new slug if it changed so the client can update the URL
  const newSlug = updates.slug as string | undefined
  const slugChanged = newSlug && newSlug !== existing.slug
  return { success: true, ...(slugChanged ? { slug: newSlug } : {}) }
}

/**
 * Soft-delete a product by setting deleted_at timestamp.
 */
export async function deleteProduct(
  productId: string
): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { error } = await supabase
    .from('products')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', productId)
    .eq('user_id', user.id)

  if (error) {
    console.error('[deleteProduct] Error:', error)
    return { error: 'Failed to delete product' }
  }

  revalidatePath('/dashboard/my-store')

  // Revalidate storefront for immediate visibility
  const username = await getUsernameById(user.id)
  if (username) {
    revalidatePath(`/${username}`)
  }

  return { success: true }
}

/**
 * Restore a soft-deleted product by clearing deleted_at.
 */
export async function restoreProduct(
  productId: string
): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { error } = await supabase
    .from('products')
    .update({ deleted_at: null })
    .eq('id', productId)
    .eq('user_id', user.id)

  if (error) {
    console.error('[restoreProduct] Error:', error)
    return { error: 'Failed to restore product' }
  }

  revalidatePath('/dashboard/my-store')

  // Revalidate storefront for immediate visibility
  const username = await getUsernameById(user.id)
  if (username) {
    revalidatePath(`/${username}`)
  }

  return { success: true }
}

/**
 * Change a product's status (DRAFT, PUBLISHED, UNPUBLISHED).
 * Publishing validates that the product meets minimum requirements:
 * - Has a title
 * - Has a cover image
 * - For digital_product: has at least one file in product_files
 */
export async function updateProductStatus(
  productId: string,
  status: ProductStatus
): Promise<{ success?: boolean; error?: string; fields?: string[] }> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Fetch the product with files for publish validation
  const { data: product, error: fetchError } = await supabase
    .from('products')
    .select('*, product_files(*)')
    .eq('id', productId)
    .eq('user_id', user.id)
    .single()

  if (fetchError || !product) {
    return { error: 'Product not found' }
  }

  // If publishing, validate requirements
  if (status === 'PUBLISHED') {
    const missingFields: string[] = []

    // Validate basic publish requirements
    const publishCheck = publishRequirementsSchema.safeParse({
      title: product.title,
      coverImageUrl: product.cover_image_url,
    })

    if (!publishCheck.success) {
      for (const issue of publishCheck.error.issues) {
        missingFields.push(issue.path.join('.') || issue.message)
      }
    }

    // For digital_product, check file requirement
    if (product.type === 'digital_product') {
      const files = product.product_files ?? []
      if (files.length === 0) {
        missingFields.push('product_files')
      }
    }

    if (missingFields.length > 0) {
      return {
        error: 'Missing required fields for publishing',
        fields: missingFields,
      }
    }
  }

  const { error: updateError } = await supabase
    .from('products')
    .update({ status })
    .eq('id', productId)
    .eq('user_id', user.id)

  if (updateError) {
    console.error('[updateProductStatus] Error:', updateError)
    return { error: 'Failed to update product status' }
  }

  revalidatePath('/dashboard/my-store')

  // Revalidate storefront for immediate visibility
  const username = await getUsernameById(user.id)
  if (username) {
    revalidatePath(`/${username}`)
  }

  return { success: true }
}

// ── File management actions ─────────────────────────────────────────

/**
 * Attach a file to a product after upload.
 * Verifies user owns the product before attaching.
 */
export async function addProductFile(
  productId: string,
  fileData: {
    path: string
    fileName: string
    fileSize: number
    mimeType: string
  }
): Promise<{ error?: string; fileId?: string }> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  // Verify user owns the product
  const { data: product } = await supabase
    .from('products')
    .select('id')
    .eq('id', productId)
    .eq('user_id', user.id)
    .single()

  if (!product) return { error: 'Product not found' }

  const { data, error } = await supabase
    .from('product_files')
    .insert({
      product_id: productId,
      file_name: fileData.fileName,
      file_path: fileData.path,
      file_size: fileData.fileSize,
      mime_type: fileData.mimeType,
    })
    .select('id')
    .single()

  if (error) {
    console.error('[addProductFile] Insert error:', error)
    return { error: 'Failed to attach file' }
  }

  revalidatePath('/dashboard/my-store')

  // Revalidate storefront for immediate visibility
  const username = await getUsernameById(user.id)
  if (username) {
    revalidatePath(`/${username}`)
  }

  return { fileId: data.id }
}

/**
 * Remove a file from a product.
 * Deletes from both the database and storage.
 * Verifies user owns the product through a join.
 */
export async function removeProductFile(
  fileId: string
): Promise<{ error?: string; success?: boolean }> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  // Verify user owns the file's product via join
  const { data: file } = await supabase
    .from('product_files')
    .select('id, file_path, product_id, products!inner(user_id)')
    .eq('id', fileId)
    .single()

  if (
    !file ||
    (file.products as unknown as { user_id: string }).user_id !== user.id
  ) {
    return { error: 'File not found' }
  }

  // Delete from database
  const { error: dbError } = await supabase
    .from('product_files')
    .delete()
    .eq('id', fileId)

  if (dbError) {
    console.error('[removeProductFile] Delete error:', dbError)
    return { error: 'Failed to remove file' }
  }

  // Delete from storage (best effort - don't fail if storage delete fails)
  if (file.file_path) {
    await supabase.storage.from('product-files').remove([file.file_path])
  }

  revalidatePath('/dashboard/my-store')

  // Revalidate storefront for immediate visibility
  const username = await getUsernameById(user.id)
  if (username) {
    revalidatePath(`/${username}`)
  }

  return { success: true }
}

/**
 * Fetch all files for a product.
 * Verifies user is authenticated.
 */
export async function getProductFiles(
  productId: string
): Promise<{ files?: ProductFile[]; error?: string }> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  const { data, error } = await supabase
    .from('product_files')
    .select('*')
    .eq('product_id', productId)
    .order('created_at', { ascending: true })

  if (error) {
    console.error('[getProductFiles] Query error:', error)
    return { error: 'Failed to fetch files' }
  }

  return { files: (data as ProductFile[]) ?? [] }
}

// ── Duplicate action ────────────────────────────────────────────────

/**
 * Duplicate a product, creating a copy with "(Copy)" suffix in title.
 * The duplicate starts as DRAFT status and gets a new slug.
 * Does NOT duplicate product_files (they reference the original).
 */
export async function duplicateProduct(
  productId: string
): Promise<{ success?: boolean; error?: string; product?: Product }> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Fetch original product (verify ownership)
  const { data: original, error: fetchError } = await supabase
    .from('products')
    .select('*')
    .eq('id', productId)
    .eq('user_id', user.id)
    .is('deleted_at', null)
    .single()

  if (fetchError || !original) {
    return { error: 'Product not found' }
  }

  // Generate new title with (Copy) suffix
  const newTitle = `${original.title} (Copy)`

  // Generate new slug based on original slug + -copy
  let baseSlug = `${original.slug}-copy`
  let finalSlug = baseSlug
  let suffix = 2

  // Check slug uniqueness
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const { data: existing } = await supabase
      .from('products')
      .select('id')
      .eq('user_id', user.id)
      .eq('slug', finalSlug)
      .limit(1)

    if (!existing || existing.length === 0) break
    finalSlug = `${baseSlug}-${suffix}`
    suffix++
  }

  // Get max display_order for this user
  const { data: maxOrderData } = await supabase
    .from('products')
    .select('display_order')
    .eq('user_id', user.id)
    .is('deleted_at', null)
    .order('display_order', { ascending: false })
    .limit(1)
    .single()

  const newDisplayOrder = (maxOrderData?.display_order ?? -1) + 1

  // Insert duplicate
  const { data: duplicated, error: insertError } = await supabase
    .from('products')
    .insert({
      user_id: user.id,
      type: original.type,
      title: newTitle,
      description: original.description,
      slug: finalSlug,
      price_cents: original.price_cents,
      currency: original.currency,
      cover_image_url: original.cover_image_url,
      status: 'DRAFT', // Duplicates always start as draft
      display_order: newDisplayOrder,
      metadata: original.metadata,
    })
    .select('*')
    .single()

  if (insertError || !duplicated) {
    console.error('[duplicateProduct] Insert error:', insertError)
    return { error: 'Failed to duplicate product' }
  }

  revalidatePath('/dashboard/my-store')

  // Revalidate storefront for immediate visibility
  const username = await getUsernameById(user.id)
  if (username) {
    revalidatePath(`/${username}`)
  }

  return { success: true, product: duplicated as Product }
}

// ── Reorder action ──────────────────────────────────────────────────

/**
 * Persist the display order of products after drag-and-drop reordering.
 * Each item includes the product id and its new order index.
 * Verifies ownership of every product before updating.
 */
export async function reorderProducts(
  productOrder: { id: string; order: number }[]
): Promise<{ error?: string; success?: boolean }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  // Update each product's display_order
  for (const item of productOrder) {
    const { error } = await supabase
      .from('products')
      .update({ display_order: item.order })
      .eq('id', item.id)
      .eq('user_id', user.id)

    if (error) {
      console.error('[reorderProducts] Update error:', error)
      return { error: 'Failed to update order' }
    }
  }

  revalidatePath('/dashboard/my-store')

  // Revalidate storefront for immediate visibility
  const username = await getUsernameById(user.id)
  if (username) {
    revalidatePath(`/${username}`)
  }

  return { success: true }
}
