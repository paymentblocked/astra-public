import type Stripe from 'stripe'
import { stripe } from '@/lib/stripe/client'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { mapStripeStatus } from '@/lib/stripe/config'
import { sendPurchaseConfirmation } from '@/lib/email/client'
import { invalidateAnalyticsCache } from '@/lib/queries/analytics'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Extracts the customer ID string regardless of whether the field is a string
 * or an expanded Customer / DeletedCustomer object.
 */
function extractCustomerId(
  customer: string | Stripe.Customer | Stripe.DeletedCustomer
): string {
  return typeof customer === 'string' ? customer : customer.id
}

// ---------------------------------------------------------------------------
// Event Handlers
// ---------------------------------------------------------------------------

/**
 * Handles customer.subscription.created and customer.subscription.updated.
 * Syncs subscription status, tier, trial dates, and period end to users table.
 */
async function handleSubscriptionChange(
  subscription: Stripe.Subscription
): Promise<void> {
  const customerId = extractCustomerId(subscription.customer)

  // Determine tier by comparing the first line item price to the annual price
  const firstItem = subscription.items.data[0]
  const priceId = firstItem?.price?.id
  const tier = priceId === process.env.STRIPE_ANNUAL_PRICE_ID ? 'annual' : 'monthly'

  const status = mapStripeStatus(subscription.status)

  // In Stripe v20, current_period_end lives on SubscriptionItem, not Subscription
  const periodEnd = firstItem?.current_period_end

  const { error } = await supabaseAdmin
    .from('users')
    .update({
      subscription_status: status,
      stripe_subscription_id: subscription.id,
      subscription_tier: tier,
      trial_ends_at: subscription.trial_end
        ? new Date(subscription.trial_end * 1000).toISOString()
        : null,
      current_period_end: periodEnd
        ? new Date(periodEnd * 1000).toISOString()
        : null,
    })
    .eq('stripe_customer_id', customerId)

  if (error) {
    console.error('Failed to update subscription for customer', customerId, error)
  }
}

/**
 * Handles customer.subscription.deleted.
 * Sets status to CANCELED and preserves current_period_end so the user retains
 * access until the end of their paid period (if applicable).
 */
async function handleSubscriptionDeleted(
  subscription: Stripe.Subscription
): Promise<void> {
  const customerId = extractCustomerId(subscription.customer)

  // In Stripe v20, current_period_end lives on SubscriptionItem, not Subscription
  const periodEnd = subscription.items.data[0]?.current_period_end

  const { error } = await supabaseAdmin
    .from('users')
    .update({
      subscription_status: 'CANCELED',
      current_period_end: periodEnd
        ? new Date(periodEnd * 1000).toISOString()
        : null,
    })
    .eq('stripe_customer_id', customerId)

  if (error) {
    console.error('Failed to cancel subscription for customer', customerId, error)
  }
}

/**
 * Handles customer.subscription.trial_will_end.
 * Fires 3 days before trial expiry. For MVP we log it; the trial_ends_at field
 * is already stored from subscription.created/updated events.
 */
async function handleTrialWillEnd(
  subscription: Stripe.Subscription
): Promise<void> {
  const customerId = extractCustomerId(subscription.customer)
  console.log('Trial ending soon for customer', customerId)
  // Future: set a flag in the DB for an in-app notification
}

/**
 * Handles invoice.payment_failed.
 * The actual status change to PAST_DUE occurs via the subscription.updated event.
 * This handler logs the failure for monitoring.
 */
async function handlePaymentFailed(invoice: Stripe.Invoice): Promise<void> {
  const customerId = extractCustomerId(invoice.customer!)
  console.error('Payment failed for customer', customerId, 'invoice', invoice.id)
}

/**
 * Handles invoice.paid.
 * The actual status change to ACTIVE_PAID occurs via subscription.updated.
 * This handler confirms the payment for monitoring.
 */
async function handleInvoicePaid(invoice: Stripe.Invoice): Promise<void> {
  const customerId = extractCustomerId(invoice.customer!)
  console.log('Invoice paid for customer', customerId, 'amount', invoice.amount_paid)
}

/**
 * Handles checkout.session.completed for one-time product purchases.
 * Updates the pending purchase record to 'completed' and sends confirmation email.
 */
