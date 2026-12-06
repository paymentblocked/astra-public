'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { StripeProvider } from '@/components/billing/stripe-provider'
import { PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js'
import Link from 'next/link'
import { PLANS, TRIAL_DAYS } from '@/lib/stripe/config'

type Props = {
  clientSecret: string | null
  isDemoMode: boolean
  isSubmitting: boolean
  submitError: string | null
  onSubmit: (paymentMethodId?: string) => void
  onBack: () => void
  selectedPlan: 'monthly' | 'annual'
}

function PaymentForm({ onSubmit, onBack, isSubmitting, submitError, selectedPlan }: {
  onSubmit: (paymentMethodId?: string) => void
  onBack: () => void
  isSubmitting: boolean
  submitError: string | null
  selectedPlan: 'monthly' | 'annual'
}) {
  const stripe = useStripe()
  const elements = useElements()
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const [paymentError, setPaymentError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!stripe || !elements) {
      setPaymentError('The payment form is still loading. Try again in a moment.')
      return
    }

    setPaymentError(null)

    // Confirm SetupIntent
    const { error: confirmError, setupIntent } = await stripe.confirmSetup({
      elements,
      redirect: 'if_required',
    })

    if (confirmError) {
      setPaymentError(confirmError.message || 'The card could not be saved.')
      return
    }

    if (!setupIntent?.payment_method) {
      setPaymentError('No card was returned by the payment form.')
      return
    }

    // Hand the payment method ID to the parent submit handler
    onSubmit(setupIntent.payment_method as string)
  }

  const plan = PLANS[selectedPlan]

  // Trial end date, counted from today
  const trialEndDate = new Date()
  trialEndDate.setDate(trialEndDate.getDate() + TRIAL_DAYS)
  const formattedDate = trialEndDate.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6">
      {/* Step header */}
      <div className="text-center mb-4">
        <h2 className="text-xl font-bold mb-0.5">Payment details</h2>
        <p className="text-muted-foreground">
          Add a card to finish signing up.
        </p>
      </div>

      {/* Trial banner */}
      <div className="mb-4 p-3 bg-gray-50 border border-gray-200 rounded-lg">
        <p className="text-sm text-center">
          <span className="font-semibold">Your {TRIAL_DAYS}-day trial ends on {formattedDate}</span>
          <br />
          <span className="text-muted-foreground">
            The card is charged for the first time on that date.
          </span>
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Payment Element */}
        <div className="space-y-1.5">
          <Label>Card</Label>
          <PaymentElement />
        </div>

        {/* Plan summary */}
        <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
          <div className="flex justify-between items-center">
            <div>
              <p className="font-semibold text-sm">{plan.name} plan</p>
              <p className="text-xs text-muted-foreground">
                {selectedPlan === 'monthly'
                  ? 'Billed every month'
                  : `Billed once a year (${plan.perMonth} a month)`}
              </p>
            </div>
            <div className="text-lg font-bold">{plan.displayAmount}</div>
          </div>
        </div>

        {/* Terms checkbox */}
        <div className="flex items-start gap-2">
          <Checkbox
            id="terms"
            checked={agreedToTerms}
            onCheckedChange={(checked) => setAgreedToTerms(checked === true)}
          />
          <Label
            htmlFor="terms"
            className="text-sm leading-relaxed cursor-pointer font-normal"
          >
            I agree to the{' '}
            <Link href="/terms" className="text-black hover:underline">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link href="/privacy" className="text-black hover:underline">
              Privacy Policy
            </Link>
          </Label>
        </div>

        {/* Error messages */}
        {paymentError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{paymentError}</p>
          </div>
        )}
        {submitError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{submitError}</p>
          </div>
        )}

        {/* Submit button */}
        <Button
          type="submit"
          className="w-full bg-black hover:bg-gray-800"
          disabled={!agreedToTerms || isSubmitting || !stripe || !elements}
        >
          {isSubmitting ? 'Processing...' : `Start your ${TRIAL_DAYS}-day trial`}
        </Button>

        {/* Back link */}
        <button
          type="button"
          onClick={onBack}
          className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors text-center"
          disabled={isSubmitting}
        >
          Back
        </button>
      </form>
    </div>
  )
}

function DemoModePayment({ onSubmit, onBack, isSubmitting, submitError, selectedPlan }: {
  onSubmit: (paymentMethodId?: string) => void
  onBack: () => void
  isSubmitting: boolean
  submitError: string | null
  selectedPlan: 'monthly' | 'annual'
}) {
  const [agreedToTerms, setAgreedToTerms] = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onSubmit() // No payment method ID in demo mode
  }

  const plan = PLANS[selectedPlan]

  // Trial end date, counted from today
  const trialEndDate = new Date()
  trialEndDate.setDate(trialEndDate.getDate() + TRIAL_DAYS)
  const formattedDate = trialEndDate.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6">
      {/* Step header */}
      <div className="text-center mb-4">
        <h2 className="text-xl font-bold mb-0.5">Finish signing up</h2>
        <p className="text-muted-foreground">
          Demo mode: Stripe is not configured, so no card is needed.
        </p>
      </div>

      {/* Trial banner */}
      <div className="mb-4 p-3 bg-gray-50 border border-gray-200 rounded-lg">
        <p className="text-sm text-center">
          <span className="font-semibold">Your {TRIAL_DAYS}-day trial ends on {formattedDate}</span>
          <br />
          <span className="text-muted-foreground">
            Nothing is charged in demo mode.
          </span>
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Plan summary */}
        <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
          <div className="flex justify-between items-center">
            <div>
              <p className="font-semibold text-sm">{plan.name} plan</p>
              <p className="text-xs text-muted-foreground">
                {selectedPlan === 'monthly'
                  ? 'Billed every month'
                  : `Billed once a year (${plan.perMonth} a month)`}
              </p>
            </div>
            <div className="text-lg font-bold">{plan.displayAmount}</div>
          </div>
        </div>

        {/* Terms checkbox */}
        <div className="flex items-start gap-2">
          <Checkbox
            id="terms"
            checked={agreedToTerms}
            onCheckedChange={(checked) => setAgreedToTerms(checked === true)}
          />
          <Label
            htmlFor="terms"
            className="text-sm leading-relaxed cursor-pointer font-normal"
          >
            I agree to the{' '}
            <Link href="/terms" className="text-black hover:underline">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link href="/privacy" className="text-black hover:underline">
              Privacy Policy
            </Link>
          </Label>
        </div>

        {/* Error messages */}
        {submitError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{submitError}</p>
          </div>
        )}

        {/* Submit button */}
        <Button
          type="submit"
          className="w-full bg-black hover:bg-gray-800"
          disabled={!agreedToTerms || isSubmitting}
        >
          {isSubmitting ? 'Processing...' : `Start your ${TRIAL_DAYS}-day trial`}
        </Button>

        {/* Back link */}
        <button
          type="button"
          onClick={onBack}
          className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors text-center"
          disabled={isSubmitting}
        >
          Back
        </button>
      </form>
    </div>
  )
}

export function StepPayment(props: Props) {
  // Demo mode: no Stripe integration
  if (props.isDemoMode) {
    return <DemoModePayment {...props} />
  }

  // Production mode: wrap in StripeProvider
  if (!props.clientSecret) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6">
        <div className="text-center">
          <p className="text-muted-foreground">Loading payment form...</p>
        </div>
      </div>
    )
  }

  return (
    <StripeProvider clientSecret={props.clientSecret}>
      <PaymentForm {...props} />
    </StripeProvider>
  )
}
