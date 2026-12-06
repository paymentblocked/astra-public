import { supabaseAdmin } from '@/lib/supabase/admin'
import type { PurchaseWithProduct, EmailSubscriberWithProduct, DownloadableFile } from '@/types/purchases'

/**
 * Fetch a completed purchase by access token with product and creator details.
 * Returns null if purchase not found or not completed.
 */
export async function getPurchaseByToken(
  token: string
): Promise<(PurchaseWithProduct & { creator: { display_name: string | null; username: string; accent_color: string | null } }) | null> {
  const { data } = await supabaseAdmin
    .from('purchases')
    .select(`
      id,
      product_id,
      buyer_email,
      buyer_name,
      stripe_payment_intent_id,
      amount_cents,
      currency,
      status,
      access_token,
      created_at,
      products!inner(
        id,
        title,
        description,
        cover_image_url,
        type,
        user_id,
        users!inner(display_name, username, accent_color)
      )
    `)
    .eq('access_token', token)
    .eq('status', 'completed')
    .single()

  if (!data) return null

  const product = data.products as unknown as {
    id: string
    title: string
    description: string | null
    cover_image_url: string | null
    type: string
    user_id: string
    users: { display_name: string | null; username: string; accent_color: string | null }
  }

  return {
    id: data.id,
    product_id: data.product_id,
    buyer_email: data.buyer_email,
    buyer_name: data.buyer_name,
    stripe_payment_intent_id: data.stripe_payment_intent_id,
    amount_cents: data.amount_cents,
    currency: data.currency,
    status: data.status as 'pending' | 'completed' | 'refunded' | 'failed',
    access_token: data.access_token,
    created_at: data.created_at,
    product: {
      id: product.id,
      title: product.title,
      description: product.description,
      cover_image_url: product.cover_image_url,
      type: product.type,
      user_id: product.user_id,
    },
    creator: product.users,
  }
}

/**
 * Fetch an email subscriber by access token with product and creator details.
 * Returns null if subscriber not found.
 */
export async function getSubscriberByToken(
  token: string
): Promise<(EmailSubscriberWithProduct & { creator: { display_name: string | null; username: string; accent_color: string | null } }) | null> {
  const { data } = await supabaseAdmin
    .from('email_subscribers')
    .select(`
      id,
      product_id,
      email,
      name,
      custom_field,
      access_token,
      subscribed_at,
      products!inner(
        id,
        title,
        description,
        cover_image_url,
        type,
        user_id,
        users!inner(display_name, username, accent_color)
      )
    `)
    .eq('access_token', token)
    .single()

  if (!data) return null

  const product = data.products as unknown as {
    id: string
    title: string
    description: string | null
    cover_image_url: string | null
    type: string
    user_id: string
    users: { display_name: string | null; username: string; accent_color: string | null }
  }

  return {
    id: data.id,
    product_id: data.product_id,
    email: data.email,
    name: data.name,
    custom_field: data.custom_field,
    access_token: data.access_token,
    subscribed_at: data.subscribed_at,
    product: {
      id: product.id,
      title: product.title,
      description: product.description,
      cover_image_url: product.cover_image_url,
      type: product.type,
      user_id: product.user_id,
    },
    creator: product.users,
  }
}

/**
 * Fetch downloadable files for a product with remaining download counts.
 * @param productId The product ID
 * @param purchaseId The purchase or subscriber ID (for download tracking)
 * @param isPurchase True for purchases, false for email signups
 */
export async function getDownloadableFiles(
  productId: string,
  purchaseId: string,
  isPurchase: boolean
): Promise<DownloadableFile[]> {
  // Get all files for the product
  const { data: files } = await supabaseAdmin
    .from('product_files')
    .select('id, file_name, file_size')
    .eq('product_id', productId)
    .order('created_at', { ascending: true })

  if (!files || files.length === 0) return []

  // Get download counts for this purchase/subscriber
  // Note: For email subscribers we use the same tracking table but with subscriber_id
  const { data: downloads } = await supabaseAdmin
    .from('purchase_downloads')
    .select('file_id, download_count')
    .eq('purchase_id', purchaseId)

  const downloadMap = new Map(
    downloads?.map((d) => [d.file_id, d.download_count]) ?? []
  )

  const MAX_DOWNLOADS = 5

  return files.map((file) => ({
    id: file.id,
    file_name: file.file_name,
    file_size: file.file_size,
    remaining_downloads: MAX_DOWNLOADS - (downloadMap.get(file.id) ?? 0),
  }))
}
