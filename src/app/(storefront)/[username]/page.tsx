import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import {
  getUserByUsername,
  getPublishedProducts,
  getSocialLinks,
} from '@/lib/queries/storefront'
import { trackStoreVisit } from '@/lib/actions/store-visits'
import { ProfileHeader } from '@/components/storefront/profile-header'
import { ProductGrid } from '@/components/storefront/product-grid'
import { getTemplateById, getDefaultTemplate, getFontCssVar } from '@/lib/store-templates'
import { getContrastText } from '@/lib/utils'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>
}): Promise<Metadata> {
  const { username } = await params
  const user = await getUserByUsername(username)

  if (!user) {
    return { title: 'Not Found' }
  }

  const displayName = user.display_name || username
  return {
    title: `${displayName} (@${username})`,
    description:
      user.bio || `Check out ${displayName}'s store on Astra`,
    openGraph: {
      title: `${displayName} (@${username})`,
      description: user.bio || undefined,
      images: user.avatar_url ? [user.avatar_url] : undefined,
    },
  }
}

export default async function StorefrontPage({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  const { username } = await params
  const user = await getUserByUsername(username)

  if (!user) notFound()

  // Track store visit and fetch data in parallel
  const [, products, socialLinks] = await Promise.all([
    trackStoreVisit(user.id),
    getPublishedProducts(user.id),
    getSocialLinks(user.id),
  ])

  // Get template configuration
  const template = user.template_id
    ? getTemplateById(user.template_id) || getDefaultTemplate()
    : getDefaultTemplate()

  const { styles } = template
  const accentColor = user.accent_color || styles.defaultAccent

  // Horizon and Midnight templates need full-bleed headers with overlapping product grid
  if (styles.layout === 'horizon' || styles.layout === 'midnight') {
    return (
      <main
        className="min-h-screen relative"
        style={{
          '--store-accent': accentColor,
          backgroundColor: styles.defaultBackground,
          color: styles.defaultTextColor,
          fontFamily: getFontCssVar(user.font_family),
        } as React.CSSProperties}
      >
        {/* === MOBILE LAYOUT (below xl) === */}
        <div className="xl:hidden">
          <ProfileHeader
            user={user}
            socialLinks={socialLinks}
            headerStyle={styles.headerStyle}
            accentColor={accentColor}
          />
          <section className={`max-w-lg mx-auto px-4 pb-6 md:pb-8 relative z-10 ${styles.layout === 'horizon' ? '-mt-32' : styles.layout === 'midnight' ? '-mt-24' : ''}`}>
            <ProductGrid
              products={products}
              username={username}
              cardStyle={styles.cardStyle}
              cardBg={user.card_bg_color || styles.defaultCardBg}
              cardTextColor={getContrastText(user.card_bg_color || styles.defaultCardBg)}
              ctaBg={accentColor}
              ctaText={getContrastText(accentColor)}
            />
          </section>
        </div>

        {/* === DESKTOP LAYOUT (xl and above) === */}
        <div className="hidden xl:flex xl:h-screen">
          {/* Left 1/3 — profile info centered on page background */}
          <aside className="w-1/3 flex-shrink-0 flex items-center justify-center px-8">
            <ProfileHeader
              user={user}
              socialLinks={socialLinks}
              headerStyle={styles.headerStyle}
              accentColor={accentColor}
              compact
            />
          </aside>

          {/* Right 2/3 — scrollable 2-column product grid */}
          <section className="w-2/3 overflow-y-auto scrollbar-hidden p-8">
            <ProductGrid
              products={products}
              username={username}
              cardStyle={styles.cardStyle}
              cardBg={user.card_bg_color || styles.defaultCardBg}
              cardTextColor={getContrastText(user.card_bg_color || styles.defaultCardBg)}
              ctaBg={accentColor}
              ctaText={getContrastText(accentColor)}
            />
          </section>
        </div>
      </main>
    )
  }

  // All other templates (linen, blush, vivid) use contained layout
  return (
    <main
      className="min-h-screen"
      style={{
        '--store-accent': accentColor,
        backgroundColor: styles.defaultBackground,
        color: styles.defaultTextColor,
        fontFamily: getFontCssVar(user.font_family),
      } as React.CSSProperties}
    >
      {/* === MOBILE LAYOUT (below xl) === */}
      <div className="xl:hidden">
        <div className="max-w-lg mx-auto px-4 py-6 md:py-8 space-y-6 md:space-y-8">
          <ProfileHeader
            user={user}
            socialLinks={socialLinks}
            headerStyle={styles.headerStyle}
            accentColor={accentColor}
          />
          <section>
            <ProductGrid
              products={products}
              username={username}
              cardStyle={styles.cardStyle}
              cardBg={user.card_bg_color || styles.defaultCardBg}
              cardTextColor={getContrastText(user.card_bg_color || styles.defaultCardBg)}
              ctaBg={accentColor}
              ctaText={getContrastText(accentColor)}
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
            socialLinks={socialLinks}
            headerStyle={styles.headerStyle}
            accentColor={accentColor}
            compact
          />
        </aside>

        {/* Right 2/3 — scrollable 2-column product grid */}
        <section className="w-2/3 overflow-y-auto scrollbar-hidden p-8">
          <ProductGrid
            products={products}
            username={username}
            cardStyle={styles.cardStyle}
            cardBg={user.card_bg_color || styles.defaultCardBg}
            cardTextColor={getContrastText(user.card_bg_color || styles.defaultCardBg)}
            ctaBg={accentColor}
            ctaText={getContrastText(accentColor)}
          />
        </section>
      </div>
    </main>
  )
}
