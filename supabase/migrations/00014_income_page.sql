-- Migration: Income page enhancements
-- Adds columns to purchases table for Income page display

-- Add payment_method column (populated by Stripe webhook in future)
ALTER TABLE purchases ADD COLUMN payment_method TEXT;

-- Add discount_code column (populated when discount applied)
ALTER TABLE purchases ADD COLUMN discount_code TEXT;

-- Index for income page queries (purchases by user via products join)
-- Optimizes: SELECT ... FROM purchases WHERE product_id IN (...) ORDER BY created_at
CREATE INDEX idx_purchases_product_date ON purchases(product_id, created_at);
