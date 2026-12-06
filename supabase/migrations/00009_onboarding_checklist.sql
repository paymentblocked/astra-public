-- Migration: Add Stripe Connect and checklist state tracking

-- Add Stripe Connect account ID for Express payouts
ALTER TABLE users ADD COLUMN IF NOT EXISTS stripe_connect_account_id TEXT;

-- Add checklist state for tracking step completion
-- Format: {"profile_picture": true, "social_links": true, "stripe_connect": "skipped"|"complete", "first_product": true}
ALTER TABLE users ADD COLUMN IF NOT EXISTS checklist_state JSONB DEFAULT '{}';
