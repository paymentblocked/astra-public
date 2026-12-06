'use client'

import { useState, useRef } from 'react'
import Image from 'next/image'
import { ArrowRight, Check } from 'lucide-react'
import { collectEmail } from '@/lib/actions/checkout'
import { cn } from '@/lib/utils'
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

type CollectEmailsCustomField = {
  type: 'phone' | 'text' | 'multiple_choice' | 'dropdown' | 'checkboxes'
  label: string
  options?: string[]
}

type Props = {
  product: StorefrontProduct
  cardStyle?: CardStyle
  cardBg?: string
  cardTextColor?: string
  ctaBg?: string
  ctaText?: string
  cardVariant?: 'compact' | 'vertical'
}

/**
 * Self-contained collect_emails card with inline form.
 * No link to product page — the card IS the form.
 * On submit: content crossfades to a checkmark, then resets after 5s.
 */
export function CollectEmailsCard({
  product,
  cardStyle = 'horizon-floating',
  cardBg,
  cardTextColor,
  ctaBg,
  ctaText,
  cardVariant,
}: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const customFields = (product.metadata?.custom_fields as CollectEmailsCustomField[]) || []
  const ctaLabel = getCtaLabel(product)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)

    const fd = new FormData(e.currentTarget)
    const name = fd.get('name') as string
    const email = fd.get('email') as string
    const honeypot = fd.get('website') as string

    const result = await collectEmail({
      productId: product.id,
      email,
      name,
      honeypot: honeypot || '',
    })

    setIsSubmitting(false)

    if (!result.success) {
      setError(result.error)
      return
    }

    // Trigger success animation
    setShowSuccess(true)
    setTimeout(() => {
      setShowSuccess(false)
      formRef.current?.reset()
    }, 5000)
  }

  // ── Shared styles ──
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

  const ctaClasses = cn(
    'w-full flex items-center justify-center gap-2 font-semibold text-sm rounded py-3.5 transition-all duration-200 cursor-pointer',
    isSubmitting ? 'opacity-70' : 'hover:opacity-90 hover:scale-[1.02]',
  )

  const ctaStyle: React.CSSProperties = {
    backgroundColor: ctaBg || undefined,
    color: ctaText || undefined,
  }

  const mutedClass = cn(
    cardStyle === 'midnight-dark' ? 'text-white/50' : 'opacity-60',
  )

  const isDark = cardStyle === 'midnight-dark'

  const inputClasses = cn(
    'w-full rounded-md px-3 py-2 text-sm outline-none transition-colors',
    isDark
      ? 'bg-white/10 border border-white/20 text-white placeholder:text-white/40 focus:border-white/40'
      : 'bg-black/[0.04] border border-black/10 text-inherit placeholder:text-black/30 focus:border-black/25',
  )

  const selectClasses = cn(
    'w-full rounded-md px-3 py-2 text-sm outline-none transition-colors appearance-none',
    isDark
      ? 'bg-white/10 border border-white/20 text-white focus:border-white/40'
      : 'bg-black/[0.04] border border-black/10 text-inherit focus:border-black/25',
  )

  // ── Success overlay (shared across variants) ──
  const successOverlay = (
    <div
      className={cn(
        'absolute inset-0 flex flex-col items-center justify-center gap-3 transition-all duration-500 z-10',
        showSuccess
          ? 'opacity-100 scale-100'
          : 'opacity-0 scale-90 pointer-events-none',
      )}
      style={{ backgroundColor: cardBg || undefined }}
    >
      <div
        className={cn(
          'rounded-full p-3 transition-transform duration-700',
          showSuccess ? 'scale-100' : 'scale-0',
        )}
        style={{
          backgroundColor: ctaBg || undefined,
          transitionDelay: showSuccess ? '150ms' : '0ms',
        }}
      >
        <Check className="size-8" style={{ color: ctaText || '#fff' }} />
      </div>
      <p
        className={cn(
          'text-sm font-semibold transition-all duration-500',
          showSuccess ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2',
        )}
        style={{ transitionDelay: showSuccess ? '300ms' : '0ms' }}
      >
        You&apos;re in!
      </p>
    </div>
  )

  // ── Form fields (shared) ──
  function renderFormFields() {
    return (
      <div className="space-y-2">
        {/* Honeypot */}
        <input
          type="text"
          name="website"
          autoComplete="off"
          tabIndex={-1}
          className="absolute opacity-0 h-0 w-0 pointer-events-none"
        />

        <input
          name="name"
          type="text"
          required
          placeholder="Name"
          autoComplete="name"
          className={inputClasses}
        />

        <input
          name="email"
          type="email"
          required
          placeholder="Email"
          autoComplete="email"
          className={inputClasses}
        />

        {customFields.map((field, index) => {
          if (field.type === 'phone') {
            return (
              <input
                key={index}
                name={`custom_${index}`}
                type="tel"
                placeholder={field.label}
                autoComplete="tel"
                className={inputClasses}
              />
            )
          }

          if (field.type === 'text') {
            return (
              <input
                key={index}
                name={`custom_${index}`}
                type="text"
                placeholder={field.label}
                className={inputClasses}
              />
            )
          }

          if (field.type === 'dropdown' && field.options?.length) {
            return (
              <select
                key={index}
                name={`custom_${index}`}
                className={selectClasses}
                defaultValue=""
              >
                <option value="" disabled>
                  {field.label}
                </option>
                {field.options.map((opt, i) => (
                  <option key={i} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            )
          }

          if (field.type === 'multiple_choice' && field.options?.length) {
            return (
              <fieldset key={index} className="space-y-1.5">
                <legend className={cn('text-xs font-medium', mutedClass)}>
                  {field.label}
                </legend>
                {field.options.map((opt, i) => (
                  <label
                    key={i}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name={`custom_${index}`}
                      value={opt}
                      className="accent-current"
                    />
                    <span className="text-sm">{opt}</span>
                  </label>
                ))}
              </fieldset>
            )
          }

          if (field.type === 'checkboxes' && field.options?.length) {
            return (
              <fieldset key={index} className="space-y-1.5">
                <legend className={cn('text-xs font-medium', mutedClass)}>
                  {field.label}
                </legend>
                {field.options.map((opt, i) => (
                  <label
                    key={i}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      name={`custom_${index}`}
                      value={opt}
                      className="accent-current"
                    />
                    <span className="text-sm">{opt}</span>
                  </label>
                ))}
              </fieldset>
            )
          }

          // Fallback: text input
          return (
            <input
              key={index}
              name={`custom_${index}`}
              type="text"
              placeholder={field.label}
              className={inputClasses}
            />
          )
        })}

        {error && (
          <p className="text-xs text-red-500">{error}</p>
        )}
      </div>
    )
  }

  // ── Blush compact variant ──
  if (cardStyle === 'blush-light' && cardVariant === 'compact') {
    return (
      <div className={containerClasses} style={containerStyle}>
        <div className="relative">
          {successOverlay}
          <form ref={formRef} onSubmit={handleSubmit} className="p-6 space-y-3">
            <div className="flex items-start gap-4">
              {/* Cover image */}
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
              </div>

              {/* Title + description */}
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-lg leading-tight">{product.title}</h3>
                {product.description && (
                  <p className={cn('mt-1 text-sm leading-snug line-clamp-2', mutedClass)}>
                    {product.description}
                  </p>
                )}
              </div>
            </div>

            {renderFormFields()}

            <button
              type="submit"
              disabled={isSubmitting}
              className={ctaClasses}
              style={ctaStyle}
            >
              {isSubmitting ? 'Submitting...' : ctaLabel}
              {!isSubmitting && <ArrowRight className="size-4" />}
            </button>
          </form>
        </div>
      </div>
    )
  }

  // ── Blush vertical variant ──
  if (cardStyle === 'blush-light' && cardVariant === 'vertical') {
    return (
      <div className={containerClasses} style={containerStyle}>
        <div className="relative">
          {successOverlay}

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
          </div>

          <form ref={formRef} onSubmit={handleSubmit} className="p-6 space-y-4">
            <h3 className="font-bold text-xl leading-tight">{product.title}</h3>

            {product.description && (
              <p className={cn('text-sm leading-snug', mutedClass)}>
                {product.description}
              </p>
            )}

            {renderFormFields()}

            <button
              type="submit"
              disabled={isSubmitting}
              className={ctaClasses}
              style={ctaStyle}
            >
              {isSubmitting ? 'Submitting...' : ctaLabel}
              {!isSubmitting && <ArrowRight className="size-4" />}
            </button>
          </form>
        </div>
      </div>
    )
  }

  // ── Default horizontal layout ──
  return (
    <div className={containerClasses} style={containerStyle}>
      <div className="relative">
        {successOverlay}

        <form ref={formRef} onSubmit={handleSubmit} className="p-6 space-y-4">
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
            </div>

            {/* Text content */}
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-base md:text-lg leading-tight">{product.title}</h3>
              {product.description && (
                <p className={cn('mt-1 text-sm leading-snug line-clamp-2', mutedClass)}>
                  {product.description}
                </p>
              )}
            </div>
          </div>

          {renderFormFields()}

          <button
            type="submit"
            disabled={isSubmitting}
            className={ctaClasses}
            style={ctaStyle}
          >
            {isSubmitting ? 'Submitting...' : ctaLabel}
            {!isSubmitting && <ArrowRight className="size-4" />}
          </button>
        </form>
      </div>
    </div>
  )
}

function getCtaLabel(product: StorefrontProduct): string {
  if (typeof product.metadata?.call_to_action === 'string' && product.metadata.call_to_action) {
    return product.metadata.call_to_action
  }
  if (typeof product.metadata?.cta_label === 'string' && product.metadata.cta_label) {
    return product.metadata.cta_label
  }
  return 'Submit'
}
