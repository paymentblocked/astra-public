'use client'

import { useState, useRef } from 'react'
import { type WizardScreen, mapStepToScreen } from '@/types/onboarding'
import { completeOnboarding } from '@/lib/actions/onboarding'
import { StepperBar } from '@/components/onboarding/stepper-bar'
import { WelcomeScreen } from '@/components/onboarding/welcome-screen'
import { StepProfile } from '@/components/onboarding/step-profile'
import { StepSocialLinks } from '@/components/onboarding/step-social-links'
import { StepProduct } from '@/components/onboarding/step-product'
import { SuccessScreen } from '@/components/onboarding/success-screen'

type Props = {
  initialStep: number
  userId: string
  userEmail: string
  initialProfileData?: {
    username?: string
    displayName?: string
    avatarUrl?: string
  }
  initialSocialLinks?: { platform: string; url: string }[]
}

/**
 * Map a WizardScreen to the stepper step number (1-4).
 * Welcome and success screens don't map to a numbered step.
 */
function screenToStepNumber(screen: WizardScreen): number {
  switch (screen) {
    case 'profile':
      return 1
    case 'social':
      return 2
    case 'product':
      return 4
    default:
      return 0
  }
}

export function OnboardingWizard({
  initialStep,
  userId,
  userEmail,
  initialProfileData,
  initialSocialLinks,
}: Props) {
  const initialScreen: WizardScreen =
    initialStep === 0 ? 'welcome' : mapStepToScreen(initialStep)

  const [currentScreen, setCurrentScreen] = useState<WizardScreen>(initialScreen)
  const [completedSteps, setCompletedSteps] = useState<number[]>(() => {
    // Mark steps below initialStep as completed
    const completed: number[] = []
    if (initialStep >= 2) completed.push(1)
    if (initialStep >= 3) completed.push(2)
    if (initialStep >= 4) completed.push(3, 4)
    return completed
  })
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward')
  const [isAnimating, setIsAnimating] = useState(false)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Track data collected across steps for the success screen
  const [wizardData, setWizardData] = useState({
    username: initialProfileData?.username ?? '',
    displayName: initialProfileData?.displayName ?? '',
    avatarUrl: initialProfileData?.avatarUrl ?? '',
    productTitle: '',
  })

  function advanceTo(screen: WizardScreen) {
    if (isAnimating) return

    // Mark the current step as completed
    const currentStepNum = screenToStepNumber(currentScreen)
    if (currentStepNum > 0 && !completedSteps.includes(currentStepNum)) {
      setCompletedSteps((prev) => [...prev, currentStepNum])
    }

    setDirection('forward')
    setIsAnimating(true)

    // Wait for exit animation, then swap screen and enter
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => {
      setCurrentScreen(screen)
      setIsAnimating(false)
    }, 200)
  }

  function handleProfileComplete(data?: {
    username: string
    displayName: string
    avatarUrl: string
  }) {
    if (data) {
      setWizardData((prev) => ({
        ...prev,
        username: data.username,
        displayName: data.displayName,
        avatarUrl: data.avatarUrl,
      }))
    }
    advanceTo('social')
  }

  async function handleProductComplete(productTitle: string) {
    setWizardData((prev) => ({ ...prev, productTitle }))

    // Call completeOnboarding to set onboarding_completed_at in DB
    const result = await completeOnboarding()
    if (result.error) {
      console.error('[OnboardingWizard] Complete error:', result.error)
      // Still advance to success - the user can retry from dashboard
    }
    advanceTo('success')
  }

  const showStepper = currentScreen !== 'welcome' && currentScreen !== 'success'
  const activeStep = screenToStepNumber(currentScreen)

  return (
    <div className="flex flex-col gap-6">
      {/* Stepper bar - hidden on welcome & success screens */}
      {showStepper && (
        <StepperBar currentStep={activeStep} completedSteps={completedSteps} />
      )}

      {/* Step content with slide animation */}
      <div className="relative overflow-hidden">
        <div
          className={`transition-all duration-200 ease-in-out ${
            isAnimating
              ? direction === 'forward'
                ? '-translate-x-4 opacity-0'
                : 'translate-x-4 opacity-0'
              : 'translate-x-0 opacity-100'
          }`}
        >
          {currentScreen === 'welcome' && (
            <WelcomeScreen onContinue={() => advanceTo('profile')} />
          )}

          {currentScreen === 'profile' && (
            <StepProfile
              onComplete={handleProfileComplete}
              userId={userId}
              initialData={initialProfileData}
            />
          )}

          {currentScreen === 'social' && (
            <StepSocialLinks
              onComplete={() => advanceTo('product')}
              onSkip={() => advanceTo('product')}
              userId={userId}
              initialLinks={initialSocialLinks}
            />
          )}

          {currentScreen === 'product' && (
            <StepProduct
              onComplete={handleProductComplete}
              userId={userId}
            />
          )}

          {currentScreen === 'success' && (
            <SuccessScreen
              username={wizardData.username}
              displayName={wizardData.displayName}
              avatarUrl={wizardData.avatarUrl}
              productTitle={wizardData.productTitle || 'Your first product'}
            />
          )}
        </div>
      </div>
    </div>
  )
}
