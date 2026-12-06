import { StorefrontProductCard } from '@/components/storefront/product-card'
import type { CardStyle } from '@/lib/store-templates'

type StorefrontProduct = {
  id: string
  title: string
  description: string | null
  slug: string
  type: string
  price_cents: number | null
  cover_image_url: string | null
  metadata?: Record<string, unknown>
}

type ProductGridProps = {
  products: StorefrontProduct[]
  username: string
  cardStyle?: CardStyle
  cardBg?: string
  cardTextColor?: string
  ctaBg?: string
  ctaText?: string
  singleColumn?: boolean
}

/**
 * Product list for the public storefront.
 * All 5 templates use vertically stacked full-width cards (single column).
 */
export function ProductGrid({
  products,
  username,
  cardStyle = 'horizon-floating',
  cardBg,
  cardTextColor,
  ctaBg,
  ctaText,
  singleColumn = false,
}: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="opacity-50">No products yet</p>
      </div>
    )
  }

  const cardElements = products.map((product, index) => (
    <StorefrontProductCard
      key={product.id}
      product={product}
      username={username}
      cardStyle={cardStyle}
      cardBg={cardBg}
      cardTextColor={cardTextColor}
      ctaBg={ctaBg}
      ctaText={ctaText}
      cardVariant={
        cardStyle === 'blush-light'
          ? index % 2 === 0
            ? 'compact'
            : 'vertical'
          : undefined
      }
    />
  ))

  if (singleColumn) {
    return (
      <div className="product-grid flex flex-col gap-4 md:gap-5">
        {cardElements}
      </div>
    )
  }

  // Desktop 2-column: use CSS columns for independent row heights (masonry-like)
  return (
    <div className="product-grid flex flex-col gap-4 md:gap-5 xl:columns-2 xl:block xl:gap-0 xl:[column-gap:1.25rem]">
      {cardElements.map((card, i) => (
        <div key={products[i].id} className="xl:mb-5 xl:break-inside-avoid">
          {card}
        </div>
      ))}
    </div>
  )
}
