'use server'

import { stripe } from '@/lib/stripe/client'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'
import { PLANS, TRIAL_DAYS, type PlanTier } from '@/lib/stripe/config'

export type BillingResult = {
  error?: string
  success?: boolean
}

export async function createCheckoutSession(tier: PlanTier): Promise<BillingResult> {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return { error: 'You must be logged in' }
  }

  // The tier comes from the browser, so check it before using it
  if (tier !== 'monthly' && tier !== 'annual') {
    return { error: 'Invalid plan selected' }
  }

  // Demo mode: skip Stripe, activate trial directly
  if (!process.env.STRIPE_SECRET_KEY) {
    const trialEnd = new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000).toISOString()

    await supabaseAdmin
      .from('users')
      .update({
        subscription_status: 'ACTIVE_TRIAL',
        subscription_tier: tier,
        trial_ends_at: trialEnd,
      })
      .eq('id', user.id)

    redirect('/dashboard?checkout=success')
  }

  // Look up user profile for existing Stripe customer ID
  const { data: profile } = await supabase
    .from('users')
    .select('stripe_customer_id')
    .eq('id', user.id)
    .single()

  let customerId = profile?.stripe_customer_id

  // Create Stripe customer if none exists
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      metadata: { supabase_user_id: user.id },
    })
    customerId = customer.id

    // Store customer ID using admin client to bypass RLS
    await supabaseAdmin
      .from('users')
      .update({ stripe_customer_id: customerId })
      .eq('id', user.id)
  }

  // Price IDs are server-only environment variables, so resolve them here
  const priceId = PLANS[tier].priceId
  if (!priceId) {
    return { error: 'This plan has no Stripe price ID configured' }
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    line_items: [{ price: priceId, quantity: 1 }],
    subscription_data: {
      trial_period_days: TRIAL_DAYS,
      metadata: { supabase_user_id: user.id },
    },
    success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?checkout=success`,
    cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard/select-plan?checkout=canceled`,
  })

  if (!session.url) {
    return { error: 'Failed to create checkout session' }
  }

  redirect(session.url)
}

