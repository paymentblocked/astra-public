'use client'

import { useTransition } from 'react'
import {
  shouldShowPaymentBanner,
  shouldShowTrialBanner,
} from '@/lib/stripe/config'
import { createPortalSession } from '@/lib/actions/billing'
import { Button } from '@/components/ui/button'
import { Loader2 } from 'lucide-react'

interface BillingStatusBannerProps {
  status: string
  trialEndsAt: string | null
}

export function BillingStatusBanner({
  status,
  trialEndsAt,
}: BillingStatusBannerProps) {
  const [isPending, startTransition] = useTransition()

  if (shouldShowPaymentBanner(status)) {
    return (
      <div className="w-full border-b border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-800 dark:bg-amber-950">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <p className="text-sm text-amber-800 dark:text-amber-200">
            Your payment failed. Please update your payment method to avoid
            losing access.
          </p>
          <form
            action={() => {
              startTransition(async () => {
                await createPortalSession()
              })
            }}
          >
            <Button
              type="submit"
              size="sm"
              variant="outline"
              disabled={isPending}
              className="shrink-0 border-amber-300 text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:text-amber-200 dark:hover:bg-amber-900"
            >
              {isPending ? (
                <Loader2 className="animate-spin" />
              ) : (
                'Update payment method'
              )}
            </Button>
          </form>
        </div>
      </div>
    )
  }

  if (shouldShowTrialBanner(status, trialEndsAt)) {
    const daysLeft = Math.ceil(
      (new Date(trialEndsAt!).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    )

    return (
      <div className="w-full border-b border-blue-200 bg-blue-50 px-4 py-3 dark:border-blue-800 dark:bg-blue-950">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm text-blue-800 dark:text-blue-200">
            Your trial ends in {daysLeft} {daysLeft === 1 ? 'day' : 'days'}.
            You&apos;ll be automatically charged when it expires.
          </p>
        </div>
      </div>
    )
  }

  return null
}
