'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { ProgressBar } from '@/components/signup/progress-bar'
import { StepAccount } from '@/components/signup/step-account'
import { StepPlan } from '@/components/signup/step-plan'
import { StepPayment } from '@/components/signup/step-payment'
import { createSignupSetupIntent, completeSignup } from '@/lib/actions/signup'

type Step = 1 | 2 | 3
type Direction = 'forward' | 'backward'

type WizardData = {
  username: string
  fullName: string
  email: string
  phone: string
  password: string
  selectedPlan: 'monthly' | 'annual'
}

export function SignupWizard() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState<Step>(1)
  const [direction, setDirection] = useState<Direction>('forward')
  const [isAnimating, setIsAnimating] = useState(false)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [wizardData, setWizardData] = useState<WizardData>({
    username: '',
    fullName: '',
    email: '',
    phone: '',
    password: '',
    selectedPlan: 'annual', // Yearly pre-selected by default
  })

  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [isDemoMode, setIsDemoMode] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  function advanceTo(step: Step) {
    if (isAnimating) return

    setDirection('forward')
    setIsAnimating(true)

    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => {
      setCurrentStep(step)
      setIsAnimating(false)
    }, 200)
  }

  function goBack() {
    if (isAnimating || currentStep === 1) return

    setDirection('backward')
    setIsAnimating(true)

    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => {
      setCurrentStep((prev) => Math.max(1, prev - 1) as Step)
      setIsAnimating(false)
    }, 200)
  }

  function handleAccountComplete(data: {
    username: string
    fullName: string
    email: string
    phone: string
    password: string
  }) {
    setWizardData((prev) => ({ ...prev, ...data }))
    advanceTo(2)
  }

  function handlePlanSelect(plan: 'monthly' | 'annual') {
    setWizardData((prev) => ({ ...prev, selectedPlan: plan }))
  }

  async function handlePlanContinue() {
    // Fetch SetupIntent when advancing to payment step
    const result = await createSignupSetupIntent()

    if (result.error === 'demo_mode') {
      setIsDemoMode(true)
    } else if (result.clientSecret) {
      setClientSecret(result.clientSecret)
    } else if (result.error) {
      setSubmitError(result.error)
      return // Don't advance on error
    }

    advanceTo(3)
  }

  async function handleFinalSubmit(paymentMethodId?: string) {
    setIsSubmitting(true)
    setSubmitError(null)

    const result = await completeSignup({
      ...wizardData,
      paymentMethodId,
    })

    if (result.error) {
      setSubmitError(result.error)
      setIsSubmitting(false)
      return
    }

    // Sign the user in after successful signup
    const supabase = createClient()
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: wizardData.email,
      password: wizardData.password,
    })

    if (signInError) {
      setSubmitError('Account created but sign-in failed. Please try logging in.')
      setIsSubmitting(false)
      return
    }

    // Success - redirect to dashboard
    router.push('/dashboard?signup=success')
  }

  return (
    <div className="w-full">
      {/* Progress bar */}
      <ProgressBar currentStep={currentStep} />

      {/* Step content with animation */}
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
          {currentStep === 1 && (
            <StepAccount
              onComplete={handleAccountComplete}
              initialData={{
                username: wizardData.username,
                fullName: wizardData.fullName,
                email: wizardData.email,
                phone: wizardData.phone,
                password: wizardData.password,
              }}
            />
          )}

          {currentStep === 2 && (
            <StepPlan
              selectedPlan={wizardData.selectedPlan}
              onSelect={handlePlanSelect}
              onBack={goBack}
              onContinue={handlePlanContinue}
            />
          )}

          {currentStep === 3 && (
            <StepPayment
              clientSecret={clientSecret}
              isDemoMode={isDemoMode}
              isSubmitting={isSubmitting}
              submitError={submitError}
              onSubmit={handleFinalSubmit}
              onBack={goBack}
              selectedPlan={wizardData.selectedPlan}
            />
          )}
        </div>
      </div>
    </div>
  )
}
