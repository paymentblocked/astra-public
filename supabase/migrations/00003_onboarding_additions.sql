-- Migration: 00003_onboarding_additions.sql
-- Creates social_links table and Supabase Storage buckets for onboarding flow

-- ============================================================================
-- SOCIAL LINKS TABLE
-- ============================================================================

CREATE TABLE social_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  url TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE social_links ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_social_links_user_id ON social_links(user_id);

-- Users can view their own social links
CREATE POLICY "Users can view own social links"
  ON social_links FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Users can insert their own social links
CREATE POLICY "Users can insert own social links"
  ON social_links FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Users can update their own social links
CREATE POLICY "Users can update own social links"
  ON social_links FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Users can delete their own social links
CREATE POLICY "Users can delete own social links"
  ON social_links FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Anyone can view social links for public profiles
CREATE POLICY "Anyone can view public social links"
  ON social_links FOR SELECT
  TO anon, authenticated
  USING (true);

-- ============================================================================
-- SUPABASE STORAGE BUCKETS
-- ============================================================================

-- Avatars bucket (public reads, authenticated writes)
INSERT INTO storage.buckets (id, name, public)
  VALUES ('avatars', 'avatars', true);

-- Cover images bucket (public reads, authenticated writes)
INSERT INTO storage.buckets (id, name, public)
  VALUES ('covers', 'covers', true);

-- Product files bucket (private, authenticated access only)
INSERT INTO storage.buckets (id, name, public)
  VALUES ('product-files', 'product-files', false);

-- ============================================================================
-- STORAGE RLS POLICIES
-- ============================================================================

-- Avatars: authenticated users can upload to their own folder
CREATE POLICY "Users can upload own avatars"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Avatars: users can update (upsert) their own avatars
CREATE POLICY "Users can update own avatars"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Avatars: users can select their own avatars (needed for upsert)
CREATE POLICY "Users can select own avatars"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Avatars: users can delete their own avatars
CREATE POLICY "Users can delete own avatars"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Covers: authenticated users can upload to their own folder
CREATE POLICY "Users can upload own covers"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'covers'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Covers: users can update (upsert) their own covers
CREATE POLICY "Users can update own covers"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'covers'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Covers: users can select their own covers
CREATE POLICY "Users can select own covers"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'covers'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Covers: users can delete their own covers
CREATE POLICY "Users can delete own covers"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'covers'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Product files: authenticated users can upload to their own folder
CREATE POLICY "Users can upload own product files"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'product-files'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Product files: users can select their own files
CREATE POLICY "Users can select own product files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'product-files'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Product files: users can update their own files
CREATE POLICY "Users can update own product files"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'product-files'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Product files: users can delete their own files
CREATE POLICY "Users can delete own product files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'product-files'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================================
-- SUMMARY
-- ============================================================================
-- Tables created: 1 (social_links)
-- RLS enabled: 1 table
-- Indexes created: 1 (idx_social_links_user_id)
-- Storage buckets created: 3 (avatars, covers, product-files)
-- Storage RLS policies created: 12 (4 per bucket: INSERT, UPDATE, SELECT, DELETE)
--
-- RLS Pattern: auth.uid() wrapped in SELECT for social_links (consistent with existing schema)
-- Storage Pattern: User-scoped folders via storage.foldername(name)[1] = auth.uid()::text
-- Public access: Anyone can view social links (for public storefronts)
-- Bucket visibility: avatars/covers are public (for storefront display), product-files are private
