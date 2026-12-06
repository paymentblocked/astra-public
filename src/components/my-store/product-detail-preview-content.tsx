import { getTemplateById, getDefaultTemplate, getFontCssVar, DEFAULT_STORE_FONT } from '@/lib/store-templates'
import { getContrastText } from '@/lib/utils'

type ProductDetailPreviewContentProps = {
  product: {
    title: string
    description?: string
    coverImageUrl: string
    productPageImageUrl?: string
    descriptionBody?: string
    bottomTitle?: string
    priceCents?: number
    discountPriceCents?: number
    callToAction?: string
    type: string
  }
  templateId?: string
  accentColor?: string
  cardBgColor?: string
  fontFamily?: string
}

/**
 * Product page preview for the phone frame.
 * Shows what a buyer sees after opening a product card.
 * Used by the download editor while its Page tab is active.
 */
export function ProductDetailPreviewContent({
  product,
  templateId = 'horizon',
  accentColor,
  fontFamily = DEFAULT_STORE_FONT,
}: ProductDetailPreviewContentProps) {
  const template = getTemplateById(templateId) || getDefaultTemplate()
  const { styles } = template

  const resolvedAccent = accentColor || styles.defaultAccent
  const fontCssVar = getFontCssVar(fontFamily)

  const priceCents = product.priceCents ?? 0
  const hasDiscount = product.discountPriceCents && product.discountPriceCents > 0
  const displayPrice = hasDiscount
    ? `$${(product.discountPriceCents! / 100).toFixed(2)}`
    : priceCents > 0
      ? `$${(priceCents / 100).toFixed(2)}`
      : 'Free'
  const originalPrice = hasDiscount && priceCents > 0
    ? `$${(priceCents / 100).toFixed(2)}`
    : null

  const imageUrl = product.productPageImageUrl || product.coverImageUrl
  const ctaLabel = product.callToAction || (priceCents > 0 ? 'Purchase' : 'Get it Free')

  return (
    <div
      className="w-[375px] h-[812px] overflow-y-auto"
      style={{
        fontFamily: fontCssVar,
        backgroundColor: styles.defaultBackground,
        color: styles.defaultTextColor,
        '--store-accent': resolvedAccent,
      } as React.CSSProperties}
      data-template={templateId}
    >
      {/* Product image */}
      <div className="px-4 pt-4">
        <div className="relative w-full aspect-square overflow-hidden rounded-lg bg-gray-100">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={product.title || 'Product preview'}
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <span className="text-sm text-gray-400">No image</span>
            </div>
          )}
        </div>
      </div>

      {/* Product info */}
      <div className="p-4 space-y-3">
        {/* Title */}
        <h1 className="text-lg font-bold leading-tight">
          {product.title || 'Untitled'}
        </h1>

        {/* Price */}
        <div className="flex items-center gap-2">
          <span
            className="text-xl font-bold"
            style={{ color: resolvedAccent }}
          >
            {displayPrice}
          </span>
          {originalPrice && (
            <span className="text-sm text-gray-400 line-through">
              {originalPrice}
            </span>
          )}
        </div>

        {/* Details (rich text) */}
        {product.descriptionBody && (
          <div
            className={[
              'text-sm leading-relaxed prose prose-sm max-w-none',
              '[&_h2]:text-base [&_h2]:font-bold [&_h2]:mb-1 [&_h2]:mt-2',
              '[&_h3]:text-sm [&_h3]:font-bold [&_h3]:mb-1 [&_h3]:mt-2',
              '[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-1',
              '[&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-1',
              '[&_li]:my-0.5',
              '[&_a]:text-indigo-600 [&_a]:underline',
              '[&_img]:max-w-full [&_img]:rounded [&_img]:my-2',
            ].join(' ')}
            style={{ color: styles.defaultTextColor, opacity: 0.7 }}
            dangerouslySetInnerHTML={{ __html: product.descriptionBody }}
          />
        )}

        {/* Closing heading (centered) */}
        {product.bottomTitle && (
          <h2 className="text-base font-semibold text-center pt-2">
            {product.bottomTitle}
          </h2>
        )}

        {/* Placeholder form fields */}
        <div className="space-y-3 pt-3 border-t border-gray-100">
          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-500">Name</label>
            <div className="h-9 rounded-md border border-gray-200 bg-gray-50" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-500">Email</label>
            <div className="h-9 rounded-md border border-gray-200 bg-gray-50" />
          </div>
        </div>

        {/* Button */}
        <button
          className="w-full py-3 px-4 rounded-lg font-semibold text-sm mt-2"
          style={{
            backgroundColor: resolvedAccent,
            color: getContrastText(resolvedAccent),
          }}
        >
          {ctaLabel}
        </button>
      </div>
    </div>
  )
}
