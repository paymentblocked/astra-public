'use server'

import { stripe } from '@/lib/stripe/client'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { PLANS, TRIAL_DAYS } from '@/lib/stripe/config'
import { isReservedUsername, RESERVED_USERNAME_MESSAGE } from '@/lib/reserved-usernames'

type SignupData = {
  username: string
  fullName: string
  email: string
  phone: string
  password: string
  selectedPlan: 'monthly' | 'annual'
  paymentMethodId?: string // Optional - not present in demo mode
}

/**
 * Check if a username is available for signup.
 * Returns true if available, false if taken.
 */
export async function checkUsernameAvailability(username: string): Promise<boolean> {
  try {
    const normalizedUsername = username.toLowerCase().trim()

    // Names used by static routes are never available
    if (isReservedUsername(normalizedUsername)) {
      return false
    }

    const { data, error } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('username', normalizedUsername)
      .limit(1)
      .single()

    // If no rows found, username is available
    if (error?.code === 'PGRST116') {
      return true
    }

    // If we got data, username is taken
    if (data) {
      return false
    }

    // Any other error, treat as unavailable (safe default)
    return false
  } catch (err) {
    console.error('[checkUsernameAvailability] Error:', err)
    return false
  }
}

/**
 * Check if an email is available for signup.
 * Returns true if available, false if taken.
 * Checks both users table AND auth.users to catch orphaned auth accounts.
 */
export async function checkEmailAvailability(email: string): Promise<boolean> {
  try {
    const normalizedEmail = email.toLowerCase().trim()

    // Check users table
    const { data: usersData } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('email', normalizedEmail)
      .limit(1)
      .single()

    if (usersData) {
      return false // Email taken in users table
    }

    // Check auth.users table (catches orphaned auth accounts)
    const { data: authData } = await supabaseAdmin.auth.admin.listUsers()
    const authUserExists = authData.users.some(
      (user) => user.email?.toLowerCase() === normalizedEmail
    )

    if (authUserExists) {
      return false // Email taken in auth system
    }

    return true // Email available in both tables
  } catch (err) {
    console.error('[checkEmailAvailability] Error:', err)
    return false // Safe default: treat as unavailable on error
  }
}

/**
 * Create a Stripe SetupIntent for payment collection.
 * Returns clientSecret in production, or demo_mode error if Stripe not configured.
 */
export async function createSignupSetupIntent(): Promise<{
  clientSecret?: string
  error?: string
}> {
  try {
    // Demo mode check
    if (!process.env.STRIPE_SECRET_KEY) {
      return { error: 'demo_mode' }
    }

    // Create SetupIntent without customer (customer doesn't exist yet)
    const setupIntent = await stripe.setupIntents.create({
      automatic_payment_methods: { enabled: true },
    })

    if (!setupIntent.client_secret) {
      return { error: 'Failed to create setup intent' }
    }

    return { clientSecret: setupIntent.client_secret }
  } catch (err) {
    console.error('[createSignupSetupIntent] Error:', err)
    return { error: 'Failed to create setup intent' }
  }
}

/**
 * Complete the signup process by creating auth user, Stripe customer/subscription, and users row.
 * Handles both demo mode (no Stripe) and production mode (with Stripe).
 */
export async function completeSignup(
  data: SignupData
): Promise<{ error?: string; success?: boolean }> {
  try {
    const normalizedEmail = data.email.toLowerCase().trim()
    const normalizedUsername = data.username.toLowerCase().trim()

    if (isReservedUsername(normalizedUsername)) {
      return { error: RESERVED_USERNAME_MESSAGE }
    }

    // Re-check username availability (race condition protection)
    const { data: existingUser } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('username', normalizedUsername)
      .limit(1)
      .single()

    if (existingUser) {
      return { error: 'Username is already taken' }
    }

    // Re-check email availability (race condition protection)
    const { data: existingEmail } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('email', normalizedEmail)
      .limit(1)
      .single()

    if (existingEmail) {
      return { error: 'Email already registered' }
    }

    // Create Supabase auth user (email confirmed immediately - no verification needed for signup)
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: normalizedEmail,
      password: data.password,
      email_confirm: true, // Skip email verification
    })

    if (authError || !authData.user) {
      console.error('[completeSignup] Auth user creation failed:', authError)
      return { error: 'Failed to create account' }
    }

    const userId = authData.user.id
    const trialEndsAt = new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000).toISOString()

    // Demo mode flow (no Stripe)
    if (!process.env.STRIPE_SECRET_KEY) {
      try {
        const { error: insertError } = await supabaseAdmin.from('users').insert({
          id: userId,
          email: normalizedEmail,
          username: normalizedUsername,
          full_name: data.fullName,
          display_name: data.fullName,
          phone: data.phone,
          subscription_status: 'ACTIVE_TRIAL',
          subscription_tier: data.selectedPlan,
          trial_ends_at: trialEndsAt,
          onboarding_step: 1,
          template_id: 'horizon',
        })

        if (insertError) {
          console.error('[completeSignup] Demo mode users insert failed:', insertError)
          // Don't try to clean up auth user - webhook can reconcile
          return { error: 'Failed to create user profile' }
        }

        return { success: true }
      } catch (err) {
        console.error('[completeSignup] Demo mode error:', err)
        return { error: 'Failed to create account' }
      }
    }

    // Production flow (with Stripe)
    try {
      // Create Stripe customer
      const customer = await stripe.customers.create({
        email: normalizedEmail,
        name: data.fullName,
        phone: data.phone,
        payment_method: data.paymentMethodId,
        invoice_settings: {
          default_payment_method: data.paymentMethodId,
        },
        metadata: {
          supabase_user_id: userId,
        },
      })

      // Create subscription with trial
      const subscription = await stripe.subscriptions.create({
        customer: customer.id,
        items: [{ price: PLANS[data.selectedPlan].priceId }],
        trial_period_days: TRIAL_DAYS,
        default_payment_method: data.paymentMethodId,
        metadata: {
          supabase_user_id: userId,
        },
      })

      // Create users row with Stripe IDs
      const { error: insertError } = await supabaseAdmin.from('users').insert({
        id: userId,
        email: normalizedEmail,
        username: normalizedUsername,
        full_name: data.fullName,
        display_name: data.fullName,
        phone: data.phone,
        stripe_customer_id: customer.id,
        stripe_subscription_id: subscription.id,
        subscription_status: 'ACTIVE_TRIAL',
        subscription_tier: data.selectedPlan,
        trial_ends_at: trialEndsAt,
        onboarding_step: 1,
        template_id: 'horizon',
      })

      if (insertError) {
        console.error('[completeSignup] Production users insert failed:', insertError)
        // Don't try to clean up - webhook can reconcile
        return { error: 'Failed to create user profile' }
      }

      return { success: true }
    } catch (stripeErr) {
      console.error('[completeSignup] Stripe error:', stripeErr)

      // Try to clean up auth user if Stripe failed
      try {
        await supabaseAdmin.auth.admin.deleteUser(userId)
      } catch (cleanupErr) {
        console.error('[completeSignup] Cleanup failed:', cleanupErr)
      }

      return { error: 'Failed to set up billing' }
    }
  } catch (err) {
    console.error('[completeSignup] Unexpected error:', err)
    return { error: 'An unexpected error occurred' }
  }
}
