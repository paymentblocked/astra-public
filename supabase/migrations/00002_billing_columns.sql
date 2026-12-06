-- Billing Columns Migration
-- Adds subscription tier, trial tracking, and period tracking to users table.
-- Creates webhook_events table for idempotent webhook processing.

-- ============================================================================
-- ADD BILLING COLUMNS TO USERS TABLE
-- ============================================================================

-- Track which plan the user is on (monthly or annual)
ALTER TABLE users ADD COLUMN IF NOT EXISTS subscription_tier TEXT
  CHECK (subscription_tier IN ('monthly', 'annual'));

-- Track when the user's trial period ends
ALTER TABLE users ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ;

-- Track when the current billing period ends
ALTER TABLE users ADD COLUMN IF NOT EXISTS current_period_end TIMESTAMPTZ;

-- Index for subscription status queries in middleware
CREATE INDEX idx_users_subscription_status ON users(subscription_status);

-- ============================================================================
-- WEBHOOK EVENTS TABLE
-- Used for idempotent webhook processing - prevents duplicate event handling
-- ============================================================================

CREATE TABLE webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stripe_event_id TEXT UNIQUE NOT NULL,
  event_type TEXT NOT NULL,
  processed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS (no policies needed - only service role writes to this table)
ALTER TABLE webhook_events ENABLE ROW LEVEL SECURITY;

-- Index for fast idempotency lookups by Stripe event ID
CREATE INDEX idx_webhook_events_stripe_event_id ON webhook_events(stripe_event_id);

-- ============================================================================
-- SUMMARY
-- ============================================================================
-- Columns added to users: subscription_tier, trial_ends_at, current_period_end
-- Tables created: webhook_events (for idempotent webhook processing)
-- Indexes created: idx_users_subscription_status, idx_webhook_events_stripe_event_id
-- RLS enabled on webhook_events (no user-facing policies, service role only)
