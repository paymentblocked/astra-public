import Stripe from 'stripe'

// In demo mode (no STRIPE_SECRET_KEY), stripe client is null.
// All billing actions check for the key before using this client.
export const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { typescript: true })
  : (null as unknown as Stripe)
