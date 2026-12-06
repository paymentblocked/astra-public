/**
 * OAuth integration providers
 */
export type IntegrationProvider = 'instagram' | 'zoom' | 'google_meet'

/**
 * Integration status
 */
export type IntegrationStatus = 'active' | 'expired' | 'revoked'

/**
 * Full integration record (database row)
 * Contains encrypted tokens - never expose to client
 */
export interface Integration {
  id: string
  user_id: string
  provider: IntegrationProvider
  access_token_encrypted: string
  refresh_token_encrypted: string | null
  token_expires_at: string | null
  scopes: string[] | null
  provider_user_id: string | null
  provider_username: string | null
  provider_avatar_url: string | null
  status: IntegrationStatus
  last_used_at: string | null
  created_at: string
  updated_at: string
}

/**
 * Display-safe integration data for client
 * Excludes encrypted tokens
 */
export interface IntegrationDisplay {
  id: string
  provider: IntegrationProvider
  provider_username: string | null
  provider_avatar_url: string | null
  status: IntegrationStatus
  connected_at: string
  token_expires_at: string | null
}

/**
 * Integration connection state for UI
 */
export interface IntegrationState {
  connected: boolean
  integration?: IntegrationDisplay
  needsReconnect: boolean
}

/**
 * Meeting providers (subset of IntegrationProvider)
 */
export type MeetingProvider = 'zoom' | 'google_meet'

/**
 * Keyword that triggers an automated Instagram reply
 */
export interface AutoDMKeyword {
  id: string
  user_id: string
  product_id: string
  keyword: string
  reply_message: string
  is_active: boolean
  trigger_count: number
  created_at: string
  updated_at: string
}

/**
 * Webinar meeting linked to a product
 */
export interface WebinarMeeting {
  id: string
  product_id: string
  provider: MeetingProvider
  provider_meeting_id: string
  join_url: string
  start_url: string | null
  created_at: string
  updated_at: string
}

/**
 * OAuth callback query parameters
 */
export interface OAuthCallbackParams {
  code: string
  state?: string
  error?: string
  error_description?: string
}
