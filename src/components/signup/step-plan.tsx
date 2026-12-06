'use client'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { PLANS, TRIAL_DAYS } from '@/lib/stripe/config'

type Props = {
  selectedPlan: 'monthly' | 'annual'
  onSelect: (plan: 'monthly' | 'annual') => void
  onBack: () => void
  onContinue: () => void
}

export function StepPlan({ selectedPlan, onSelect, onBack, onContinue }: Props) {
  return (
    <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6">
      {/* Step header */}
      <div className="text-center mb-4">
        <h2 className="text-xl font-bold mb-0.5">Choose your plan</h2>
        <p className="text-muted-foreground">
          Both plans start with a {TRIAL_DAYS}-day trial. You can cancel during it.
        </p>
      </div>

      {/* Plan cards */}
      <div className="grid gap-3 sm:grid-cols-2 mb-4">
        {/* Monthly plan */}
        <button
          type="button"
          onClick={() => onSelect('monthly')}
          className={cn(
            'relative p-4 rounded-lg border-2 transition-all text-left hover:shadow-md',
            selectedPlan === 'monthly'
              ? 'border-black bg-gray-50/50 shadow-md'
              : 'border-gray-200 bg-white hover:border-gray-300'
          )}
        >
          <div className="space-y-1">
            <h3 className="text-lg font-bold">{PLANS.monthly.name}</h3>
            <div>
              <div className="text-2xl font-bold">{PLANS.monthly.displayAmount}</div>
              <div className="text-sm text-muted-foreground">per month</div>
            </div>
            <p className="text-xs text-muted-foreground">Billed monthly</p>
          </div>
        </button>

        {/* Annual plan */}
        <button
          type="button"
          onClick={() => onSelect('annual')}
          className={cn(
            'relative p-4 rounded-lg border-2 transition-all text-left hover:shadow-md',
            selectedPlan === 'annual'
              ? 'border-black bg-gray-50/50 shadow-md'
              : 'border-gray-200 bg-white hover:border-gray-300'
          )}
        >
          {/* Savings badge */}
          <div className="absolute -top-2.5 right-3 px-2 py-0.5 bg-black text-white text-xs font-semibold rounded-full shadow-md">
            {PLANS.annual.savings}
          </div>

          <div className="space-y-1">
            <h3 className="text-lg font-bold">{PLANS.annual.name}</h3>
            <div>
              <div className="text-2xl font-bold">{PLANS.annual.displayAmount}</div>
              <div className="text-sm text-muted-foreground">per year</div>
            </div>
            <p className="text-xs text-muted-foreground">
              Billed once a year. Works out to {PLANS.annual.perMonth} a month.
            </p>
          </div>
        </button>
      </div>

      {/* Navigation */}
      <div className="flex flex-col gap-2">
        <Button
          type="button"
          onClick={onContinue}
          className="w-full bg-black hover:bg-gray-800"
        >
          Continue
        </Button>
        <button
          type="button"
          onClick={onBack}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors text-center"
        >
          Back
        </button>
      </div>
    </div>
  )
}
