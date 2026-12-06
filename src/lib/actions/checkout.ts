'use server'

import { supabaseAdmin } from '@/lib/supabase/admin'
import { sendEmailSignupConfirmation } from '@/lib/email/client'

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

export type CollectEmailResult =
  | { success: true; token: string }
  | { success: false; error: string }

export async function collectEmail(formData: {
  productId: string
  email: string
  name: string
  honeypot: string
  customField?: string
}): Promise<CollectEmailResult> {
  // Honeypot check - if filled, silently "succeed" (don't reveal to bots)
  if (formData.honeypot) {
    return { success: true, token: 'honeypot' }
  }

  // Validate required fields
  if (!formData.email || !formData.name) {
    return { success: false, error: 'Email and name are required' }
  }

  // Check for duplicate (same email + product)
  const { data: existing } = await supabaseAdmin
    .from('email_subscribers')
    .select('id, access_token')
    .eq('product_id', formData.productId)
    .eq('email', formData.email.toLowerCase())
    .single()

  if (existing) {
    // Return existing token so they can still access their download
    return { success: true, token: existing.access_token }
  }

  // Generate access token
  const accessToken = crypto.randomUUID()

  // Insert subscriber
  const { error } = await supabaseAdmin
    .from('email_subscribers')
    .insert({
      product_id: formData.productId,
      email: formData.email.toLowerCase(),
      name: formData.name,
      custom_field: formData.customField || null,
      access_token: accessToken,
    })

  if (error) {
    console.error('Failed to insert email subscriber:', error)
    return { success: false, error: 'Failed to sign up. Please try again.' }
  }

  // Fetch product and creator info for email
  const { data: product } = await supabaseAdmin
    .from('products')
    .select(`
      id,
      title,
      user_id,
      users!inner(display_name, username, accent_color)
    `)
    .eq('id', formData.productId)
    .single()

  // Check if product has files attached
  const { count: fileCount } = await supabaseAdmin
    .from('product_files')
    .select('id', { count: 'exact', head: true })
    .eq('product_id', formData.productId)

  const hasFiles = (fileCount ?? 0) > 0

  // Send confirmation email (fire and forget)
  if (product) {
    const creator = product.users as unknown as {
      display_name: string | null
      username: string
      accent_color: string | null
    }
    sendEmailSignupConfirmation({
      to: formData.email,
      buyerName: formData.name,
      productTitle: product.title,
      downloadUrl: `${APP_URL}/purchase/${accessToken}`,
      creatorName: creator.display_name || creator.username,
      accentColor: creator.accent_color || '#6366f1',
      hasFiles,
    }).catch((err) => console.error('Failed to send signup email:', err))
  }

  return { success: true, token: accessToken }
}

/**
 * Create a pending purchase record before Stripe checkout.
 * This ensures the purchase exists when the webhook arrives.
 */
export async function createPendingPurchase(params: {
  productId: string
  buyerEmail: string
  buyerName: string
  amountCents: number
}): Promise<{ purchaseToken: string } | { error: string }> {
  const purchaseToken = crypto.randomUUID()

  const { error } = await supabaseAdmin.from('purchases').insert({
    product_id: params.productId,
    buyer_email: params.buyerEmail.toLowerCase(),
    buyer_name: params.buyerName,
    amount_cents: params.amountCents,
    currency: 'usd',
    status: 'pending',
    access_token: purchaseToken,
  })

  if (error) {
    console.error('Failed to create pending purchase:', error)
    return { error: 'Failed to initiate checkout' }
  }

  return { purchaseToken }
}
