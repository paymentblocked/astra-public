import type { MetadataRoute } from 'next'
import { createClient } from '@/lib/supabase/server'
import { SITE_URL } from '@/lib/site-url'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await createClient()

  // Fetch all active users with completed onboarding
  const { data: users } = await supabase
    .from('users')
    .select('username, updated_at')
    .is('deleted_at', null)
    .not('onboarding_completed_at', 'is', null)

  // Fetch all published products with their owner's username
  const { data: products } = await supabase
    .from('products')
    .select('slug, updated_at, users!inner(username)')
    .eq('status', 'PUBLISHED')
    .is('deleted_at', null)

  const baseUrl = SITE_URL

  // Static marketing pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${baseUrl}/pricing`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ]

  // Storefront pages
  const storefrontPages: MetadataRoute.Sitemap = (users ?? []).map((user) => ({
    url: `${baseUrl}/${user.username}`,
    lastModified: new Date(user.updated_at),
    changeFrequency: 'daily' as const,
    priority: 0.9,
  }))

  // Product pages
  const productPages: MetadataRoute.Sitemap = (products ?? []).map(
    (product) => {
      const users = product.users as unknown as { username: string }
      return {
        url: `${baseUrl}/${users.username}/${product.slug}`,
        lastModified: new Date(product.updated_at),
        changeFrequency: 'daily' as const,
        priority: 0.7,
      }
    }
  )

  return [...staticPages, ...storefrontPages, ...productPages]
}
