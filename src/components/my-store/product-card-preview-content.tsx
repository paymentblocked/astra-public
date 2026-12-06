import { StorefrontProductCard } from '@/components/storefront/product-card'
import { getTemplateById, getDefaultTemplate, getFontCssVar, DEFAULT_STORE_FONT } from '@/lib/store-templates'
import { getContrastText } from '@/lib/utils'

type ProductCardPreviewContentProps = {
  product: {
    title: string
    thumbnailTitle?: string
    description?: string
    coverImageUrl: string
    priceCents?: number
    type: string
    callToAction?: string
  }
  templateId?: string
  accentColor?: string
  cardBgColor?: string
  fontFamily?: string
}

/**
 * Product card preview for the phone frame.
 * Shows one StorefrontProductCard centered on the template background.
 * Used by the product editors for live preview.
 */
export function ProductCardPreviewContent({
  product,
  templateId = 'blush',
  accentColor,
  cardBgColor,
  fontFamily = DEFAULT_STORE_FONT,
}: ProductCardPreviewContentProps) {
  const template = getTemplateById(templateId) || getDefaultTemplate()
  const { styles } = template

  const resolvedAccent = accentColor || styles.defaultAccent
  const resolvedCardBg = cardBgColor || styles.defaultCardBg
  const fontCssVar = getFontCssVar(fontFamily)

  return (
    <div
      className="w-[375px] h-[812px] flex flex-col items-center justify-center px-4"
      style={{
        fontFamily: fontCssVar,
        backgroundColor: styles.defaultBackground,
        color: styles.defaultTextColor,
        '--store-accent': resolvedAccent,
      } as React.CSSProperties}
      data-template={templateId}
    >
      <div className="w-full">
        <StorefrontProductCard
          product={{
            id: 'preview',
            title: product.title || 'Untitled',
            description: product.description ?? null,
            slug: 'preview',
            type: product.type,
            price_cents: product.priceCents ?? null,
            cover_image_url: product.coverImageUrl || null,
            metadata: {
              ...(product.thumbnailTitle ? { thumbnail_title: product.thumbnailTitle } : {}),
              ...(product.callToAction ? { call_to_action: product.callToAction } : {}),
            },
          }}
          username="preview"
          cardStyle={styles.cardStyle}
          cardBg={resolvedCardBg}
          cardTextColor={getContrastText(resolvedCardBg)}
          ctaBg={resolvedAccent}
          ctaText={getContrastText(resolvedAccent)}
        />
      </div>
    </div>
  )
}
