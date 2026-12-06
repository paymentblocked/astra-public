'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { createMeeting, updateMeeting, deleteMeeting } from '@/lib/integrations/meeting-provider'
import type { MeetingProvider } from '@/types/integrations'

/**
 * Create a meeting when publishing a webinar product.
 */
export async function createWebinarMeeting(
  productId: string
): Promise<{ success?: boolean; error?: string; joinUrl?: string }> {
  // 1. Get authenticated user
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // 2. Fetch product and verify ownership
  const { data: product, error: productError } = await supabase
    .from('products')
    .select('*')
    .eq('id', productId)
    .eq('user_id', user.id)
    .single()

  if (productError || !product) {
    return { error: 'Product not found' }
  }

  if (product.type !== 'webinar') {
    return { error: 'Product is not a webinar' }
  }

  // 3. Get meeting_provider from product.metadata
  const metadata = product.metadata as Record<string, unknown> | null
  const provider = metadata?.meeting_provider as MeetingProvider | null
  const scheduledAt = metadata?.scheduled_at as string | null
  const durationMinutes = metadata?.duration_minutes as number | null

  if (!provider) {
    return { error: 'No meeting provider selected' }
  }

  if (!scheduledAt) {
    return { error: 'No scheduled time set' }
  }

  if (!durationMinutes) {
    return { error: 'No duration set' }
  }

  // 4. Verify provider is connected
  const { data: integration } = await supabaseAdmin
    .from('integrations')
    .select('id, status')
    .eq('user_id', user.id)
    .eq('provider', provider)
    .single()

  if (!integration || integration.status !== 'active') {
    const providerName = provider === 'zoom' ? 'Zoom' : 'Google Meet'
    return { error: `${providerName} is not connected. Please connect it in Settings > Integrations.` }
  }

  // Check if meeting already exists for this product
  const { data: existingMeeting } = await supabaseAdmin
    .from('webinar_meetings')
    .select('id, join_url')
    .eq('product_id', productId)
    .single()

  if (existingMeeting) {
    // Meeting already exists, return the existing URL
    return { success: true, joinUrl: existingMeeting.join_url }
  }

  // 5. Create meeting via provider API
  let meetingDetails
  try {
    meetingDetails = await createMeeting(user.id, provider, {
      title: product.title,
      startTime: scheduledAt,
      durationMinutes,
    })
  } catch (err) {
    console.error('[createWebinarMeeting] Provider API error:', err)
    return { error: err instanceof Error ? err.message : 'Failed to create meeting' }
  }

  // 6. Insert into webinar_meetings table
  const { error: insertError } = await supabaseAdmin
    .from('webinar_meetings')
    .insert({
      product_id: productId,
      provider: meetingDetails.provider,
      provider_meeting_id: meetingDetails.meetingId,
      join_url: meetingDetails.joinUrl,
      start_url: meetingDetails.startUrl || null,
    })

  if (insertError) {
    console.error('[createWebinarMeeting] DB insert error:', insertError)
    return { error: 'Failed to save meeting details' }
  }

  // 7. Update product.metadata.meeting_url with join_url
  const updatedMetadata = {
    ...metadata,
    meeting_url: meetingDetails.joinUrl,
  }

  const { error: updateError } = await supabaseAdmin
    .from('products')
    .update({ metadata: updatedMetadata })
    .eq('id', productId)

  if (updateError) {
    console.error('[createWebinarMeeting] Metadata update error:', updateError)
    // Non-fatal: meeting was created successfully
  }

  revalidatePath('/dashboard/my-store')

  // 8. Return success with joinUrl
  return { success: true, joinUrl: meetingDetails.joinUrl }
}

/**
 * Update meeting when webinar time changes.
 */
export async function updateWebinarMeeting(
  productId: string,
  newTime: string
): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Verify product ownership
  const { data: product } = await supabase
    .from('products')
    .select('id, user_id, metadata')
    .eq('id', productId)
    .eq('user_id', user.id)
    .single()

  if (!product) {
    return { error: 'Product not found' }
  }

  // 1. Fetch webinar_meeting for product
  const { data: meeting, error: meetingError } = await supabaseAdmin
    .from('webinar_meetings')
    .select('*')
    .eq('product_id', productId)
    .single()

  if (meetingError || !meeting) {
    return { error: 'No meeting found for this webinar' }
  }

  // 2. Update via provider API
  try {
    await updateMeeting(
      user.id,
      meeting.provider as MeetingProvider,
      meeting.provider_meeting_id,
      { startTime: newTime }
    )
  } catch (err) {
    console.error('[updateWebinarMeeting] Provider API error:', err)
    return { error: err instanceof Error ? err.message : 'Failed to update meeting' }
  }

  // 3. Update product metadata
  const metadata = product.metadata as Record<string, unknown> | null
  const updatedMetadata = {
    ...metadata,
    scheduled_at: newTime,
  }

  await supabaseAdmin
    .from('products')
    .update({ metadata: updatedMetadata })
    .eq('id', productId)

  revalidatePath('/dashboard/my-store')

  return { success: true }
}

/**
 * Delete meeting when webinar is unpublished/deleted.
 */
export async function deleteWebinarMeeting(
  productId: string
): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Verify product ownership
  const { data: product } = await supabase
    .from('products')
    .select('id, user_id')
    .eq('id', productId)
    .eq('user_id', user.id)
    .single()

  if (!product) {
    return { error: 'Product not found' }
  }

  // 1. Fetch webinar_meeting for product
  const { data: meeting, error: meetingError } = await supabaseAdmin
    .from('webinar_meetings')
    .select('*')
    .eq('product_id', productId)
    .single()

  if (meetingError || !meeting) {
    // No meeting to delete, that's fine
    return { success: true }
  }

  // 2. Delete via provider API (best effort - don't fail if provider delete fails)
  try {
    await deleteMeeting(
      user.id,
      meeting.provider as MeetingProvider,
      meeting.provider_meeting_id
    )
  } catch (err) {
    console.error('[deleteWebinarMeeting] Provider API error (continuing anyway):', err)
    // Continue to delete from DB even if provider delete fails
  }

  // 3. Delete from webinar_meetings table
  const { error: deleteError } = await supabaseAdmin
    .from('webinar_meetings')
    .delete()
    .eq('id', meeting.id)

  if (deleteError) {
    console.error('[deleteWebinarMeeting] DB delete error:', deleteError)
    return { error: 'Failed to delete meeting record' }
  }

  revalidatePath('/dashboard/my-store')

  return { success: true }
}
