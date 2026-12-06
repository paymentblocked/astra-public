-- Astra Analytics Backend Migration
-- Creates store_visits and customers tables for store-level analytics
-- Adds increment_customer_ltv function for atomic customer upserts
-- Adds index on purchases table for date-range queries

-- ============================================================================
-- STORE_VISITS TABLE
-- Store-level visit tracking with traffic source attribution
-- (distinct from product-level page_views in migration 00005)
-- ============================================================================

CREATE TABLE store_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source TEXT NOT NULL DEFAULT 'direct'
    CHECK (source IN ('direct', 'instagram', 'tiktok', 'twitter', 'google', 'other')),
  visited_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS immediately after table creation
ALTER TABLE store_visits ENABLE ROW LEVEL SECURITY;

-- Indexes for analytics queries
CREATE INDEX idx_store_visits_user_date ON store_visits(user_id, visited_at);
CREATE INDEX idx_store_visits_user_source ON store_visits(user_id, source);

-- RLS Policies for store_visits table

-- Anyone can insert store visits (public storefront visits)
CREATE POLICY "Anyone can log store visits"
  ON store_visits FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Users can view their own store visits
CREATE POLICY "Users can view own store visits"
  ON store_visits FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- ============================================================================
-- CUSTOMERS TABLE
-- Per-store customer records with lifetime value tracking
-- ============================================================================

CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT,
  lifetime_value_cents INTEGER DEFAULT 0,
  order_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, email)
);

-- Enable RLS immediately after table creation
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

-- Indexes for customers table
CREATE INDEX idx_customers_user_id ON customers(user_id);
CREATE INDEX idx_customers_user_email ON customers(user_id, email);

-- RLS Policies for customers table

-- Users can view their own customers
CREATE POLICY "Users can view own customers"
  ON customers FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Service role handles inserts/updates (via webhooks and API routes)
CREATE POLICY "Service role manages customers"
  ON customers FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Trigger for updated_at (reuses existing function from migration 00001)
CREATE TRIGGER customers_updated_at
  BEFORE UPDATE ON customers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================================
-- INCREMENT_CUSTOMER_LTV FUNCTION
-- Atomic upsert for customer records during purchase processing
-- ============================================================================

CREATE OR REPLACE FUNCTION increment_customer_ltv(
  p_user_id UUID,
  p_email TEXT,
  p_name TEXT,
  p_amount INTEGER
) RETURNS void AS $$
BEGIN
  INSERT INTO customers (user_id, email, name, lifetime_value_cents, order_count)
  VALUES (p_user_id, p_email, p_name, p_amount, 1)
  ON CONFLICT (user_id, email) DO UPDATE SET
    lifetime_value_cents = customers.lifetime_value_cents + p_amount,
    order_count = customers.order_count + 1,
    name = COALESCE(EXCLUDED.name, customers.name),
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- PURCHASES TABLE INDEX
-- Add index for Income page date-range queries
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_purchases_created_at ON purchases(created_at);

-- ============================================================================
-- SUMMARY
-- ============================================================================
-- Tables created: 2 (store_visits, customers)
-- Functions created: 1 (increment_customer_ltv)
-- Indexes created: 5 (2 on store_visits, 2 on customers, 1 on purchases)
-- RLS enabled: 2 tables
-- Triggers created: 1 (updated_at on customers)
--
-- RLS Pattern: All auth.uid() calls wrapped in SELECT for performance
-- store_visits: Anon INSERT, authenticated SELECT own data
-- customers: Authenticated SELECT own data, service_role for mutations
