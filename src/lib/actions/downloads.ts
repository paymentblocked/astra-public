'use server'

import { supabaseAdmin } from '@/lib/supabase/admin'

const SIGNED_URL_EXPIRY = 3600 // 1 hour in seconds
const MAX_DOWNLOADS = 5

type DownloadResult =
  | { success: true; url: string }
  | { success: false; error: string }

/**
 * Generate a signed download URL for a file after verifying purchase/subscription.
 * Increments download count on success.
 */
export async function getSignedDownloadUrl(
  fileId: string,
  accessToken: string
): Promise<DownloadResult> {
  // Try to find as purchase first
  const { data: purchase } = await supabaseAdmin
    .from('purchases')
    .select('id')
    .eq('access_token', accessToken)
    .eq('status', 'completed')
    .single()

  // Try as email subscriber if not a purchase
  const { data: subscriber } = purchase ? { data: null } : await supabaseAdmin
    .from('email_subscribers')
    .select('id')
    .eq('access_token', accessToken)
    .single()

  const recordId = purchase?.id || subscriber?.id

  if (!recordId) {
    return { success: false, error: 'Invalid access token' }
  }

  // Get file info
  const { data: file } = await supabaseAdmin
    .from('product_files')
    .select('file_path, file_name')
    .eq('id', fileId)
    .single()

  if (!file) {
    return { success: false, error: 'File not found' }
  }

  // Check download count
  const { data: downloadRecord } = await supabaseAdmin
    .from('purchase_downloads')
    .select('download_count')
    .eq('purchase_id', recordId)
    .eq('file_id', fileId)
    .single()

  const currentCount = downloadRecord?.download_count ?? 0

  if (currentCount >= MAX_DOWNLOADS) {
    return { success: false, error: 'Download limit reached (5 downloads per file)' }
  }

  // Generate signed URL
  const { data: signedData, error: signedError } = await supabaseAdmin.storage
    .from('product-files')
    .createSignedUrl(file.file_path, SIGNED_URL_EXPIRY, {
      download: file.file_name, // Preserves original filename
    })

  if (signedError || !signedData) {
    console.error('Failed to generate signed URL:', signedError)
    return { success: false, error: 'Failed to generate download link' }
  }

  // Increment download count (upsert to handle first download)
  await supabaseAdmin
    .from('purchase_downloads')
    .upsert({
      purchase_id: recordId,
      file_id: fileId,
      download_count: currentCount + 1,
      last_downloaded_at: new Date().toISOString(),
    }, {
      onConflict: 'purchase_id,file_id',
    })

  return { success: true, url: signedData.signedUrl }
}

/**
 * Verify access and get download counts without generating URL.
 * Used for ZIP download pre-check.
 */
export async function verifyDownloadAccess(
  accessToken: string
): Promise<{ purchaseId: string; productId: string } | null> {
  // Try purchase first
  const { data: purchase } = await supabaseAdmin
    .from('purchases')
    .select('id, product_id')
    .eq('access_token', accessToken)
    .eq('status', 'completed')
    .single()

  if (purchase) {
    return { purchaseId: purchase.id, productId: purchase.product_id }
  }

  // Try subscriber
  const { data: subscriber } = await supabaseAdmin
    .from('email_subscribers')
    .select('id, product_id')
    .eq('access_token', accessToken)
    .single()

  if (subscriber) {
    return { purchaseId: subscriber.id, productId: subscriber.product_id }
  }

  return null
}
