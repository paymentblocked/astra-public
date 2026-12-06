-- Landing Pages table for private product links
-- Migration: 00010_landing_pages.sql
-- Purpose: Allow creators to generate unique landing page URLs for their products

CREATE TABLE landing_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,  -- Unique URL token for public access
  label TEXT,  -- Optional label for creator's reference (e.g., "Summer Sale", "Instagram Bio")
  views INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE landing_pages ENABLE ROW LEVEL SECURITY;

-- Index for fast token lookup (used by public route)
CREATE INDEX idx_landing_pages_token ON landing_pages(token);

-- Index for listing user's landing pages
CREATE INDEX idx_landing_pages_user_id ON landing_pages(user_id);

-- RLS Policies

-- Users can view their own landing pages (for dashboard listing)
CREATE POLICY "Users can view own landing pages"
  ON landing_pages FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Users can insert their own landing pages
CREATE POLICY "Users can insert own landing pages"
  ON landing_pages FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Users can delete their own landing pages
CREATE POLICY "Users can delete own landing pages"
  ON landing_pages FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Anyone can view landing page by token (for public access to the page)
-- This allows the public route to fetch landing page data
CREATE POLICY "Anyone can view landing page by token"
  ON landing_pages FOR SELECT
  TO anon, authenticated
  USING (true);
