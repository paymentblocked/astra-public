'use client'

import { useState, useCallback, useEffect } from 'react'
import { Check } from 'lucide-react'
import { StepStripeConnect } from './step-stripe-connect'
import { StepProfilePicture } from './step-profile-picture'
import { StepSocialLinks } from './step-social-links'
import { StepCreateProduct } from './step-create-product'
import { ChecklistSuccessModal } from './checklist-success-modal'
import { cn } from '@/lib/utils'
import {
  getChecklistState,
  completeOnboarding,
  type ChecklistState,
} from '@/lib/actions/checklist'

type OnboardingChecklistProps = {
  initialState: ChecklistState
  userId: string
  initialAvatarUrl?: string | null
  username: string
}

type StepConfig = {
  id: string
  stepNumber: number
  title: string
  description: string
}

const STEPS: StepConfig[] = [
  {
    id: 'profile',
    stepNumber: 1,
    title: 'Upload a photo',
    description: 'Shown at the top of your public page.',
  },
  {
    id: 'social',
    stepNumber: 2,
    title: 'Link your social accounts',
    description: 'Add the profiles you want visitors to find.',
  },
  {
    id: 'deposits',
    stepNumber: 3,
    title: 'Connect Stripe',
    description: 'Create a Stripe Connect account. Payouts are not implemented yet.',
  },
  {
    id: 'product',
    stepNumber: 4,
    title: 'Add a product',
    description: 'Publish a download, an email signup or a link.',
  },
]

/**
 * Determines which step should be expanded based on completion state.
 * Returns the first incomplete step id.
 */
function getActiveStepId(state: ChecklistState): string {
  if (!state.profile_picture) return 'profile'
  if (!state.social_links) return 'social'
  if (state.stripe_connect === 'pending') return 'deposits'
  if (!state.first_product) return 'product'
  return 'profile' // Default fallback
}

/**
 * Counts how many steps are completed.
 */
function getCompletedCount(state: ChecklistState): number {
  let count = 0
  if (state.profile_picture) count++
  if (state.social_links) count++
  if (state.stripe_connect === 'complete' || state.stripe_connect === 'skipped') count++
  if (state.first_product) count++
  return count
}

/**
 * Check if a specific step is completed
 */
function isStepCompleted(stepId: string, state: ChecklistState): boolean {
  switch (stepId) {
    case 'profile':
      return !!state.profile_picture
    case 'social':
      return !!state.social_links
    case 'deposits':
      return state.stripe_connect === 'complete' || state.stripe_connect === 'skipped'
    case 'product':
      return !!state.first_product
    default:
      return false
  }
}

