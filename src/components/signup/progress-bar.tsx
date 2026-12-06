'use client'

type Props = {
  currentStep: 1 | 2 | 3
}

const STEP_LABELS = {
  1: 'Account Info',
  2: 'Plan Selection',
  3: 'Payment',
}

export function ProgressBar({ currentStep }: Props) {
  const progress = (currentStep / 3) * 100

  return (
    <div className="w-full mb-4">
      {/* Progress bar */}
      <div className="relative h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 bg-black rounded-full transition-all duration-300 ease-in-out"
          style={{
            width: `${progress}%`,
          }}
        />
      </div>

      {/* Step label */}
      <p className="text-sm text-muted-foreground text-center mt-3">
        Step {currentStep}: {STEP_LABELS[currentStep]}
      </p>
    </div>
  )
}
