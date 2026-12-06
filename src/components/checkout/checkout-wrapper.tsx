'use client'

import { EmailCollectionForm } from './email-collection-form'
import { EmbeddedCheckoutForm } from './embedded-checkout'

interface CheckoutWrapperProps {
  productId: string
  productTitle: string
  productType: string
  priceCents: number
  ctaText?: string
  customFieldLabel?: string
  customFieldRequired?: boolean
  /** Resolved hex accent color for contrast calculations */
  accentColor?: string
  /** Pre-computed contrast text color for buttons with accent background */
  accentTextColor?: string
}

/**
 * Unified checkout wrapper that routes to the correct form type:
 * - collect_emails products -> EmailCollectionForm
 * - digital_product with price < $0.50 -> EmailCollectionForm (free)
 * - digital_product with price >= $0.50 -> EmbeddedCheckoutForm (paid)
 */
export function CheckoutWrapper({
  productId,
  productTitle,
  productType,
  priceCents,
  ctaText,
  customFieldLabel,
  customFieldRequired,
  accentColor,
  accentTextColor,
}: CheckoutWrapperProps) {
  // collect_emails always uses email form
  if (productType === 'collect_emails') {
    return (
      <EmailCollectionForm
        productId={productId}
        ctaText={ctaText || 'Get Access'}
        customFieldLabel={customFieldLabel}
        customFieldRequired={customFieldRequired}
        accentTextColor={accentTextColor}
      />
    )
  }

  // Free digital products use email form (Stripe requires >= $0.50)
  if (priceCents < 50) {
    return (
      <EmailCollectionForm
        productId={productId}
        ctaText={ctaText || 'Get it Free'}
        accentTextColor={accentTextColor}
      />
    )
  }

  // Paid digital products use Stripe embedded checkout
  return (
    <EmbeddedCheckoutForm
      productId={productId}
      productTitle={productTitle}
      priceCents={priceCents}
      ctaText={ctaText}
      accentTextColor={accentTextColor}
    />
  )
}
