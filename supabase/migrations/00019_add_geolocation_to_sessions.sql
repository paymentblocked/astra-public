-- Add Geolocation Columns to Login Sessions
-- Adds city, state, country fields to login_sessions table for human-readable location display

-- ============================================================================
-- ADD GEOLOCATION COLUMNS
-- ============================================================================

ALTER TABLE login_sessions
  ADD COLUMN city TEXT,
  ADD COLUMN state TEXT,
  ADD COLUMN country TEXT;

-- ============================================================================
-- SUMMARY
-- ============================================================================
-- Columns added: city, state, country (all TEXT, nullable)
-- Allows storing geo-location data resolved from IP addresses
