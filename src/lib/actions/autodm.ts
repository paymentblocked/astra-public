'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'

/**
 * Reply keyword with product title for display
 */
export interface AutoDMKeywordDisplay {
  id: string
  keyword: string
  reply_message: string
  product_id: string
  product_title: string
  trigger_count: number
  is_active: boolean
}

/**
 * Get all keywords for current user with product titles.
 */
export async function getKeywords(): Promise<{
  keywords?: AutoDMKeywordDisplay[]
  error?: string
}> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { data, error } = await supabase
    .from('autodm_keywords')
    .select(`
      id,
      keyword,
      reply_message,
      product_id,
      trigger_count,
      is_active,
      products!inner(title)
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching keywords:', error)
    return { error: error.message }
  }

  // Map to display format with product title
  const keywords: AutoDMKeywordDisplay[] = (data || []).map((row) => ({
    id: row.id,
    keyword: row.keyword,
    reply_message: row.reply_message,
    product_id: row.product_id,
    product_title: (row.products as unknown as { title: string }).title,
    trigger_count: row.trigger_count,
    is_active: row.is_active,
  }))

  return { keywords }
}

/**
 * Add a new keyword trigger.
 * Keywords are stored in lowercase for case-insensitive matching.
 */
export async function addKeyword(data: {
  productId: string
  keyword: string
  replyMessage: string
}): Promise<{ success?: boolean; error?: string; keywordId?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Normalize keyword to lowercase
  const normalizedKeyword = data.keyword.toLowerCase().trim()

  if (!normalizedKeyword) {
    return { error: 'Keyword cannot be empty' }
  }

  // Check for duplicate keyword (case-insensitive) for this user
  const { data: existing } = await supabase
    .from('autodm_keywords')
    .select('id')
    .eq('user_id', user.id)
    .eq('keyword', normalizedKeyword)
    .limit(1)

  if (existing && existing.length > 0) {
    return { error: 'This keyword is already in use' }
  }

  // Verify user owns the product
  const { data: product } = await supabase
    .from('products')
    .select('id')
    .eq('id', data.productId)
    .eq('user_id', user.id)
    .single()

  if (!product) {
    return { error: 'Product not found' }
  }

  // Insert keyword
  const { data: inserted, error: insertError } = await supabaseAdmin
    .from('autodm_keywords')
    .insert({
      user_id: user.id,
      product_id: data.productId,
      keyword: normalizedKeyword,
      reply_message: data.replyMessage.trim(),
    })
    .select('id')
    .single()

  if (insertError || !inserted) {
    console.error('Error adding keyword:', insertError)
    return { error: 'Failed to add keyword' }
  }

  revalidatePath('/dashboard/auto-replies')

  return { success: true, keywordId: inserted.id }
}

/**
 * Update an existing keyword.
 * Can update keyword text, reply message, or active status.
 */
export async function updateKeyword(
  keywordId: string,
  data: {
    keyword?: string
    replyMessage?: string
    isActive?: boolean
  }
): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Verify ownership
  const { data: existing } = await supabase
    .from('autodm_keywords')
    .select('id, keyword')
    .eq('id', keywordId)
    .eq('user_id', user.id)
    .single()

  if (!existing) {
    return { error: 'Keyword not found' }
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  }

  // If keyword changed, normalize and check uniqueness
  if (data.keyword !== undefined) {
    const normalizedKeyword = data.keyword.toLowerCase().trim()

    if (!normalizedKeyword) {
      return { error: 'Keyword cannot be empty' }
    }

    // Check for duplicate (excluding current keyword)
    if (normalizedKeyword !== existing.keyword) {
      const { data: duplicate } = await supabase
        .from('autodm_keywords')
        .select('id')
        .eq('user_id', user.id)
        .eq('keyword', normalizedKeyword)
        .neq('id', keywordId)
        .limit(1)

      if (duplicate && duplicate.length > 0) {
        return { error: 'This keyword is already in use' }
      }
    }

    updates.keyword = normalizedKeyword
  }

  if (data.replyMessage !== undefined) {
    updates.reply_message = data.replyMessage.trim()
  }

  if (data.isActive !== undefined) {
    updates.is_active = data.isActive
  }

  const { error: updateError } = await supabaseAdmin
    .from('autodm_keywords')
    .update(updates)
    .eq('id', keywordId)
    .eq('user_id', user.id)

  if (updateError) {
    console.error('Error updating keyword:', updateError)
    return { error: 'Failed to update keyword' }
  }

  revalidatePath('/dashboard/auto-replies')

  return { success: true }
}

/**
 * Delete a keyword.
 * Verifies ownership before deletion.
 */
export async function deleteKeyword(
  keywordId: string
): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Verify ownership via user_id
  const { data: existing } = await supabase
    .from('autodm_keywords')
    .select('id')
    .eq('id', keywordId)
    .eq('user_id', user.id)
    .single()

  if (!existing) {
    return { error: 'Keyword not found' }
  }

  const { error: deleteError } = await supabaseAdmin
    .from('autodm_keywords')
    .delete()
    .eq('id', keywordId)

  if (deleteError) {
    console.error('Error deleting keyword:', deleteError)
    return { error: 'Failed to delete keyword' }
  }

  revalidatePath('/dashboard/auto-replies')

  return { success: true }
}
