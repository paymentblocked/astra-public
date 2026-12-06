'use client'

import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, Calendar, ExternalLink, Star } from 'lucide-react'
import { trackLinkClick } from '@/lib/actions/analytics'
import { cn } from '@/lib/utils'
import type { CardStyle } from '@/lib/store-templates'
import { CollectEmailsCard } from './collect-emails-card'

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

type StorefrontProductCardProps = {
  product: StorefrontProduct
  username: string
  cardStyle?: CardStyle
  cardBg?: string
  cardTextColor?: string
  ctaBg?: string
  ctaText?: string
  cardVariant?: 'compact' | 'vertical'
}

/**
 * Template-aware product card.
 * All 5 designs share a common structure:
 *   - Horizontal layout: square thumbnail left, text content right
 *   - Title (bold), description (muted), price
 *   - Full-width CTA button at card bottom
 * Visual differences: colors, border radius, shadows, CTA style.
 */
export function StorefrontProductCard({
  product,
  username,
  cardStyle = 'horizon-floating',
  cardBg,
  cardTextColor,
  ctaBg,
  ctaText,
  cardVariant,
}: StorefrontProductCardProps) {
  // collect_emails products render as inline form cards — no link
  if (product.type === 'collect_emails') {
    return (
      <CollectEmailsCard
        product={product}
        cardStyle={cardStyle}
        cardBg={cardBg}
        cardTextColor={cardTextColor}
        ctaBg={ctaBg}
        ctaText={ctaText}
        cardVariant={cardVariant}
      />
    )
  }

  const price = formatPrice(product)
  const ctaLabel = getCtaLabel(product)
  // Use thumbnail_title from metadata if available, otherwise fall back to product.title
  const displayTitle = (typeof product.metadata?.thumbnail_title === 'string' && product.metadata.thumbnail_title)
    ? product.metadata.thumbnail_title
    : product.title

  // Shared card container classes per template
  const containerClasses = cn(
    'product-card block rounded-md overflow-hidden transition-all duration-200',
    cardStyle === 'horizon-floating' && 'shadow-md hover:shadow-lg',
    cardStyle === 'linen-warm' && 'shadow-md hover:shadow-lg',
    cardStyle === 'blush-light' && 'shadow-md hover:shadow-lg',
    cardStyle === 'midnight-dark' && 'shadow-lg hover:shadow-xl',
    cardStyle === 'vivid-pink' && 'shadow-md hover:shadow-lg',
  )

  const containerStyle: React.CSSProperties = {
    backgroundColor: cardBg || undefined,
    color: cardTextColor || undefined,
  }

  // CTA button classes per template
  const ctaClasses = cn(
    'w-full flex items-center justify-center gap-2 font-semibold text-sm rounded py-3.5 transition-all duration-200 hover:opacity-90 hover:scale-[1.02] cursor-pointer',
  )

  const ctaStyle: React.CSSProperties = {
    backgroundColor: ctaBg || undefined,
    color: ctaText || undefined,
  }

  // Muted text color per template
  const mutedClass = cn(
    cardStyle === 'midnight-dark' ? 'text-white/50' : 'opacity-60',
  )

  // Blush compact variant - horizontal layout with arrow circle button
  if (cardStyle === 'blush-light' && cardVariant === 'compact') {
    const cardContent = (
      <div className="p-6 flex items-center gap-4">
        {/* Smaller thumbnail for compact */}
        <div className="relative w-16 h-16 rounded overflow-hidden flex-shrink-0">
          {product.cover_image_url ? (
            <Image
              src={product.cover_image_url}
              alt={product.title}
              fill
              sizes="64px"
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gray-200 flex items-center justify-center">
              <span className="text-xs text-gray-400">No img</span>
            </div>
          )}
          {product.type === 'url_media' && (
            <div className="absolute top-1 right-1 bg-black/50 rounded-full p-0.5">
              <ExternalLink className="size-2.5 text-white" />
            </div>
          )}
        </div>

        {/* Text content */}
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-lg leading-tight">{displayTitle}</h3>

          {/* Description */}
          {product.description && (
            <p className={cn('mt-1 text-sm leading-snug line-clamp-2', mutedClass)}>
              {product.description}
            </p>
          )}

          {/* Price + rating + old price inline */}
          <div className="mt-1 flex items-center gap-2 flex-wrap">
            {price && (
              <span className="font-bold text-xl">{price}</span>
            )}

            {/* Old price (strikethrough) if available */}
            {typeof product.metadata?.old_price_cents === 'number' && product.metadata.old_price_cents > 0 && (
              <span className="text-gray-500 line-through text-sm">
                ${(product.metadata.old_price_cents / 100).toFixed(0)}
              </span>
            )}

            {typeof product.metadata?.rating === 'number' && (
              <span className="inline-flex items-center gap-1 text-xs font-medium bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                <Star className="size-3 fill-amber-500 text-amber-500" />
                {(product.metadata.rating as number).toFixed(1)}
              </span>
            )}
          </div>
        </div>

        {/* Arrow circle button instead of full CTA */}
        <button
          className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-200 hover:scale-110 hover:opacity-90 cursor-pointer"
          style={ctaStyle}
        >
          <ArrowRight className="size-4" />
        </button>
      </div>
    )

    if (product.type === 'url_media') {
      const redirectUrl =
        typeof product.metadata?.redirect_url === 'string'
          ? product.metadata.redirect_url
          : '#'
      return (
        <a
          href={redirectUrl}
          target="_blank"
          rel="noopener noreferrer"
          onMouseDown={() => trackLinkClick(product.id)}
          className={containerClasses}
          style={containerStyle}
        >
          {cardContent}
        </a>
      )
    }

    return (
      <Link
        href={`/${username}/${product.slug}`}
        className={containerClasses}
        style={containerStyle}
      >
        {cardContent}
      </Link>
    )
  }

  // Blush vertical variant - full-width image on top
  if (cardStyle === 'blush-light' && cardVariant === 'vertical') {
    const cardContent = (
      <>
        {/* Full-width cover image */}
        <div className="relative w-full h-48">
          {product.cover_image_url ? (
            <Image
              src={product.cover_image_url}
              alt={product.title}
              fill
              sizes="(max-width: 768px) 100vw, 896px"
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gray-200 flex items-center justify-center">
              <span className="text-sm text-gray-400">No image</span>
            </div>
          )}
          {product.type === 'url_media' && (
            <div className="absolute top-2 right-2 bg-black/50 rounded-full p-1">
              <ExternalLink className="size-3 text-white" />
            </div>
          )}
        </div>

        {/* Content below image */}
        <div className="p-6">
          <h3 className="font-bold text-xl leading-tight">{displayTitle}</h3>

          {product.description && (
            <p className={cn('mt-2 text-sm leading-snug', mutedClass)}>
              {product.description}
            </p>
          )}

          {/* Price row */}
          <div className="mt-4 mb-4">
            {price && (
              <span className="font-bold text-2xl">{price}</span>
            )}
          </div>

          {/* Full-width CTA */}
          <span className={ctaClasses} style={ctaStyle}>
            {ctaLabel}
            <ArrowRight className="size-4" />
          </span>
        </div>
      </>
    )

    if (product.type === 'url_media') {
      const redirectUrl =
        typeof product.metadata?.redirect_url === 'string'
          ? product.metadata.redirect_url
          : '#'
      return (
        <a
          href={redirectUrl}
          target="_blank"
          rel="noopener noreferrer"
          onMouseDown={() => trackLinkClick(product.id)}
          className={containerClasses}
          style={containerStyle}
        >
          {cardContent}
        </a>
      )
    }

    return (
      <Link
        href={`/${username}/${product.slug}`}
        className={containerClasses}
        style={containerStyle}
      >
        {cardContent}
      </Link>
    )
  }

  // Default horizontal card layout (all other templates and Blush default)
  const cardContent = (
    <div className="p-6">
      {/* Horizontal: thumbnail + text */}
      <div className="flex gap-4">
        {/* Square thumbnail */}
        <div className="relative w-20 h-20 rounded overflow-hidden flex-shrink-0">
          {product.cover_image_url ? (
            <Image
              src={product.cover_image_url}
              alt={product.title}
              fill
              sizes="80px"
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gray-200 flex items-center justify-center">
              <span className="text-xs text-gray-400">No img</span>
            </div>
          )}
          {/* External link badge for url_media */}
          {product.type === 'url_media' && (
            <div className="absolute top-1 right-1 bg-black/50 rounded-full p-0.5">
              <ExternalLink className="size-2.5 text-white" />
            </div>
          )}
        </div>

        {/* Text content */}
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-base md:text-lg leading-tight">{displayTitle}</h3>

          {/* Description */}
          {product.description && (
            <p className={cn('mt-1 text-sm leading-snug line-clamp-2', mutedClass)}>
              {product.description}
            </p>
          )}

          {/* Price + rating row */}
          <div className="mt-2 flex items-center gap-2 flex-wrap">
            {price && (
              <span className="font-bold text-2xl">{price}</span>
            )}

            {/* Webinar date */}
            {product.type === 'webinar' && typeof product.metadata?.scheduled_at === 'string' && (
              <span className={cn('flex items-center gap-1 text-xs', mutedClass)}>
                <Calendar className="size-3" />
                {new Intl.DateTimeFormat('en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                }).format(new Date(product.metadata.scheduled_at))}
              </span>
            )}

            {/* Rating badge (if available in metadata) */}
            {typeof product.metadata?.rating === 'number' && (
              <span className="inline-flex items-center gap-1 text-xs font-medium bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                <Star className="size-3 fill-amber-500 text-amber-500" />
                {(product.metadata.rating as number).toFixed(1)}
              </span>
            )}

            {/* Items left (if available) */}
            {typeof product.metadata?.items_left === 'number' && (
              <span className={cn('text-xs', mutedClass)}>
                {product.metadata.items_left} items left
              </span>
            )}
          </div>
        </div>
      </div>

      {/* CTA button */}
      <div className="mt-4">
        <span className={ctaClasses} style={ctaStyle}>
          {ctaLabel}
          <ArrowRight className="size-4" />
        </span>
      </div>
    </div>
  )

  // For url_media, render anchor with external redirect
  if (product.type === 'url_media') {
    const redirectUrl =
      typeof product.metadata?.redirect_url === 'string'
        ? product.metadata.redirect_url
        : '#'

    return (
      <a
        href={redirectUrl}
        target="_blank"
        rel="noopener noreferrer"
        onMouseDown={() => trackLinkClick(product.id)}
        className={containerClasses}
        style={containerStyle}
      >
        {cardContent}
      </a>
    )
  }

  // For all other product types, use Next.js Link
  return (
    <Link
      href={`/${username}/${product.slug}`}
      className={containerClasses}
      style={containerStyle}
    >
      {cardContent}
    </Link>
  )
}

function formatPrice(product: StorefrontProduct): string | null {
  if (product.type === 'url_media' || product.type === 'collect_emails') return null
  if (product.price_cents != null && product.price_cents > 0) {
    const dollars = (product.price_cents / 100).toFixed(product.price_cents % 100 === 0 ? 0 : 2)
    // Check for subscription metadata
    if (typeof product.metadata?.interval === 'string') {
      return `$${dollars} / ${product.metadata.interval}`
    }
    return `$${dollars}`
  }
  return 'Free'
}

function getCtaLabel(product: StorefrontProduct): string {
  // Check both metadata keys: call_to_action (DB canonical) and cta_label (legacy/preview)
  if (typeof product.metadata?.call_to_action === 'string' && product.metadata.call_to_action) {
    return product.metadata.call_to_action
  }
  if (typeof product.metadata?.cta_label === 'string' && product.metadata.cta_label) {
    return product.metadata.cta_label
  }
  switch (product.type) {
    case 'url_media':
      return 'Visit'
    case 'webinar':
      return 'Book now'
    case 'digital_product':
      return product.price_cents && product.price_cents > 0 ? 'Get it now' : 'Get it free'
    default:
      return 'View'
  }
}
