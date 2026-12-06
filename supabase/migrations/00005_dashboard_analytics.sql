-- Migration: 00005_dashboard_analytics.sql
-- Purpose: Add page view tracking table and store appearance columns for dashboard analytics

-- Page views table for analytics
CREATE TABLE page_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS immediately after table creation
ALTER TABLE page_views ENABLE ROW LEVEL SECURITY;

-- Index for analytics aggregation queries (product + date range)
CREATE INDEX idx_page_views_product_date ON page_views(product_id, viewed_at);

-- Creators can view their own page views (via product ownership)
CREATE POLICY "Users can view own product page views"
  ON page_views FOR SELECT
  TO authenticated
  USING (
    product_id IN (
      SELECT id FROM products WHERE user_id = (SELECT auth.uid())
    )
  );

-- Anyone can insert page views (public storefront visits)
CREATE POLICY "Anyone can log page views"
  ON page_views FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Add store appearance columns to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS accent_color TEXT DEFAULT '#8b5cf6';
ALTER TABLE users ADD COLUMN IF NOT EXISTS store_layout TEXT DEFAULT 'grid'
  CHECK (store_layout IN ('grid', 'list'));
