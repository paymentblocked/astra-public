-- Migration: Product types
-- Date: 2026-02-04
-- Description: Replace the product type CHECK constraint with the four types the app supports

-- Drop existing type constraint
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_type_check;

-- Download, email signup, link and webinar
ALTER TABLE products ADD CONSTRAINT products_type_check
  CHECK (type IN (
    'digital_product',
    'collect_emails',
    'url_media',
    'webinar'
  ));
