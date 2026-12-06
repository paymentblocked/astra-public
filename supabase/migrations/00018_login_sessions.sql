-- Login Sessions Table
-- Tracks user login sessions with IP address and user agent information
-- Enables users to view and manage their active sessions

-- ============================================================================
-- LOGIN_SESSIONS TABLE
-- Tracks active login sessions with metadata for security visibility
-- ============================================================================

CREATE TABLE login_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,  -- Supabase auth session token identifier
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_active_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS immediately after table creation
ALTER TABLE login_sessions ENABLE ROW LEVEL SECURITY;

-- Index for performance
CREATE INDEX idx_login_sessions_user_id ON login_sessions(user_id);
CREATE INDEX idx_login_sessions_session_id ON login_sessions(session_id);

-- RLS Policies for login_sessions table

-- Users can view their own sessions
CREATE POLICY "Users can view own sessions"
  ON login_sessions FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Users can delete their own sessions (for sign out functionality)
CREATE POLICY "Users can delete own sessions"
  ON login_sessions FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Sessions are inserted by the server (service role) during login/signup
-- No direct insert policy for users - auth actions use service role

-- ============================================================================
-- SUMMARY
-- ============================================================================
-- Table created: login_sessions
-- RLS enabled: Yes
-- Indexes created: 2 (user_id, session_id)
-- Policies created: 2 (view own, delete own)
