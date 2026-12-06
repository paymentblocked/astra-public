import { Check } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

type Props = {
  currentStep: number // 1-4
  completedSteps: number[]
}

const STEPS = [
  { number: 1, name: 'Profile' },
  { number: 2, name: 'Social Links' },
  { number: 3, name: 'Payouts', comingSoon: true },
  { number: 4, name: 'Product' },
]

export function StepperBar({ currentStep, completedSteps }: Props) {
  return (
    <nav aria-label="Onboarding progress" className="w-full">
      <ol className="flex items-start justify-between gap-2">
        {STEPS.map((step, index) => {
          const isCompleted = completedSteps.includes(step.number)
          const isActive = currentStep === step.number
          const isComingSoon = step.comingSoon === true

          return (
            <li key={step.number} className="flex-1 flex flex-col items-center gap-1.5">
              {/* Top row: circle + connector line */}
              <div className="flex items-center w-full">
                {/* Connector line before (invisible placeholder for first step to maintain alignment) */}
                {index === 0 ? (
                  <div className="h-0.5 flex-1" />
                ) : (
                  <div
                    className={cn(
                      'h-0.5 flex-1 transition-colors',
                      completedSteps.includes(step.number) || isActive
                        ? 'bg-black'
                        : 'bg-gray-200'
                    )}
                  />
                )}

                {/* Step circle */}
                <div
                  className={cn(
                    'relative flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium shrink-0 transition-colors',
                    isComingSoon && 'opacity-50',
                    isCompleted
                      ? 'bg-black text-white'
                      : isActive
                        ? 'bg-black text-white ring-4 ring-gray-100'
                        : 'bg-gray-100 text-gray-400 border border-gray-200'
                  )}
                >
                  {isCompleted ? (
                    <Check className="size-4" strokeWidth={3} />
                  ) : (
                    <span>{step.number}</span>
                  )}
                </div>

                {/* Connector line after (invisible placeholder for last step to maintain alignment) */}
                {index === STEPS.length - 1 ? (
                  <div className="h-0.5 flex-1" />
                ) : (
                  <div
                    className={cn(
                      'h-0.5 flex-1 transition-colors',
                      completedSteps.includes(STEPS[index + 1].number) ||
                        currentStep === STEPS[index + 1].number
                        ? 'bg-black'
                        : 'bg-gray-200'
                    )}
                  />
                )}
              </div>

              {/* Step name - visible on md+ */}
              <div className="hidden md:flex flex-col items-center gap-0.5">
                <span
                  className={cn(
                    'text-xs font-medium transition-colors',
                    isComingSoon && 'opacity-50',
                    isActive
                      ? 'text-black'
                      : isCompleted
                        ? 'text-gray-700'
                        : 'text-gray-400'
                  )}
                >
                  {step.name}
                </span>
                {isComingSoon && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                    Later
                  </Badge>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
