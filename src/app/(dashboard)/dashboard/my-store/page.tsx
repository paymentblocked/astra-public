import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { DashboardTopbar } from '@/components/dashboard/dashboard-topbar'
import { MyStoreClient } from '@/components/my-store/my-store-client'
import { resolveStoreFont } from '@/lib/store-templates'
import type { Product } from '@/types/products'
import type { LandingPageWithProduct } from '@/lib/actions/landing-pages'

export default async function MyStorePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // Fetch user profile with all needed fields
  const { data: profile } = await supabase
    .from('users')
    .select('username, display_name, avatar_url, accent_color, card_bg_color, store_layout, bio, template_id, font_family')
    .eq('id', user.id)
    .single()

  // Fetch social links ordered by display_order
  const { data: socialLinks } = await supabase
    .from('social_links')
    .select('id, platform, url, display_order')
    .eq('user_id', user.id)
    .order('display_order', { ascending: true })

  // Fetch non-deleted products ordered by display_order
  const { data: products } = await supabase
    .from('products')
    .select('*')
    .eq('user_id', user.id)
    .is('deleted_at', null)
    .order('display_order', { ascending: true })

  // Fetch landing pages with product info
  const { data: landingPagesData } = await supabase
    .from('landing_pages')
    .select(`
      id,
      token,
      label,
      views,
      created_at,
      products!inner (
        id,
        title,
        description,
        slug,
        type,
        price_cents,
        cover_image_url
      )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  // Transform landing pages to expected type
  const landingPages: LandingPageWithProduct[] = (landingPagesData || []).map((item) => ({
    id: item.id,
    token: item.token,
    label: item.label,
    views: item.views,
    created_at: item.created_at,
    product: item.products as unknown as LandingPageWithProduct['product'],
  }))

  return (
    <>
      <DashboardTopbar pageTitle="My Store" username={profile?.username || ''} />
      <MyStoreClient
        profile={{
          username: profile?.username || '',
          display_name: profile?.display_name || null,
          avatar_url: profile?.avatar_url || null,
          bio: profile?.bio || null,
          accent_color: profile?.accent_color || '#7c5ce7',
          card_bg_color: profile?.card_bg_color || null,
          store_layout: (profile?.store_layout as 'grid' | 'list') || 'grid',
          template_id: profile?.template_id || 'horizon',
          font_family: resolveStoreFont(profile?.font_family),
        }}
        socialLinks={socialLinks || []}
        products={(products as Product[]) || []}
        landingPages={landingPages}
      />
    </>
  )
}
