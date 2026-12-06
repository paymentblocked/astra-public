'use client'

import { useState } from 'react'
import { PLANS, type PlanTier } from '@/lib/stripe/config'
import { switchPlan } from '@/lib/actions/billing'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type Props = {
  currentTier: PlanTier | null
  hasActiveSubscription: boolean
}

export function PlanSelector({ currentTier, hasActiveSubscription }: Props) {
  const [selectedTier, setSelectedTier] = useState<PlanTier>(currentTier || 'monthly')
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  async function handleSwitch() {
    if (selectedTier === currentTier) return

    setIsLoading(true)
    setMessage(null)

    const result = await switchPlan(selectedTier)

    setIsLoading(false)
    if (result.error) {
      setMessage({ type: 'error', text: result.error })
    } else {
      setMessage({ type: 'success', text: 'Plan updated successfully!' })
    }
  }

  if (!hasActiveSubscription) {
    return null
  }

  return (
    <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6">
      <h2 className="text-base font-bold text-black mb-4">Change Plan</h2>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          {(['monthly', 'annual'] as const).map((tier) => {
            const plan = PLANS[tier]
            const isSelected = selectedTier === tier
            const isCurrent = currentTier === tier

            return (
              <button
                key={tier}
                onClick={() => setSelectedTier(tier)}
                className={cn(
                  'relative rounded-xl border p-4 text-left transition-all',
                  isSelected
                    ? 'border-black ring-2 ring-black'
                    : 'border-gray-200 hover:border-gray-400'
                )}
              >
                {isCurrent && (
                  <span className="absolute -top-2 -right-2 rounded-full bg-black px-2 py-0.5 text-xs text-white">
                    Current
                  </span>
                )}
                <p className="font-medium text-black">{plan.name}</p>
                <p className="text-2xl font-bold text-black mt-1">{plan.displayPrice}</p>
                {plan.savings && (
                  <p className="text-sm text-green-600 mt-1">{plan.savings}</p>
                )}
                {tier === 'annual' && currentTier === 'monthly' && (
                  <p className="text-xs text-gray-400 mt-2">
                    Prorated amount charged immediately
                  </p>
                )}
                {tier === 'monthly' && currentTier === 'annual' && (
                  <p className="text-xs text-gray-400 mt-2">
                    Takes effect at period end
                  </p>
                )}
              </button>
            )
          })}
        </div>

        {message && (
          <p className={cn(
            'text-sm',
            message.type === 'error' ? 'text-red-600' : 'text-green-600'
          )}>
            {message.text}
          </p>
        )}

        <Button
          onClick={handleSwitch}
          disabled={isLoading || selectedTier === currentTier}
          className="w-full bg-black text-white hover:bg-black/90 rounded-lg"
        >
          {isLoading ? 'Updating...' : selectedTier === currentTier ? 'Current Plan' : `Switch to ${PLANS[selectedTier].name}`}
        </Button>
      </div>
    </div>
  )
}
