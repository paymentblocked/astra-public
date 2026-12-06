'use server'

import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import type { IntegrationProvider, IntegrationDisplay, IntegrationState } from '@/types/integrations'

/**
 * Get all integrations for the current user.
 * Returns display-safe data (no tokens).
 */
export async function getIntegrations(): Promise<{
  integrations?: IntegrationDisplay[]
  error?: string
}> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { data, error } = await supabase
    .from('integrations')
    .select('id, provider, provider_username, provider_avatar_url, status, created_at, token_expires_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching integrations:', error)
    return { error: error.message }
  }

  // Map to display-safe format
  const integrations: IntegrationDisplay[] = (data || []).map((row) => ({
    id: row.id,
    provider: row.provider as IntegrationProvider,
    provider_username: row.provider_username,
    provider_avatar_url: row.provider_avatar_url,
    status: row.status,
    connected_at: row.created_at,
    token_expires_at: row.token_expires_at,
  }))

  return { integrations }
}

/**
 * Get a specific integration by provider.
 */
export async function getIntegration(
  provider: IntegrationProvider
): Promise<{
  integration?: IntegrationDisplay
  connected: boolean
  error?: string
}> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { connected: false, error: 'Not authenticated' }
  }

  const { data, error } = await supabase
    .from('integrations')
    .select('id, provider, provider_username, provider_avatar_url, status, created_at, token_expires_at')
    .eq('user_id', user.id)
    .eq('provider', provider)
    .maybeSingle()

  if (error) {
    console.error(`Error fetching ${provider} integration:`, error)
    return { connected: false, error: error.message }
  }

  if (!data) {
    return { connected: false }
  }

  const integration: IntegrationDisplay = {
    id: data.id,
    provider: data.provider as IntegrationProvider,
    provider_username: data.provider_username,
    provider_avatar_url: data.provider_avatar_url,
    status: data.status,
    connected_at: data.created_at,
    token_expires_at: data.token_expires_at,
  }

  // Connected means exists and status is active
  const connected = data.status === 'active'

  return { integration, connected }
}

/**
 * Get the connection state for a specific provider.
 * Includes needsReconnect flag for expired/revoked tokens.
 */
export async function getIntegrationState(
  provider: IntegrationProvider
): Promise<IntegrationState> {
  const result = await getIntegration(provider)

  if (!result.integration) {
    return { connected: false, needsReconnect: false }
  }

  const integration = result.integration

  // Check if token is expired or about to expire (within 24 hours)
  let needsReconnect = false
  if (integration.status !== 'active') {
    needsReconnect = true
  } else if (integration.token_expires_at) {
    const expiresAt = new Date(integration.token_expires_at)
    const dayFromNow = new Date(Date.now() + 24 * 60 * 60 * 1000)
    if (expiresAt < dayFromNow) {
      needsReconnect = true
    }
  }

  return {
    connected: result.connected,
    integration,
    needsReconnect,
  }
}

/**
 * Check if a provider is connected (convenience function).
 */
export async function isProviderConnected(
  provider: IntegrationProvider
): Promise<boolean> {
  const result = await getIntegration(provider)
  return result.connected
}

/**
 * Disconnect an integration (delete from database).
 */
export async function disconnectIntegration(
  provider: IntegrationProvider
): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Use admin client to delete (RLS may restrict user deletes)
  const { error } = await supabaseAdmin
    .from('integrations')
    .delete()
    .eq('user_id', user.id)
    .eq('provider', provider)

  if (error) {
    console.error(`Error disconnecting ${provider}:`, error)
    return { error: error.message }
  }

  return { success: true }
}

/**
 * Get whether keyword replies are switched on for the user.
 */
export async function getAutoDMEnabled(): Promise<boolean> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return true // Default to enabled
  }

  const { data } = await supabase
    .from('users')
    .select('global_autodm_enabled')
    .eq('id', user.id)
    .single()

  // Default to true if column doesn't exist or is null
  return data?.global_autodm_enabled ?? true
}

/**
 * Switch keyword replies on or off for the user.
 */
export async function setAutoDMEnabled(enabled: boolean): Promise<{
  success?: boolean
  error?: string
}> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { error } = await supabase
    .from('users')
    .update({ global_autodm_enabled: enabled })
    .eq('id', user.id)

  if (error) {
    console.error('Error updating keyword replies setting:', error)
    return { error: error.message }
  }

  return { success: true }
}
