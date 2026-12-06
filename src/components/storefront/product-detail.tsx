import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, Calendar, Clock, Video } from 'lucide-react'
import { CheckoutWrapper } from '@/components/checkout/checkout-wrapper'
import { Button } from '@/components/ui/button'

type DetailProduct = {
  id: string
  title: string
  description: string | null
  slug: string
  type: string
  price_cents: number | null
  cover_image_url: string | null
  metadata?: Record<string, unknown>
}

/**
 * Full product detail view for the /{username}/{slug} page.
 * Single-column layout: cover image, title, description, price, and checkout form.
 * Designed to sit inside the right 2/3 panel on desktop or full-width on mobile.
 */
export function ProductDetail({
  product,
  username,
  accentColor,
  accentTextColor,
}: {
  product: DetailProduct
  username: string
  /** Resolved hex accent color (e.g. '#ffffff') for contrast calculations */
  accentColor?: string
  /** Pre-computed contrast text color for buttons with accent background */
  accentTextColor?: string
}) {
  const priceCents = product.price_cents ?? 0
  const isPaid =
    (product.type === 'digital_product' || product.type === 'webinar') &&
    priceCents >= 50
  const priceDisplay = isPaid
    ? `$${(priceCents / 100).toFixed(2)}`
    : 'Free'

  // Extract metadata for custom field (if collect_emails type)
  const customFieldLabel = product.metadata?.custom_field_label as string | undefined
  const customFieldRequired = product.metadata?.custom_field_required as boolean | undefined
  const ctaText = product.metadata?.cta_text as string | undefined

  // Extract digital product metadata
  const isDigitalProduct = product.type === 'digital_product'
  const productPageImageUrl = product.metadata?.product_page_image_url as string | undefined
  const descriptionBody = product.metadata?.description_body as string | undefined
  const bottomTitle = product.metadata?.bottom_title as string | undefined
  const digitalCtaLabel = product.metadata?.call_to_action as string | undefined

  // Extract webinar metadata
  const isWebinar = product.type === 'webinar'
  const scheduledAt = product.metadata?.scheduled_at as string | undefined
  const durationMinutes = product.metadata?.duration_minutes as number | undefined
  const meetingProvider = product.metadata?.meeting_provider as
    | 'zoom'
    | 'google_meet'
    | null
    | undefined
  const meetingUrl = product.metadata?.meeting_url as string | null | undefined

  // Format duration for display
  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes} minutes`
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60
    if (remainingMinutes === 0) return hours === 1 ? '1 hour' : `${hours} hours`
    return `${hours}h ${remainingMinutes}m`
  }

  // Format provider name for display
  const formatProvider = (provider: 'zoom' | 'google_meet') => {
    return provider === 'zoom' ? 'Zoom' : 'Google Meet'
  }

  return (
    <div className="max-w-lg">
      {/* Back link */}
      <Link
        href={`/${username}`}
        className="inline-flex items-center gap-1.5 text-sm opacity-60 hover:text-[var(--store-accent)] hover:opacity-100 transition-colors mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to {username}&apos;s store
      </Link>

      {/* Cover image (digital products may use a dedicated product page image) */}
      <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-current/10 mb-6">
        {(isDigitalProduct && productPageImageUrl) || product.cover_image_url ? (
          <Image
            src={(isDigitalProduct && productPageImageUrl) ? productPageImageUrl : product.cover_image_url!}
            alt={product.title}
            fill
            sizes="(max-width: 768px) 100vw, 512px"
            className="object-cover"
            priority
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-current/5">
            <span className="opacity-50">No image</span>
          </div>
        )}
      </div>

      {/* Title */}
      <h1 className="text-xl md:text-2xl font-bold">{product.title}</h1>

      {/* Price */}
      <p className="mt-2 text-2xl font-bold text-[var(--store-accent)]">
        {priceDisplay}
      </p>

      {/* Description */}
      {product.description && (
        <p className="mt-4 text-sm md:text-base opacity-60 whitespace-pre-wrap">
          {product.description}
        </p>
      )}

      {/* Digital product: rich text description body */}
      {isDigitalProduct && descriptionBody && (
        <div
          className={[
            'mt-4 text-sm md:text-base opacity-70 leading-relaxed prose prose-sm md:prose-base max-w-none',
            '[&_h2]:text-lg [&_h2]:font-bold [&_h2]:mb-1 [&_h2]:mt-3',
            '[&_h3]:text-base [&_h3]:font-bold [&_h3]:mb-1 [&_h3]:mt-2',
            '[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-1',
            '[&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-1',
            '[&_li]:my-0.5',
            '[&_a]:text-[var(--store-accent)] [&_a]:underline',
            '[&_img]:max-w-full [&_img]:rounded [&_img]:my-2',
          ].join(' ')}
          dangerouslySetInnerHTML={{ __html: descriptionBody }}
        />
      )}

      {/* Digital product: bottom title (centered) */}
      {isDigitalProduct && bottomTitle && (
        <h2 className="mt-4 text-lg md:text-xl font-semibold text-center">
          {bottomTitle}
        </h2>
      )}

      {/* Webinar Details Section */}
      {isWebinar && (
        <div className="mt-6 space-y-3 p-4 rounded-lg bg-current/5 border border-current/10">
          <h3 className="font-semibold text-sm uppercase tracking-wide opacity-60">
            Webinar Details
          </h3>

          {/* Date/Time */}
          {scheduledAt && (
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="size-4 opacity-50" />
              <span>
                {new Intl.DateTimeFormat('en-US', {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                  timeZoneName: 'short',
                }).format(new Date(scheduledAt))}
              </span>
            </div>
          )}

          {/* Duration */}
          {durationMinutes && (
            <div className="flex items-center gap-2 text-sm">
              <Clock className="size-4 opacity-50" />
              <span>{formatDuration(durationMinutes)}</span>
            </div>
          )}

          {/* Provider */}
          {meetingProvider && (
            <div className="flex items-center gap-2 text-sm">
              <Video className="size-4 opacity-50" />
              <span>Via {formatProvider(meetingProvider)}</span>
            </div>
          )}

          {/* Join button */}
          <div className="pt-2">
            {meetingUrl ? (
              <Button
                asChild
                className="w-full bg-[var(--store-accent)] hover:bg-[var(--store-accent-hover)]"
                style={accentTextColor ? { color: accentTextColor } : undefined}
              >
                <a href={meetingUrl} target="_blank" rel="noopener noreferrer">
                  Join Webinar
                </a>
              </Button>
            ) : (
              <Button disabled className="w-full">
                Join link not available yet
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Checkout form */}
      <div className="mt-6 pt-6 border-t border-current/10">
        <CheckoutWrapper
          productId={product.id}
          productTitle={product.title}
          productType={product.type}
          priceCents={priceCents}
          ctaText={digitalCtaLabel || ctaText}
          customFieldLabel={customFieldLabel}
          customFieldRequired={customFieldRequired}
          accentColor={accentColor}
          accentTextColor={accentTextColor}
        />
      </div>
    </div>
  )
}
