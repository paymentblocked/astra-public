// Stripe plan definitions and subscription status helpers

export type SubscriptionStatus =
  | 'PENDING'
  | 'ACTIVE_TRIAL'
  | 'ACTIVE_PAID'
  | 'PAST_DUE'
  | 'CANCELED'

export type PlanTier = 'monthly' | 'annual'

/**
 * Length of the trial in days. Used for the copy shown to users and for
 * trial_period_days when the Stripe subscription is created.
 */
export const TRIAL_DAYS = 14

/**
 * Subscription plans.
 *
 * The amounts and labels below are display values only. What a customer is
 * actually charged comes from the Stripe prices behind STRIPE_MONTHLY_PRICE_ID
 * and STRIPE_ANNUAL_PRICE_ID. If you create those prices with other amounts,
 * change these values to match, or the app will show one price and charge
 * another.
 */
export const PLANS = {
  monthly: {
    priceId: process.env.STRIPE_MONTHLY_PRICE_ID!,
    name: 'Monthly' as const,
    price: 1900,
    displayPrice: '$19/mo',
    displayAmount: '$19',
    perMonth: '$19',
    interval: 'month' as const,
    savings: null,
  },
  annual: {
    priceId: process.env.STRIPE_ANNUAL_PRICE_ID!,
    name: 'Annual' as const,
    price: 19000,
    displayPrice: '$190/yr',
    displayAmount: '$190',
    // 19000 / 12, rounded to the cent
    perMonth: '$15.83',
    interval: 'year' as const,
    savings: 'Save $38/year',
  },
} as const

/**
 * Maps Stripe subscription status to Astra's internal subscription status.
 * Used by webhook handlers when syncing subscription state to the database.
 */
export function mapStripeStatus(stripeStatus: string): SubscriptionStatus {
  const map: Record<string, SubscriptionStatus> = {
    trialing: 'ACTIVE_TRIAL',
    active: 'ACTIVE_PAID',
    past_due: 'PAST_DUE',
    canceled: 'CANCELED',
    unpaid: 'PAST_DUE',
    incomplete: 'PENDING',
    incomplete_expired: 'CANCELED',
    paused: 'CANCELED',
  }
  return map[stripeStatus] || 'PENDING'
}

/**
 * Returns true if the user's subscription status allows access to the app.
 * ACTIVE_TRIAL, ACTIVE_PAID, and PAST_DUE (grace period) all grant access.
 */
export function canAccessApp(status: string): boolean {
  return ['ACTIVE_TRIAL', 'ACTIVE_PAID', 'PAST_DUE'].includes(status)
}

/**
 * Returns true if the user should see a payment failure banner.
 * Only shown during PAST_DUE grace period.
 */
export function shouldShowPaymentBanner(status: string): boolean {
  return status === 'PAST_DUE'
}

/**
 * Returns true if the user should see a trial ending banner.
 * Shown when status is ACTIVE_TRIAL and trial ends within 3 days.
 */
export function shouldShowTrialBanner(
  status: string,
  trialEndsAt: string | null
): boolean {
  if (status !== 'ACTIVE_TRIAL' || !trialEndsAt) return false
  const daysLeft = Math.ceil(
    (new Date(trialEndsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  )
  return daysLeft <= 3
}
