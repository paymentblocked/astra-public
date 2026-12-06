import Image from 'next/image'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'

type Product = {
  id: string
  title: string
  description: string | null
  slug: string
  type: string
  price_cents: number | null
  cover_image_url: string | null
}

type ProductPreviewContentProps = {
  product: Product
  username: string
  displayName: string | null
  avatarUrl: string | null
  accentColor: string
}

/**
 * Scaled-down product page preview for the iPhone preview.
 * Shows what a landing page URL would look like when visited.
 */
export function ProductPreviewContent({
  product,
  username,
  displayName,
  avatarUrl,
  accentColor,
}: ProductPreviewContentProps) {
  const creatorName = displayName || username
  const initials = creatorName.charAt(0).toUpperCase()

  // CSS theming variables
  const themeVars = {
    '--store-accent': accentColor,
  } as React.CSSProperties

  return (
    <div
      className="w-[375px] h-[812px] bg-background overflow-y-auto"
      style={themeVars}
    >
      {/* Product image */}
      <div className="relative aspect-square w-full overflow-hidden">
        {product.cover_image_url ? (
          <Image
            src={product.cover_image_url}
            alt={product.title}
            fill
            sizes="375px"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-muted">
            <span className="text-sm text-muted-foreground">No image</span>
          </div>
        )}
      </div>

      {/* Product info */}
      <div className="p-4 space-y-4">
        {/* Title and price */}
        <div>
          <h1 className="text-xl font-bold">{product.title}</h1>
          {product.type === 'digital_product' && product.price_cents != null ? (
            <p className="mt-1 text-lg font-semibold text-[var(--store-accent)]">
              ${(product.price_cents / 100).toFixed(2)}
            </p>
          ) : (
            <p className="mt-1 text-lg font-semibold text-[var(--store-accent)]">Free</p>
          )}
        </div>

        {/* Description */}
        {product.description && (
          <p className="text-sm text-muted-foreground">{product.description}</p>
        )}

        {/* CTA Button */}
        <button
          className="w-full py-3 px-4 rounded-lg font-semibold text-white"
          style={{ backgroundColor: accentColor }}
        >
          {product.type === 'digital_product' && product.price_cents
            ? 'Buy Now'
            : 'Get it Free'}
        </button>

        {/* Creator info */}
        <div className="flex items-center gap-3 pt-4 border-t">
          <Avatar className="w-10 h-10">
            {avatarUrl && <AvatarImage src={avatarUrl} alt={creatorName} />}
            <AvatarFallback className="text-sm">{initials}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-medium">{creatorName}</p>
            <p className="text-xs text-muted-foreground">@{username}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
