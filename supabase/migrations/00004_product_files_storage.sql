-- Product Files Storage Bucket Migration
-- Creates the product-files private bucket with RLS policies

-- Note: Storage bucket creation is done via Supabase Dashboard or CLI
-- This migration documents the required configuration:
--
-- Bucket name: product-files
-- Public: false (private - requires signed URLs)
-- File size limit: 52428800 (50MB)
-- Allowed MIME types: application/pdf, application/zip, application/x-zip-compressed,
--   image/jpeg, image/png, image/gif, video/mp4, audio/mpeg, audio/mp3,
--   application/epub+zip, application/vnd.ms-powerpoint,
--   application/vnd.openxmlformats-officedocument.presentationml.presentation

-- Storage RLS policies (applied via Supabase Dashboard):
--
-- 1. "Users can upload to own folder" (INSERT):
--    bucket_id = 'product-files' AND auth.uid()::text = (storage.foldername(name))[1]
--
-- 2. "Users can read own files" (SELECT):
--    bucket_id = 'product-files' AND auth.uid()::text = (storage.foldername(name))[1]
--
-- 3. "Users can delete own files" (DELETE):
--    bucket_id = 'product-files' AND auth.uid()::text = (storage.foldername(name))[1]

-- Add file_url column to product_files if not exists (for backward compatibility with existing signed URL approach)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'product_files' AND column_name = 'file_url'
  ) THEN
    ALTER TABLE product_files ADD COLUMN file_url TEXT;
  END IF;
END $$;

-- Comment documenting the storage setup
COMMENT ON TABLE product_files IS 'Product downloadable files. Storage path format: {user_id}/{timestamp}-{filename}. Bucket: product-files (private).';
