-- Astra Initial Schema Migration
-- Creates all core tables with Row Level Security policies enabled
-- Tables: users, products, product_files, email_subscribers, purchases

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- USERS TABLE
-- Extends auth.users with profile and subscription data
-- ============================================================================

CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  onboarding_step INTEGER DEFAULT 1,
  onboarding_completed_at TIMESTAMPTZ,
  subscription_status TEXT DEFAULT 'PENDING'
    CHECK (subscription_status IN ('PENDING', 'ACTIVE_TRIAL', 'ACTIVE_PAID', 'PAST_DUE', 'CANCELED')),
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ  -- Soft delete support
);

-- Enable RLS immediately after table creation
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table

-- Users can view their own profile
CREATE POLICY "Users can view own profile"
  ON users FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

-- Users can insert their own profile (on signup)
CREATE POLICY "Users can insert own profile"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = id);

-- Anyone can view public profiles by username (for storefronts)
-- Only non-deleted profiles are visible publicly
CREATE POLICY "Anyone can view public profiles"
  ON users FOR SELECT
  TO anon, authenticated
  USING (deleted_at IS NULL);

-- Trigger for updated_at
CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================================
-- PRODUCTS TABLE
-- Single Table Inheritance pattern for all product types
-- ============================================================================

CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL
    CHECK (type IN ('digital_product', 'collect_emails', 'coaching_call', 'url_media_link')),
  title TEXT NOT NULL,
  description TEXT,
  slug TEXT NOT NULL,
  price_cents INTEGER DEFAULT 0,
  currency TEXT DEFAULT 'usd',
  cover_image_url TEXT,
  status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'PUBLISHED', 'UNPUBLISHED')),
  display_order INTEGER DEFAULT 0,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,  -- Soft delete support
  UNIQUE(user_id, slug)
);

-- Enable RLS immediately after table creation
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Indexes for products table (Postgres doesn't auto-create for FKs)
CREATE INDEX idx_products_user_id ON products(user_id);
CREATE INDEX idx_products_status ON products(status);
CREATE INDEX idx_products_user_status ON products(user_id, status);

-- RLS Policies for products table

-- Users can view their own products (including drafts)
CREATE POLICY "Users can view own products"
  ON products FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Users can insert their own products
CREATE POLICY "Users can insert own products"
  ON products FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Users can update their own products
CREATE POLICY "Users can update own products"
  ON products FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Users can delete their own products
CREATE POLICY "Users can delete own products"
  ON products FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Anyone can view published products (for storefronts)
-- Only published, non-deleted products are visible publicly
CREATE POLICY "Anyone can view published products"
  ON products FOR SELECT
  TO anon, authenticated
  USING (status = 'PUBLISHED' AND deleted_at IS NULL);

-- Trigger for updated_at
CREATE TRIGGER products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================================
-- PRODUCT_FILES TABLE
-- Downloadable files attached to digital products
-- ============================================================================

CREATE TABLE product_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size INTEGER,
  mime_type TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS immediately after table creation
ALTER TABLE product_files ENABLE ROW LEVEL SECURITY;

-- Index for product_files table
CREATE INDEX idx_product_files_product_id ON product_files(product_id);

-- RLS Policies for product_files table
-- Access is determined through product ownership

-- Users can view files for their own products
CREATE POLICY "Users can view own product files"
  ON product_files FOR SELECT
  TO authenticated
  USING (
    product_id IN (
      SELECT id FROM products WHERE user_id = (SELECT auth.uid())
    )
  );

-- Users can insert files for their own products
CREATE POLICY "Users can insert own product files"
  ON product_files FOR INSERT
  TO authenticated
  WITH CHECK (
    product_id IN (
      SELECT id FROM products WHERE user_id = (SELECT auth.uid())
    )
  );

-- Users can update files for their own products
CREATE POLICY "Users can update own product files"
  ON product_files FOR UPDATE
  TO authenticated
  USING (
    product_id IN (
      SELECT id FROM products WHERE user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    product_id IN (
      SELECT id FROM products WHERE user_id = (SELECT auth.uid())
    )
  );

-- Users can delete files for their own products
CREATE POLICY "Users can delete own product files"
  ON product_files FOR DELETE
  TO authenticated
  USING (
    product_id IN (
      SELECT id FROM products WHERE user_id = (SELECT auth.uid())
    )
  );

-- ============================================================================
-- EMAIL_SUBSCRIBERS TABLE
-- Emails collected by email signup products
-- ============================================================================

CREATE TABLE email_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  subscribed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(product_id, email)
);

-- Enable RLS immediately after table creation
ALTER TABLE email_subscribers ENABLE ROW LEVEL SECURITY;

-- Index for email_subscribers table
CREATE INDEX idx_subscribers_product_id ON email_subscribers(product_id);

-- RLS Policies for email_subscribers table

-- Users can view subscribers for their own products
CREATE POLICY "Users can view own subscribers"
  ON email_subscribers FOR SELECT
  TO authenticated
  USING (
    product_id IN (
      SELECT id FROM products WHERE user_id = (SELECT auth.uid())
    )
  );

-- Anyone can subscribe (insert) to an email collection
-- This allows anonymous visitors to submit their email
CREATE POLICY "Anyone can subscribe"
  ON email_subscribers FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Users can delete subscribers from their own products
CREATE POLICY "Users can delete own subscribers"
  ON email_subscribers FOR DELETE
  TO authenticated
  USING (
    product_id IN (
      SELECT id FROM products WHERE user_id = (SELECT auth.uid())
    )
  );

-- ============================================================================
-- PURCHASES TABLE
-- Records of completed purchases for digital products
-- ============================================================================

CREATE TABLE purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id),
  buyer_email TEXT NOT NULL,
  buyer_name TEXT,
  stripe_payment_intent_id TEXT,
  amount_cents INTEGER NOT NULL,
  currency TEXT DEFAULT 'usd',
  status TEXT DEFAULT 'pending'
    CHECK (status IN ('pending', 'completed', 'refunded', 'failed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS immediately after table creation
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;

-- Indexes for purchases table
CREATE INDEX idx_purchases_product_id ON purchases(product_id);
CREATE INDEX idx_purchases_buyer_email ON purchases(buyer_email);

-- RLS Policies for purchases table

-- Users can view purchases for their own products
CREATE POLICY "Users can view own product purchases"
  ON purchases FOR SELECT
  TO authenticated
  USING (
    product_id IN (
      SELECT id FROM products WHERE user_id = (SELECT auth.uid())
    )
  );

-- Purchases are inserted by the server (service role) during checkout
-- No direct insert policy for users/anon - Stripe webhook handler uses service role

-- ============================================================================
-- SUMMARY
-- ============================================================================
-- Tables created: 5 (users, products, product_files, email_subscribers, purchases)
-- RLS enabled: 5 tables
-- Indexes created: 7
-- Triggers created: 2 (updated_at on users and products)
--
-- RLS Pattern: All auth.uid() calls wrapped in SELECT for performance
-- Multi-tenant isolation: Users can only access their own data
-- Public access: Storefronts can view published products and public profiles
-- Email collection: Anonymous users can subscribe to products
