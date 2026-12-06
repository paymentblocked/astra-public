-- ============================================================================
-- Migration: 00017_notification_preferences.sql
-- Purpose: Add notification_preferences JSONB column to users table
-- ============================================================================

-- Add notification_preferences column to users table
-- JSONB allows flexible storage of notification toggle states
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS notification_preferences JSONB DEFAULT '{}'::jsonb;

-- Add comment for documentation
COMMENT ON COLUMN public.users.notification_preferences IS 'User notification preferences as JSONB object';
