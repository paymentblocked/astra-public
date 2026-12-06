import { PLANS, type PlanTier, type SubscriptionStatus } from '@/lib/stripe/config'
import { AlertTriangle, CheckCircle, Clock } from 'lucide-react'

type Props = {
  status: SubscriptionStatus
  tier: PlanTier | null
  trialEndsAt: string | null
  currentPeriodEnd: string | null
  cancelAtPeriodEnd: boolean
}

const STATUS_CONFIG: Record<SubscriptionStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  PENDING: { label: 'No active plan', variant: 'secondary' },
  ACTIVE_TRIAL: { label: 'Trial', variant: 'default' },
  ACTIVE_PAID: { label: 'Active', variant: 'default' },
  PAST_DUE: { label: 'Past Due', variant: 'destructive' },
  CANCELED: { label: 'Canceled', variant: 'secondary' },
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '--'
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export function BillingDetailsCard({
  status,
  tier,
  trialEndsAt,
  currentPeriodEnd,
  cancelAtPeriodEnd,
}: Props) {
  const plan = tier ? PLANS[tier] : null
  const statusConfig = STATUS_CONFIG[status]

  return (
    <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6 space-y-4">
      <h2 className="text-base font-bold text-black">Your Subscription</h2>

      {/* Plan name and price */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-lg font-bold text-black">{plan?.name || 'No plan'}</p>
          {plan && <p className="text-sm text-gray-500">{plan.displayPrice}</p>}
        </div>
      </div>

      {plan && (
        <p className="text-sm text-gray-400">
          {plan.interval === 'year' ? 'Billed once a year' : 'Billed every month'}
        </p>
      )}

      {/* Past due warning */}
      {status === 'PAST_DUE' && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>Payment failed. Please update your payment method to maintain access.</span>
        </div>
      )}

      {/* Cancellation notice */}
      {cancelAtPeriodEnd && status !== 'CANCELED' && (
        <div className="flex items-start gap-2 rounded-lg border border-gray-200 p-3 text-sm text-gray-700">
          <Clock className="h-4 w-4 mt-0.5 flex-shrink-0 text-gray-500" />
          <span>Your subscription will end on {formatDate(currentPeriodEnd)}. You&apos;ll retain access until then.</span>
        </div>
      )}

      {/* Trial info */}
      {status === 'ACTIVE_TRIAL' && trialEndsAt && (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Clock className="h-4 w-4" />
          <span>Your trial expires on {formatDate(trialEndsAt)}</span>
        </div>
      )}

      {/* Next billing date */}
      {status === 'ACTIVE_PAID' && currentPeriodEnd && !cancelAtPeriodEnd && (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <CheckCircle className="h-4 w-4" />
          <span>Next billing date: {formatDate(currentPeriodEnd)}</span>
        </div>
      )}
    </div>
  )
}
