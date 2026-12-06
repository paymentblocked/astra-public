'use server'

import { stripe } from '@/lib/stripe/client'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'

/**
 * Creates a Stripe Connect Express account (if needed) and returns the onboarding URL.
 * Opens in a new tab so the user can complete Stripe's hosted onboarding flow.
 */
export async function createStripeConnectLink(): Promise<{
  url?: string
  error?: string
  demo_mode?: boolean
}> {
  // Demo mode check - same pattern as signup
  if (!process.env.STRIPE_SECRET_KEY) {
    return { demo_mode: true }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Fetch existing account ID
  const { data: profile } = await supabase
    .from('users')
    .select('stripe_connect_account_id, email')
    .eq('id', user.id)
    .single()

  let accountId = profile?.stripe_connect_account_id

  // Create Express account if none exists
  if (!accountId) {
    const account = await stripe.accounts.create({
      type: 'express',
      email: profile?.email || undefined,
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
    })
    accountId = account.id

    // Store account ID BEFORE generating link (prevents duplicates on retry)
    await supabaseAdmin
      .from('users')
      .update({ stripe_connect_account_id: accountId })
      .eq('id', user.id)
  }

  // Generate onboarding link
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const accountLink = await stripe.accountLinks.create({
    account: accountId,
    refresh_url: `${siteUrl}/dashboard`,
    return_url: `${siteUrl}/dashboard?stripe_connect=complete`,
    type: 'account_onboarding',
  })

  return { url: accountLink.url }
}

/**
 * Checks if Stripe Connect onboarding is complete and updates the checklist state.
 * Called when user returns to dashboard from Stripe onboarding flow.
 */
export async function checkStripeConnectStatus(): Promise<{
  status: 'none' | 'pending' | 'complete'
  error?: string
}> {
  // Demo mode check
  if (!process.env.STRIPE_SECRET_KEY) {
    return { status: 'none' }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { status: 'none', error: 'Not authenticated' }
  }

  const { data: profile } = await supabase
    .from('users')
    .select('stripe_connect_account_id')
    .eq('id', user.id)
    .single()

  if (!profile?.stripe_connect_account_id) {
    return { status: 'none' }
  }

  // Check account status with Stripe
  const account = await stripe.accounts.retrieve(profile.stripe_connect_account_id)

  // Account is complete when details_submitted AND charges_enabled
  const isComplete = account.details_submitted && account.charges_enabled

  if (isComplete) {
    // Update checklist state
    const { data: currentProfile } = await supabase
      .from('users')
      .select('checklist_state')
      .eq('id', user.id)
      .single()

    const currentState = (currentProfile?.checklist_state as Record<string, unknown>) || {}
    await supabaseAdmin
      .from('users')
      .update({
        checklist_state: { ...currentState, stripe_connect: 'complete' },
      })
      .eq('id', user.id)

    return { status: 'complete' }
  }

  return { status: 'pending' }
}

/**
 * Marks the Stripe Connect step as skipped without setting up Stripe.
 */
export async function skipStripeConnect(): Promise<{
  success?: boolean
  error?: string
}> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { data: profile } = await supabase
    .from('users')
    .select('checklist_state')
    .eq('id', user.id)
    .single()

  const currentState = (profile?.checklist_state as Record<string, unknown>) || {}

  const { error } = await supabaseAdmin
    .from('users')
    .update({
      checklist_state: { ...currentState, stripe_connect: 'skipped' },
    })
    .eq('id', user.id)

  if (error) {
    return { error: error.message }
  }

  return { success: true }
}
