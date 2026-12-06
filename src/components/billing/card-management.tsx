'use client'

import { useState } from 'react'
import { PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js'
import { createSetupIntent, updateDefaultPaymentMethod } from '@/lib/actions/billing'
import { Button } from '@/components/ui/button'
import { StripeProvider } from './stripe-provider'
import { CreditCard, Loader2 } from 'lucide-react'

function CardForm() {
  const stripe = useStripe()
  const elements = useElements()
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!stripe || !elements) return

    setIsLoading(true)
    setMessage(null)

    const { error, setupIntent } = await stripe.confirmSetup({
      elements,
      redirect: 'if_required',
    })

    if (error) {
      setMessage({ type: 'error', text: error.message || 'Failed to update card' })
      setIsLoading(false)
      return
    }

    if (setupIntent?.payment_method) {
      const result = await updateDefaultPaymentMethod(setupIntent.payment_method as string)
      if (result.error) {
        setMessage({ type: 'error', text: result.error })
      } else {
        setMessage({ type: 'success', text: 'Card updated successfully!' })
      }
    }

    setIsLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />

      {message && (
        <p className={message.type === 'error' ? 'text-sm text-red-600' : 'text-sm text-green-600'}>
          {message.text}
        </p>
      )}

      <Button type="submit" disabled={!stripe || isLoading}>
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Updating...
          </>
        ) : (
          'Update Card'
        )}
      </Button>
    </form>
  )
}

type Props = {
  hasSubscription: boolean
  isDemoMode: boolean
}

export function CardManagement({ hasSubscription, isDemoMode }: Props) {
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)

  async function initSetupIntent() {
    setIsLoading(true)
    setError(null)

    const result = await createSetupIntent()

    if (result.error) {
      setError(result.error)
    } else if (result.clientSecret) {
      setClientSecret(result.clientSecret)
      setShowForm(true)
    }

    setIsLoading(false)
  }

  if (!hasSubscription) {
    return null
  }

  if (isDemoMode) {
    return (
      <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6">
        <h2 className="text-base font-bold text-black flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-gray-400" />
          Payment Details
        </h2>
        <p className="text-sm text-gray-500 mt-2">
          Card management is not available in demo mode.
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6">
      <h2 className="text-base font-bold text-black flex items-center gap-2 mb-4">
        <CreditCard className="h-5 w-5 text-gray-400" />
        Payment Details
      </h2>
      <div>
        {error && (
          <p className="text-sm text-red-600 mb-4">{error}</p>
        )}

        {!showForm && (
          <Button onClick={initSetupIntent} disabled={isLoading} variant="outline" className="border-gray-300 text-black hover:bg-gray-50 rounded-lg">
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Loading...
              </>
            ) : (
              'Update Payment Method'
            )}
          </Button>
        )}

        {showForm && clientSecret && (
          <StripeProvider clientSecret={clientSecret}>
            <CardForm />
          </StripeProvider>
        )}
      </div>
    </div>
  )
}
