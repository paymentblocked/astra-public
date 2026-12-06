-- Add full_name and phone columns to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS full_name TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT;

-- Index for phone lookups (future features)
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
