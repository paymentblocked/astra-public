'use client'

import { useState } from 'react'
import { loadStripe } from '@stripe/stripe-js'
import {
  EmbeddedCheckoutProvider,
  EmbeddedCheckout,
} from '@stripe/react-stripe-js'
import { Loader2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!
)

interface EmbeddedCheckoutFormProps {
  productId: string
  productTitle: string
  priceCents: number
  ctaText?: string
  /** Pre-computed contrast text color for the accent-colored CTA button */
  accentTextColor?: string
}

export function EmbeddedCheckoutForm({
  productId,
  productTitle,
  priceCents,
  ctaText,
  accentTextColor,
}: EmbeddedCheckoutFormProps) {
  const [step, setStep] = useState<'info' | 'payment'>('info')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [clientSecret, setClientSecret] = useState<string | null>(null)

  async function handleInfoSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!email || !name) {
      setError('Please fill in all fields')
      return
    }

    setIsLoading(true)

    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          buyerEmail: email,
          buyerName: name,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to create checkout')
      }

      setClientSecret(data.clientSecret)
      setStep('payment')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setIsLoading(false)
    }
  }

  if (step === 'info') {
    return (
      <form onSubmit={handleInfoSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="checkout-email">Email</Label>
          <Input
            id="checkout-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            disabled={isLoading}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="checkout-name">Name</Label>
          <Input
            id="checkout-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            required
            disabled={isLoading}
          />
        </div>

        {error && (
          <div className="flex items-center gap-2 text-sm text-destructive">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        )}

        <Button
          type="submit"
          className="w-full"
          style={{
            backgroundColor: 'var(--store-accent)',
            color: accentTextColor || undefined,
          }}
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Please wait...
            </>
          ) : (
            ctaText || `Buy for $${(priceCents / 100).toFixed(2)}`
          )}
        </Button>

        <p className="text-xs text-muted-foreground text-center">
          By purchasing you agree to the terms of sale.
        </p>
      </form>
    )
  }

  // Payment step with Stripe Embedded Checkout
  if (!clientSecret) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Purchasing:</span>
        <span className="font-medium">{productTitle}</span>
      </div>

      <EmbeddedCheckoutProvider
        stripe={stripePromise}
        options={{ clientSecret }}
      >
        <EmbeddedCheckout />
      </EmbeddedCheckoutProvider>
    </div>
  )
}
