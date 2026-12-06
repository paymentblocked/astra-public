'use client'

import { useState, useTransition } from 'react'
import { PLANS, TRIAL_DAYS } from '@/lib/stripe/config'
import { createCheckoutSession } from '@/lib/actions/billing'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Loader2 } from 'lucide-react'

const plans = [
  { key: 'monthly' as const, ...PLANS.monthly },
  { key: 'annual' as const, ...PLANS.annual },
]

export function PlanSelectionModal() {
  const [isPending, startTransition] = useTransition()
  const [pendingPlan, setPendingPlan] = useState<string | null>(null)

  return (
    <div className="mx-auto max-w-2xl px-4">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Choose your plan</h1>
        <p className="mt-2 text-muted-foreground">
          Start your {TRIAL_DAYS}-day trial. You can cancel during it.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {plans.map((plan) => (
          <Card
            key={plan.key}
            className={`flex flex-col${
              plan.key === 'annual'
                ? ' relative border-primary shadow-md'
                : ''
            }`}
          >
            {plan.savings && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <span className="rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                  {plan.savings}
                </span>
              </div>
            )}

            <CardHeader>
              <CardTitle className="text-lg">{plan.name}</CardTitle>
              <CardDescription>
                <span className="text-2xl font-bold text-foreground">
                  {plan.displayPrice}
                </span>
              </CardDescription>
            </CardHeader>

            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>Same features on both plans</li>
                <li>{TRIAL_DAYS}-day trial before the first charge</li>
                <li>
                  {plan.key === 'annual' ? 'Billed once a year' : 'Billed every month'}
                </li>
              </ul>
            </CardContent>

            <CardFooter className="mt-auto">
              <Button
                className="w-full"
                size="lg"
                disabled={isPending}
                variant={plan.key === 'annual' ? 'default' : 'outline'}
                onClick={() => {
                  setPendingPlan(plan.key)
                  startTransition(async () => {
                    await createCheckoutSession(plan.key)
                  })
                }}
              >
                {isPending && pendingPlan === plan.key ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Redirecting...
                  </>
                ) : (
                  'Start trial'
                )}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  )
}
