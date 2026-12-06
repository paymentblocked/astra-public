'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { collectEmail } from '@/lib/actions/checkout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2 } from 'lucide-react'

interface EmailCollectionFormProps {
  productId: string
  ctaText?: string
  customFieldLabel?: string
  customFieldRequired?: boolean
  /** Pre-computed contrast text color for the accent-colored CTA button */
  accentTextColor?: string
}

export function EmailCollectionForm({
  productId,
  ctaText = 'Get Access',
  customFieldLabel,
  customFieldRequired = false,
  accentTextColor,
}: EmailCollectionFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [customField, setCustomField] = useState('')
  const [honeypot, setHoneypot] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    // Client-side validation
    if (!email || !name) {
      setError('Please fill in all required fields')
      return
    }

    if (customFieldRequired && customFieldLabel && !customField) {
      setError(`Please fill in ${customFieldLabel}`)
      return
    }

    startTransition(async () => {
      const result = await collectEmail({
        productId,
        email,
        name,
        honeypot,
        customField: customField || undefined,
      })

      if (result.success) {
        router.push(`/purchase/${result.token}`)
      } else {
        setError(result.error)
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Honeypot field - hidden from humans, bots fill it */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '-9999px',
          top: '-9999px',
        }}
      >
        <label htmlFor="website">Website</label>
        <input
          type="text"
          id="website"
          name="website"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
          disabled={isPending}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          required
          disabled={isPending}
        />
      </div>

      {customFieldLabel && (
        <div className="space-y-1.5">
          <Label htmlFor="customField">
            {customFieldLabel}
            {!customFieldRequired && (
              <span className="text-muted-foreground ml-1">(optional)</span>
            )}
          </Label>
          <Input
            id="customField"
            type="text"
            value={customField}
            onChange={(e) => setCustomField(e.target.value)}
            required={customFieldRequired}
            disabled={isPending}
          />
        </div>
      )}

      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}

      <Button
        type="submit"
        className="w-full"
        style={{
          backgroundColor: 'var(--store-accent)',
          color: accentTextColor || undefined,
        }}
        disabled={isPending}
      >
        {isPending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Please wait...
          </>
        ) : (
          ctaText
        )}
      </Button>

      <p className="text-xs text-muted-foreground text-center">
        By signing up you agree to receive emails about this product.
      </p>
    </form>
  )
}
