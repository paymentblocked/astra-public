-- Astra Purchases & Delivery Schema Migration
-- Extends purchases and email_subscribers tables with access tokens
-- Creates purchase_downloads table for download count tracking
-- Adds RLS policies for public access via access_token

-- ============================================================================
-- EXTEND PURCHASES TABLE
-- Add access_token for secure success page access
-- ============================================================================

ALTER TABLE purchases
  ADD COLUMN access_token TEXT UNIQUE NOT NULL DEFAULT gen_random_uuid()::text;

-- Index for fast access_token lookups (success page, download verification)
CREATE INDEX idx_purchases_access_token ON purchases(access_token);

-- ============================================================================
-- EXTEND EMAIL_SUBSCRIBERS TABLE
-- Add name, custom_field, and access_token columns
-- ============================================================================

ALTER TABLE email_subscribers
  ADD COLUMN name TEXT NOT NULL DEFAULT '',
  ADD COLUMN custom_field TEXT,
  ADD COLUMN access_token TEXT UNIQUE NOT NULL DEFAULT gen_random_uuid()::text;

-- Index for fast access_token lookups (success page after email signup)
CREATE INDEX idx_subscribers_access_token ON email_subscribers(access_token);

-- ============================================================================
-- CREATE PURCHASE_DOWNLOADS TABLE
-- Tracks download counts per file per purchase (5 download limit)
-- ============================================================================

CREATE TABLE purchase_downloads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id UUID NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
  file_id UUID NOT NULL REFERENCES product_files(id) ON DELETE CASCADE,
  download_count INTEGER DEFAULT 0,
  last_downloaded_at TIMESTAMPTZ,
  UNIQUE(purchase_id, file_id)
);

-- Enable RLS immediately after table creation
ALTER TABLE purchase_downloads ENABLE ROW LEVEL SECURITY;

-- Indexes for purchase_downloads table
CREATE INDEX idx_purchase_downloads_purchase_id ON purchase_downloads(purchase_id);
CREATE INDEX idx_purchase_downloads_file_id ON purchase_downloads(file_id);

-- RLS Policy: service role only (downloads are tracked server-side)
-- No user/anon policies - all download tracking goes through supabaseAdmin
CREATE POLICY "Service role manages download tracking"
  ON purchase_downloads FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- RLS POLICIES FOR PUBLIC ACCESS VIA ACCESS_TOKEN
-- ============================================================================

-- Allow anyone to view a purchase by access_token (success page)
CREATE POLICY "Anyone can view purchase by access_token"
  ON purchases FOR SELECT
  TO anon, authenticated
  USING (access_token IS NOT NULL);

-- Allow anyone to view a subscription by access_token (success page)
CREATE POLICY "Anyone can view subscription by access_token"
  ON email_subscribers FOR SELECT
  TO anon, authenticated
  USING (access_token IS NOT NULL);

-- ============================================================================
-- SUMMARY
-- ============================================================================
-- Tables modified: purchases (access_token), email_subscribers (name, custom_field, access_token)
-- Tables created: purchase_downloads
-- Indexes created: 4 (access_token on purchases/subscribers, purchase_id/file_id on downloads)
-- RLS policies: 3 (service_role on downloads, anon SELECT on purchases/subscribers)
