-- Migration: 00011_store_design.sql
-- Adds template_id and font_family columns for store design customization

-- ============================================================================
-- USERS TABLE ADDITIONS
-- ============================================================================

-- Template ID: references which template the user has selected
ALTER TABLE users ADD COLUMN IF NOT EXISTS template_id TEXT DEFAULT 'blush';

-- Font family: custom font selection for the storefront
ALTER TABLE users ADD COLUMN IF NOT EXISTS font_family TEXT DEFAULT 'Inter';

-- ============================================================================
-- SUMMARY
-- ============================================================================
-- Columns added to users table: 2 (template_id, font_family)
-- Default template: 'blush' (matches getDefaultTemplate())
-- Default font: 'Inter' (standard sans-serif)
