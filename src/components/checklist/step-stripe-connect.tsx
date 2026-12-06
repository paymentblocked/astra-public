'use client'

import { useState } from 'react'
import { Loader2, ExternalLink, AlertCircle, ArrowRight, CreditCard, Check } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  createStripeConnectLink,
  skipStripeConnect,
} from '@/lib/actions/stripe-connect'

type StepStripeConnectProps = {
  currentStatus: 'pending' | 'skipped' | 'complete'
  onComplete: () => void
}

export function StepStripeConnect({
  currentStatus,
  onComplete,
}: StepStripeConnectProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [isSkipping, setIsSkipping] = useState(false)
  const [isDemoMode, setIsDemoMode] = useState(false)

  async function handleSetup() {
    setIsLoading(true)

    try {
      const result = await createStripeConnectLink()

      if (result.demo_mode) {
        setIsDemoMode(true)
        toast.info('Stripe keys are not set on this server. Skip this step.')
        setIsLoading(false)
        return
      }

      if (result.error) {
        toast.error(result.error)
        setIsLoading(false)
        return
      }

      if (result.url) {
        // Open Stripe onboarding in new tab
        window.open(result.url, '_blank')
        toast.success('Stripe opened in a new tab. Finish there, then reload this page.')
      }
    } catch (error) {
      console.error('[StepStripeConnect] Setup error:', error)
      toast.error('Could not open Stripe setup')
    } finally {
      setIsLoading(false)
    }
  }

  async function handleSkip() {
    setIsSkipping(true)

    try {
      const result = await skipStripeConnect()

      if (result.error) {
        toast.error(result.error)
        setIsSkipping(false)
        return
      }

      // Defer onComplete to avoid React DOM removeChild error
      // when the parent re-renders and swaps the active step
      setIsSkipping(false)
      setTimeout(() => {
        try {
          onComplete()
        } catch (err) {
          console.error('[StepStripeConnect] onComplete error:', err)
        }
      }, 0)
    } catch (error) {
      console.error('[StepStripeConnect] Skip error:', error)
      toast.error('Failed to skip step')
      setIsSkipping(false)
    }
  }

  // Finished or skipped: show the status instead of the button
  if (currentStatus === 'complete') {
    return (
      <div className="flex flex-col md:flex-row md:items-start gap-6">
        <div className="flex-1 space-y-3">
          <div className="flex items-center gap-2 text-[#22c55e]">
            <Check className="w-5 h-5" />
            <span className="font-semibold">Stripe connected</span>
          </div>
          <p className="text-sm text-[#64748b]">
            Your Stripe Connect account is set up. Payouts are not implemented yet,
            so no money is transferred to it.
          </p>
        </div>
      </div>
    )
  }

  if (currentStatus === 'skipped') {
    return (
      <div className="flex flex-col md:flex-row md:items-start gap-6">
        <div className="flex-1 space-y-3">
          <div className="flex items-center gap-2 text-[#f59e0b]">
            <AlertCircle className="w-5 h-5" />
            <span className="font-semibold">Step skipped</span>
          </div>
          <p className="text-sm text-[#64748b]">
            Payouts are not implemented yet, so nothing else depends on
            this step.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col md:flex-row md:items-start gap-6">
      {/* Left: Button and action area */}
      <div className="flex-1 space-y-4">
        {/* Shown when the server has no Stripe keys */}
        {isDemoMode && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-medium text-amber-800">
                Stripe keys missing
              </p>
              <p className="text-amber-700">
                This server has no Stripe keys, so an account cannot be
                created. Skip this step.
              </p>
            </div>
          </div>
        )}

        {/* Primary action button */}
        {!isDemoMode && (
          <Button
            onClick={handleSetup}
            disabled={isLoading || isSkipping}
            className="w-full bg-[#000000] hover:bg-[#1a1a1a] text-white py-6 text-base font-medium rounded-lg cursor-pointer active:scale-[0.98] transition-all"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Opening Stripe...
              </>
            ) : (
              <>
                Connect Stripe
                <ExternalLink className="h-4 w-4 ml-2" />
              </>
            )}
          </Button>
        )}

        {/* Skip link */}
        <button
          onClick={handleSkip}
          disabled={isLoading || isSkipping}
          className="flex items-center gap-1 text-sm text-[#000000] hover:underline font-medium disabled:opacity-50 cursor-pointer transition-all active:scale-[0.97]"
        >
          {isSkipping ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-1" />
              Skipping...
            </>
          ) : (
            <>Skip this step <ArrowRight className="w-4 h-4" /></>
          )}
        </button>

        {/* Help text */}
        <p className="text-xs text-[#94a3b8]">
          Stripe opens in a new tab. When you finish there, come back and
          reload this page. Payouts are not implemented yet: this creates the
          account, but no money is transferred to it.
        </p>
      </div>

      {/* Right: Illustration */}
      <div className="hidden md:flex items-center justify-center w-48 h-32">
        <div className="relative">
          {/* Card illustration */}
          <div className="w-36 h-24 bg-gradient-to-br from-[#000000] to-[#1a1a1a] rounded-xl p-4 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <div className="w-8 h-6 bg-white/20 rounded" />
              <CreditCard className="w-5 h-5 text-white/80" />
            </div>
            <div className="space-y-1.5">
              <div className="h-2 w-20 bg-white/30 rounded-full" />
              <div className="h-2 w-12 bg-white/20 rounded-full" />
            </div>
          </div>
          {/* Currency badge */}
          <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-[#22c55e] flex items-center justify-center text-white text-sm font-bold shadow-md">
            $
          </div>
        </div>
      </div>
    </div>
  )
}