async function handleCheckoutCompleted(
  session: Stripe.Checkout.Session
): Promise<void> {
  // Only handle one-time payments (not subscriptions)
  if (session.mode !== 'payment') {
    return
  }

  const productId = session.metadata?.product_id
  const purchaseToken = session.metadata?.purchase_token
  const buyerName = session.metadata?.buyer_name

  if (!productId || !purchaseToken) {
    console.error('Missing metadata in checkout session', session.id)
    return
  }

  // Update pending purchase to completed
  const { error: updateError } = await supabaseAdmin
    .from('purchases')
    .update({
      status: 'completed',
      stripe_payment_intent_id: session.payment_intent as string,
    })
    .eq('access_token', purchaseToken)

  if (updateError) {
    console.error('Failed to update purchase:', updateError)
    return
  }

  // Fetch product and creator info for email
  const { data: product } = await supabaseAdmin
    .from('products')
    .select(`
      id,
      title,
      price_cents,
      user_id,
      users!inner(display_name, username, accent_color)
    `)
    .eq('id', productId)
    .single()

  if (!product) {
    console.error('Product not found for checkout email:', productId)
    return
  }

  const creator = product.users as unknown as {
    display_name: string | null
    username: string
    accent_color: string | null
  }

  const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  // Send confirmation email (fire and forget)
  sendPurchaseConfirmation({
    to: session.customer_details?.email || '',
    buyerName: buyerName || 'Customer',
    productTitle: product.title,
    amountCents: product.price_cents,
    downloadUrl: `${APP_URL}/purchase/${purchaseToken}`,
    creatorName: creator.display_name || creator.username,
    accentColor: creator.accent_color || '#6366f1',
  }).catch((err) => console.error('Failed to send purchase email:', err))

  // Upsert customer record for the store owner
  const creatorId = product.user_id
  const buyerEmail = session.customer_details?.email?.toLowerCase()

  if (buyerEmail) {
    const { error: customerError } = await supabaseAdmin.rpc('increment_customer_ltv', {
      p_user_id: creatorId,
      p_email: buyerEmail,
      p_name: buyerName || null,
      p_amount: product.price_cents,
    })

    if (customerError) {
      console.error('Failed to upsert customer:', customerError)
      // Don't fail the webhook - customer upsert is non-critical
    }
  }

  // Invalidate analytics cache so dashboard shows fresh data
  invalidateAnalyticsCache()
}

// ---------------------------------------------------------------------------
// POST Route Handler
// ---------------------------------------------------------------------------

export async function POST(request: Request) {
  // 1. Read raw body (NOT .json() - critical for signature verification)
  const body = await request.text()

  // 2. Get signature header
  const signature = request.headers.get('stripe-signature')
  if (!signature) {
    return new Response('Missing stripe-signature header', { status: 400 })
  }

  // 3. Verify signature
  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    )
  } catch (err) {
    console.error('Webhook signature verification failed:', err)
    return new Response('Invalid signature', { status: 400 })
  }

  // 4. Idempotency check - skip if we've already processed this event
  const { data: existing } = await supabaseAdmin
    .from('webhook_events')
    .select('id')
    .eq('stripe_event_id', event.id)
    .single()

  if (existing) {
    return new Response('Already processed', { status: 200 })
  }

  // 5. Record event for idempotency
  await supabaseAdmin.from('webhook_events').insert({
    stripe_event_id: event.id,
    event_type: event.type,
    processed_at: new Date().toISOString(),
  })

  // 6. Route to handler based on event type
  try {
    switch (event.type) {
      case 'customer.subscription.created':
        await handleSubscriptionChange(event.data.object as Stripe.Subscription)
        break

      case 'customer.subscription.updated':
        await handleSubscriptionChange(event.data.object as Stripe.Subscription)
        break

      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object as Stripe.Subscription)
        break

      case 'customer.subscription.trial_will_end':
        await handleTrialWillEnd(event.data.object as Stripe.Subscription)
        break

      case 'invoice.payment_failed':
        await handlePaymentFailed(event.data.object as Stripe.Invoice)
        break

      case 'invoice.paid':
        await handleInvoicePaid(event.data.object as Stripe.Invoice)
        break

      case 'checkout.session.completed':
        await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session)
        break

      default:
        console.log('Unhandled webhook event type:', event.type)
    }
  } catch (err) {
    // 7. Log processing errors but still return 200 to prevent Stripe retries
    // for non-transient errors. Stripe retries on non-200 responses.
    console.error('Error processing webhook event', event.type, err)
  }

  // 8. Return 200
  return new Response('OK', { status: 200 })
}