export function OnboardingChecklist({
  initialState,
  userId,
  initialAvatarUrl,
  username,
}: OnboardingChecklistProps) {
  const [checklistState, setChecklistState] = useState<ChecklistState>(initialState)
  const [showSuccessModal, setShowSuccessModal] = useState(false)

  // Refresh checklist state on mount (handles return from product creation)
  useEffect(() => {
    getChecklistState()
      .then((result) => {
        if (result.data) {
          setChecklistState(result.data)
        }
      })
      .catch((err) => {
        console.error('[OnboardingChecklist] Failed to refresh checklist state:', err)
      })
  }, [])

  // Detect completion and show success modal
  useEffect(() => {
    const allComplete =
      checklistState.profile_picture &&
      checklistState.social_links &&
      (checklistState.stripe_connect === 'complete' ||
        checklistState.stripe_connect === 'skipped') &&
      checklistState.first_product

    if (allComplete && !showSuccessModal) {
      // Mark onboarding as complete in database
      completeOnboarding()
        .then(() => {
          setShowSuccessModal(true)
        })
        .catch((err) => {
          console.error('[OnboardingChecklist] Failed to complete onboarding:', err)
          // Still show success modal - user completed all steps
          setShowSuccessModal(true)
        })
    }
  }, [checklistState, showSuccessModal])

  // Callback to refresh state after step completion
  const handleStepComplete = useCallback(async () => {
    try {
      const result = await getChecklistState()
      if (result.data) {
        setChecklistState(result.data)
      }
    } catch (err) {
      console.error('[OnboardingChecklist] Failed to refresh after step complete:', err)
    }
  }, [])

  const activeStepId = getActiveStepId(checklistState)
  const completedCount = getCompletedCount(checklistState)
  const displayName = username.charAt(0).toUpperCase() + username.slice(1)

  return (
    <div className="max-w-3xl">
      {/* Page heading */}
      <h1 className="text-2xl md:text-3xl font-bold text-[#000000] mb-8">
        Welcome, {displayName}. Four things to do before you share your page.
      </h1>

      {/* Setup guide */}
      <div>
        <h2 className="text-lg font-bold text-[#000000] mb-1">Setup guide</h2>
        <p className="text-sm text-[#64748b] mb-6">{completedCount} of 4 done</p>

        {/* Timeline Steps */}
        <div className="relative">
          {STEPS.map((step, index) => {
            const isActive = activeStepId === step.id
            const isCompleted = isStepCompleted(step.id, checklistState)
            const isLast = index === STEPS.length - 1

            return (
              <div key={step.id} className="relative flex gap-4">
                {/* Timeline line and circle */}
                <div className="flex flex-col items-center">
                  {/* Step circle */}
                  <div
                    className={cn(
                      'flex items-center justify-center w-10 h-10 rounded-full text-sm font-semibold z-10 shrink-0',
                      isCompleted
                        ? 'bg-[#000000] text-white'
                        : isActive
                        ? 'border-2 border-[#000000] text-[#000000] bg-white'
                        : 'border-2 border-[#e2e8f0] text-[#94a3b8] bg-white'
                    )}
                  >
                    {step.stepNumber}
                  </div>
                  {/* Vertical line connecting to next step */}
                  {!isLast && (
                    <div
                      className={cn(
                        'w-0.5 flex-1 min-h-[24px]',
                        isCompleted ? 'bg-[#000000]' : 'bg-[#e2e8f0]'
                      )}
                    />
                  )}
                </div>

                {/* Step Content */}
                <div className={cn('flex-1 pb-6', isLast && 'pb-0')}>
                  {isActive ? (
                    /* Expanded active step card */
                    <div className="border border-[#e2e8f0] rounded-xl bg-white shadow-sm overflow-hidden">
                      <div className="p-6">
                        <div className="flex items-start gap-2 mb-2">
                          {isCompleted && (
                            <div className="flex items-center justify-center w-5 h-5 rounded-full bg-[#22c55e] shrink-0 mt-0.5">
                              <Check className="w-3 h-3 text-white" />
                            </div>
                          )}
                          <h3 className="text-lg font-bold text-[#000000]">{step.title}</h3>
                        </div>
                        <p className="text-sm text-[#64748b] mb-4">{step.description}</p>

                        {/* Step-specific content */}
                        {step.id === 'profile' && (
                          <StepProfilePicture
                            userId={userId}
                            currentAvatarUrl={initialAvatarUrl}
                            onComplete={handleStepComplete}
                          />
                        )}
                        {step.id === 'social' && (
                          <StepSocialLinks
                            userId={userId}
                            onComplete={handleStepComplete}
                          />
                        )}
                        {step.id === 'deposits' && (
                          <StepStripeConnect
                            currentStatus={checklistState.stripe_connect || 'pending'}
                            onComplete={handleStepComplete}
                          />
                        )}
                        {step.id === 'product' && (
                          <StepCreateProduct hasProduct={checklistState.first_product || false} />
                        )}
                      </div>
                    </div>
                  ) : (
                    /* Collapsed step */
                    <div className="pt-2">
                      <div className="flex items-center gap-2">
                        {isCompleted && (
                          <div className="flex items-center justify-center w-5 h-5 rounded-full bg-[#22c55e] shrink-0">
                            <Check className="w-3 h-3 text-white" />
                          </div>
                        )}
                        <h3 className={cn(
                          'font-semibold',
                          isCompleted ? 'text-[#000000]' : 'text-[#64748b]'
                        )}>
                          {step.title}
                        </h3>
                      </div>
                      <p className="text-sm text-[#94a3b8] mt-0.5">{step.description}</p>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Shown once all four steps are done */}
      <ChecklistSuccessModal
        open={showSuccessModal}
        onClose={() => {
          setShowSuccessModal(false)
          // Refresh page to show analytics instead of checklist
          window.location.reload()
        }}
      />
    </div>
  )
}