export async function createPortalSession(): Promise<BillingResult> {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return { error: 'You must be logged in' }
  }

  const { data: profile } = await supabase
    .from('users')
    .select('stripe_customer_id')
    .eq('id', user.id)
    .single()

  // Demo mode: no Stripe portal available
  if (!process.env.STRIPE_SECRET_KEY) {
    return { error: 'Billing portal is not available in demo mode' }
  }

  if (!profile?.stripe_customer_id) {
    return { error: 'No billing account found' }
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: profile.stripe_customer_id,
    return_url: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard/settings/billing`,
  })

  redirect(session.url)
}

export async function switchPlan(targetTier: PlanTier): Promise<BillingResult> {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return { error: 'You must be logged in' }
  }

  const { data: profile } = await supabase
    .from('users')
    .select('stripe_subscription_id, subscription_tier')
    .eq('id', user.id)
    .single()

  // Demo mode: update tier directly in database
  if (!process.env.STRIPE_SECRET_KEY) {
    if (profile?.subscription_tier === targetTier) {
      return { error: 'Already on this plan' }
    }

    await supabaseAdmin
      .from('users')
      .update({ subscription_tier: targetTier })
      .eq('id', user.id)

    return { success: true }
  }

  if (!profile?.stripe_subscription_id) {
    return { error: 'No active subscription' }
  }

  if (profile.subscription_tier === targetTier) {
    return { error: 'Already on this plan' }
  }

  const subscription = await stripe.subscriptions.retrieve(profile.stripe_subscription_id)
  const targetPriceId = PLANS[targetTier].priceId
  const isUpgrade = targetTier === 'annual'

  await stripe.subscriptions.update(profile.stripe_subscription_id, {
    items: [{ id: subscription.items.data[0].id, price: targetPriceId }],
    proration_behavior: isUpgrade ? 'always_invoice' : 'none',
  })

  return { success: true }
}

export type Invoice = {
  id: string
  amount_paid: number
  created: number
  invoice_pdf: string | null
  status: string
}

export async function getInvoiceHistory(): Promise<{
  invoices?: Invoice[]
  error?: string
}> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  const { data: profile } = await supabase
    .from('users')
    .select('stripe_customer_id')
    .eq('id', user.id)
    .single()

  // Demo mode: no invoices
  if (!stripe || !process.env.STRIPE_SECRET_KEY) {
    return { invoices: [] }
  }

  if (!profile?.stripe_customer_id) {
    return { invoices: [] }
  }

  try {
    const invoices = await stripe.invoices.list({
      customer: profile.stripe_customer_id,
      limit: 6,
      status: 'paid',
    })

    return {
      invoices: invoices.data.map((inv) => ({
        id: inv.id,
        amount_paid: inv.amount_paid,
        created: inv.created,
        invoice_pdf: inv.invoice_pdf ?? null,
        status: inv.status || 'unknown',
      })),
    }
  } catch (err) {
    console.error('[getInvoiceHistory] Error:', err)
    return { error: 'Failed to fetch invoices' }
  }
}

export async function createSetupIntent(): Promise<{
  clientSecret?: string
  error?: string
}> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  const { data: profile } = await supabase
    .from('users')
    .select('stripe_customer_id')
    .eq('id', user.id)
    .single()

  // Demo mode: no card management
  if (!stripe || !process.env.STRIPE_SECRET_KEY) {
    return { error: 'Card management not available in demo mode' }
  }

  if (!profile?.stripe_customer_id) {
    return { error: 'No billing account found' }
  }

  try {
    const setupIntent = await stripe.setupIntents.create({
      customer: profile.stripe_customer_id,
      automatic_payment_methods: { enabled: true },
    })

    return { clientSecret: setupIntent.client_secret || undefined }
  } catch (err) {
    console.error('[createSetupIntent] Error:', err)
    return { error: 'Failed to create setup intent' }
  }
}

export async function updateDefaultPaymentMethod(
  paymentMethodId: string
): Promise<BillingResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  const { data: profile } = await supabase
    .from('users')
    .select('stripe_subscription_id')
    .eq('id', user.id)
    .single()

  if (!stripe || !process.env.STRIPE_SECRET_KEY) {
    return { error: 'Not available in demo mode' }
  }

  if (!profile?.stripe_subscription_id) {
    return { error: 'No active subscription' }
  }

  try {
    await stripe.subscriptions.update(profile.stripe_subscription_id, {
      default_payment_method: paymentMethodId,
    })
    return { success: true }
  } catch (err) {
    console.error('[updateDefaultPaymentMethod] Error:', err)
    return { error: 'Failed to update payment method' }
  }
}

export async function cancelSubscription(): Promise<BillingResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  const { data: profile } = await supabase
    .from('users')
    .select('stripe_subscription_id')
    .eq('id', user.id)
    .single()

  // Demo mode: update database directly
  if (!stripe || !process.env.STRIPE_SECRET_KEY) {
    await supabaseAdmin
      .from('users')
      .update({ subscription_status: 'CANCELED' })
      .eq('id', user.id)
    return { success: true }
  }

  if (!profile?.stripe_subscription_id) {
    return { error: 'No active subscription' }
  }

  try {
    // Schedule cancellation at period end (keeps access until paid period expires)
    await stripe.subscriptions.update(profile.stripe_subscription_id, {
      cancel_at_period_end: true,
    })
    return { success: true }
  } catch (err) {
    console.error('[cancelSubscription] Error:', err)
    return { error: 'Failed to cancel subscription' }
  }
}

export async function getSubscriptionDetails(): Promise<{
  status?: string
  tier?: string
  trialEndsAt?: string | null
  currentPeriodEnd?: string | null
  cancelAtPeriodEnd?: boolean
  error?: string
}> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Not authenticated' }

  const { data: profile } = await supabase
    .from('users')
    .select('subscription_status, subscription_tier, trial_ends_at, current_period_end, stripe_subscription_id')
    .eq('id', user.id)
    .single()

  if (!profile) return { error: 'Profile not found' }

  let cancelAtPeriodEnd = false

  // Check Stripe for cancel_at_period_end status
  if (stripe && profile.stripe_subscription_id) {
    try {
      const subscription = await stripe.subscriptions.retrieve(profile.stripe_subscription_id)
      cancelAtPeriodEnd = subscription.cancel_at_period_end
    } catch {
      // Ignore - use default false
    }
  }

  return {
    status: profile.subscription_status || 'PENDING',
    tier: profile.subscription_tier || null,
    trialEndsAt: profile.trial_ends_at || null,
    currentPeriodEnd: profile.current_period_end || null,
    cancelAtPeriodEnd,
  }
}
