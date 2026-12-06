import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import {
  getUserByUsername,
  getProductBySlug,
} from '@/lib/queries/storefront'
import { trackPageView } from '@/lib/actions/page-views'
import { ProductDetail } from '@/components/storefront/product-detail'
import { ProfileHeader } from '@/components/storefront/profile-header'
import { getTemplateById, getDefaultTemplate } from '@/lib/store-templates'
import { getContrastText } from '@/lib/utils'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string; slug: string }>
}): Promise<Metadata> {
  const { username, slug } = await params
  const user = await getUserByUsername(username)

  if (!user) {
    return { title: 'Not Found' }
  }

  const product = await getProductBySlug(user.id, slug)

  if (!product) {
    return { title: 'Not Found' }
  }

  const displayName = user.display_name || username
  return {
    title: `${displayName} (@${username})`,
    description:
      product.description ||
      `${product.title} by ${displayName}`,
    openGraph: {
      title: product.title,
      description: product.description || undefined,
      images: product.cover_image_url ? [product.cover_image_url] : undefined,
    },
  }
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ username: string; slug: string }>
}) {
  const { username, slug } = await params
  const user = await getUserByUsername(username)

  if (!user) notFound()

  const product = await getProductBySlug(user.id, slug)

  if (!product) notFound()

  // Track page view
  await trackPageView(product.id)

  // Get template configuration
  const template = user.template_id
    ? getTemplateById(user.template_id) || getDefaultTemplate()
    : getDefaultTemplate()

  const { styles } = template
  const accentColor = user.accent_color || styles.defaultAccent

  return (
    <main className="min-h-screen">
      {/* === MOBILE LAYOUT (below xl) === */}
      <div className="xl:hidden">
        <div className="max-w-lg mx-auto px-4 py-6 md:py-8 space-y-6 md:space-y-8">
          <section>
            <ProductDetail
              product={product}
              username={username}
              accentColor={accentColor}
              accentTextColor={getContrastText(accentColor)}
            />
          </section>
        </div>
      </div>

      {/* === DESKTOP LAYOUT (xl and above) === */}
      <div className="hidden xl:flex xl:h-screen">
        {/* Left 1/3 — profile info centered on page background */}
        <aside className="w-1/3 flex-shrink-0 flex items-center justify-center px-8">
          <ProfileHeader
            user={user}
            socialLinks={[]}
            headerStyle={styles.headerStyle}
            accentColor={accentColor}
            compact
          />
        </aside>

        {/* Right 2/3 — scrollable single-column product detail */}
        <section className="w-2/3 overflow-y-auto scrollbar-hidden p-8">
          <ProductDetail
            product={product}
            username={username}
            accentColor={accentColor}
            accentTextColor={getContrastText(accentColor)}
          />
        </section>
      </div>
    </main>
  )
}
