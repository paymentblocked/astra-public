-- Migration: 00020_card_bg_color.sql
-- Adds card_bg_color column for secondary color customization (product card backgrounds)

ALTER TABLE users ADD COLUMN IF NOT EXISTS card_bg_color TEXT;
