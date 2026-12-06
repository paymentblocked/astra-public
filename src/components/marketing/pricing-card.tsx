import Link from 'next/link'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

interface PricingCardProps {
  name: string
  price: string
  period: string
  description?: string
  features: string[]
  ctaText: string
  ctaHref: string
  highlighted?: boolean
  badge?: string
}

export function PricingCard({
  name,
  price,
  period,
  description,
  features,
  ctaText,
  ctaHref,
  highlighted = false,
  badge,
}: PricingCardProps) {
  return (
    <div
      className={cn(
        'relative flex w-full max-w-sm flex-col rounded-2xl border border-gray-200 bg-white p-8 text-gray-900',
        highlighted && 'ring-2 ring-black'
      )}
    >
      {badge && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black px-3 py-1 text-xs font-medium text-white">
          {badge}
        </span>
      )}

      <div className="mb-6 space-y-2">
        <h3 className="text-lg font-semibold">{name}</h3>
        <p className="flex items-baseline gap-1">
          <span className="text-4xl font-bold tracking-tight">{price}</span>
          <span className="text-gray-600">per {period}</span>
        </p>
        {description && (
          <p className="text-sm text-gray-600">{description}</p>
        )}
      </div>

      <ul className="mb-8 flex-1 space-y-3">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-2 text-sm">
            <Check
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-gray-900"
            />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      <Button
        className="w-full"
        variant={highlighted ? 'default' : 'outline'}
        size="lg"
        asChild
      >
        <Link href={ctaHref}>
          {ctaText}
          <span className="sr-only"> on the {name.toLowerCase()} plan</span>
        </Link>
      </Button>
    </div>
  )
}
