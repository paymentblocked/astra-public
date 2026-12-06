-- Integrations Migration
-- Creates tables for OAuth integrations (Instagram, Zoom, Google Meet),
-- reply keywords, and webinar meetings
-- ============================================================================

-- ============================================================================
-- INTEGRATIONS TABLE
-- OAuth token storage for Instagram, Zoom, and Google Meet
-- ============================================================================

CREATE TABLE integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('instagram', 'zoom', 'google_meet')),
  access_token_encrypted TEXT NOT NULL,
  refresh_token_encrypted TEXT,
  token_expires_at TIMESTAMPTZ,
  scopes TEXT[],
  provider_user_id TEXT,
  provider_username TEXT,
  provider_avatar_url TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'expired', 'revoked')),
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, provider)
);

-- Enable RLS
ALTER TABLE integrations ENABLE ROW LEVEL SECURITY;

-- Indexes
CREATE INDEX idx_integrations_user_provider ON integrations(user_id, provider);

-- RLS Policies: Users can only access their own integrations
CREATE POLICY "Users can view own integrations"
  ON integrations FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can insert own integrations"
  ON integrations FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can update own integrations"
  ON integrations FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can delete own integrations"
  ON integrations FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Trigger for updated_at
CREATE TRIGGER integrations_updated_at
  BEFORE UPDATE ON integrations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================================
-- AUTODM_KEYWORDS TABLE
-- Keyword triggers for automated DM replies
-- ============================================================================

CREATE TABLE autodm_keywords (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  keyword TEXT NOT NULL,
  reply_message TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  trigger_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, keyword)
);

-- Enable RLS
ALTER TABLE autodm_keywords ENABLE ROW LEVEL SECURITY;

-- Indexes
CREATE INDEX idx_autodm_keywords_user ON autodm_keywords(user_id);
CREATE INDEX idx_autodm_keywords_product ON autodm_keywords(product_id);

-- RLS Policies: Users can only access their own keywords
CREATE POLICY "Users can view own autodm keywords"
  ON autodm_keywords FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can insert own autodm keywords"
  ON autodm_keywords FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can update own autodm keywords"
  ON autodm_keywords FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can delete own autodm keywords"
  ON autodm_keywords FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Trigger for updated_at
CREATE TRIGGER autodm_keywords_updated_at
  BEFORE UPDATE ON autodm_keywords
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================================
-- WEBINAR_MEETINGS TABLE
-- Links webinar products to Zoom/Google Meet meetings
-- ============================================================================

CREATE TABLE webinar_meetings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('zoom', 'google_meet')),
  provider_meeting_id TEXT NOT NULL,
  join_url TEXT NOT NULL,
  start_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(product_id)
);

-- Enable RLS
ALTER TABLE webinar_meetings ENABLE ROW LEVEL SECURITY;

-- Indexes
CREATE INDEX idx_webinar_meetings_product ON webinar_meetings(product_id);

-- RLS Policies: Users can access meetings for their products
CREATE POLICY "Users can view own webinar meetings"
  ON webinar_meetings FOR SELECT
  TO authenticated
  USING (
    product_id IN (
      SELECT id FROM products WHERE user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "Users can insert own webinar meetings"
  ON webinar_meetings FOR INSERT
  TO authenticated
  WITH CHECK (
    product_id IN (
      SELECT id FROM products WHERE user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "Users can update own webinar meetings"
  ON webinar_meetings FOR UPDATE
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

CREATE POLICY "Users can delete own webinar meetings"
  ON webinar_meetings FOR DELETE
  TO authenticated
  USING (
    product_id IN (
      SELECT id FROM products WHERE user_id = (SELECT auth.uid())
    )
  );

-- ============================================================================
-- ADD GLOBAL KEYWORD REPLIES TOGGLE TO USERS TABLE
-- Master switch to pause all keyword replies
-- ============================================================================

ALTER TABLE users ADD COLUMN global_autodm_enabled BOOLEAN DEFAULT true;

-- ============================================================================
-- SUMMARY
-- ============================================================================
-- Tables created: 3 (integrations, autodm_keywords, webinar_meetings)
-- Column added: 1 (users.global_autodm_enabled)
-- RLS enabled: 3 tables
-- Indexes created: 4
-- Triggers created: 2 (updated_at on integrations and autodm_keywords)
--
-- RLS Pattern: Users can only access their own integrations and keywords
-- Webinar meetings: Access through product ownership
