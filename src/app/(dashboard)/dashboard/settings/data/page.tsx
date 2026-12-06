import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { DataExportCard } from '@/components/settings/data-export-card'

export default async function DataSettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // Fetch user's products for the dropdown filter
  const { data: products } = await supabase
    .from('products')
    .select('id, title')
    .eq('user_id', user.id)
    .is('deleted_at', null)
    .order('title', { ascending: true })

  return <DataExportCard products={products || []} />
}
