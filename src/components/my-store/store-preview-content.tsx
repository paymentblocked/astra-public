import { ProfileHeader } from '@/components/storefront/profile-header'
import { ProductGrid } from '@/components/storefront/product-grid'
import { getTemplateById, getDefaultTemplate, getFontCssVar, DEFAULT_STORE_FONT } from '@/lib/store-templates'
import { getContrastText } from '@/lib/utils'

type SocialLink = {
  id: string
  platform: string
  url: string
}

type Product = {
  id: string
  title: string
  description: string | null
  slug: string
  type: string
  price_cents: number | null
  cover_image_url: string | null
}

type StorePreviewContentProps = {
  displayName: string | null
  avatarUrl: string | null
  bio: string | null
  username: string
  accentColor: string
  cardBgColor?: string
  fontFamily?: string
  templateId?: string
  socialLinks: SocialLink[]
  products: Product[]
}

/**
 * Storefront content sized for the phone-frame preview.
 * Renders the real storefront components with the selected theme.
 */
export function StorePreviewContent({
  displayName,
  avatarUrl,
  bio,
  username,
  accentColor,
  cardBgColor,
  fontFamily = DEFAULT_STORE_FONT,
  templateId = 'blush',
  socialLinks,
  products,
}: StorePreviewContentProps) {
  const fontCssVar = getFontCssVar(fontFamily)

  const template = templateId
    ? getTemplateById(templateId) || getDefaultTemplate()
    : getDefaultTemplate()

  const { styles } = template

  // Horizon and Midnight templates need full-bleed headers
  if (styles.layout === 'horizon' || styles.layout === 'midnight') {
    return (
      <div
        className="w-[375px] h-[812px] overflow-y-auto overflow-x-hidden relative scrollbar-hidden"
        style={{
          fontFamily: fontCssVar,
          backgroundColor: styles.defaultBackground,
          color: styles.defaultTextColor,
          '--store-accent': accentColor,
        } as React.CSSProperties}
        data-template={templateId}
      >
        {/* Full-bleed header */}
        <ProfileHeader
          user={{
            display_name: displayName,
            avatar_url: avatarUrl,
            bio: bio,
          }}
          socialLinks={socialLinks}
          headerStyle={styles.headerStyle}
          accentColor={accentColor}
        />

        {/* Product grid with optional overlap */}
        <div className={`px-4 pb-4 relative z-10 ${styles.layout === 'horizon' ? '-mt-32' : styles.layout === 'midnight' ? '-mt-24' : ''}`}>
          <ProductGrid
            products={products}
            username={username}
            cardStyle={styles.cardStyle}
            cardBg={cardBgColor || styles.defaultCardBg}
            cardTextColor={getContrastText(cardBgColor || styles.defaultCardBg)}
            ctaBg={accentColor}
            ctaText={getContrastText(accentColor)}
            singleColumn
          />
        </div>
      </div>
    )
  }

  // All other templates use contained layout
  return (
    <div
      className="w-[375px] h-[812px] overflow-y-auto overflow-x-hidden scrollbar-hidden"
      style={{
        fontFamily: fontCssVar,
        backgroundColor: styles.defaultBackground,
        color: styles.defaultTextColor,
        '--store-accent': accentColor,
      } as React.CSSProperties}
      data-template={templateId}
    >
      <div className="px-4 py-4 space-y-5">
        <ProfileHeader
          user={{
            display_name: displayName,
            avatar_url: avatarUrl,
            bio: bio,
          }}
          socialLinks={socialLinks}
          headerStyle={styles.headerStyle}
          accentColor={accentColor}
        />

        <ProductGrid
          products={products}
          username={username}
          cardStyle={styles.cardStyle}
          cardBg={cardBgColor || styles.defaultCardBg}
          cardTextColor={getContrastText(cardBgColor || styles.defaultCardBg)}
          ctaBg={accentColor}
          ctaText={getContrastText(accentColor)}
          singleColumn
        />
      </div>
    </div>
  )
}
