/**
 * Purchase status for lifecycle tracking.
 * pending: Checkout initiated but not completed
 * completed: Payment successful, files accessible
 * refunded: Purchase refunded (files no longer accessible)
 * failed: Payment failed
 */
export type PurchaseStatus = 'pending' | 'completed' | 'refunded' | 'failed'

/**
 * A completed or pending purchase record.
 */
export type Purchase = {
  id: string
  product_id: string
  buyer_email: string
  buyer_name: string | null
  stripe_payment_intent_id: string | null
  amount_cents: number
  currency: string
  status: PurchaseStatus
  access_token: string
  created_at: string
}

/**
 * Extended purchase with product details for success page.
 */
export type PurchaseWithProduct = Purchase & {
  product: {
    id: string
    title: string
    description: string | null
    cover_image_url: string | null
    type: string
    user_id: string
  }
}

/**
 * Download tracking record for a specific file in a purchase.
 */
export type PurchaseDownload = {
  id: string
  purchase_id: string
  file_id: string
  download_count: number
  last_downloaded_at: string | null
}

/**
 * An email subscriber (from collect_emails product type).
 */
export type EmailSubscriber = {
  id: string
  product_id: string
  email: string
  name: string
  custom_field: string | null
  access_token: string
  subscribed_at: string
}

/**
 * Extended subscriber with product details for success page.
 */
export type EmailSubscriberWithProduct = EmailSubscriber & {
  product: {
    id: string
    title: string
    description: string | null
    cover_image_url: string | null
    type: string
    user_id: string
  }
}

/**
 * File info for download display on success page.
 */
export type DownloadableFile = {
  id: string
  file_name: string
  file_size: number | null
  remaining_downloads: number
}
