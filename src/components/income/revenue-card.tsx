import { Info, Settings, Plus } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

type Props = {
  title: string
  amount: number
  subtitle?: string
  action?: ReactNode
  tooltip?: string
  variant?: 'hero' | 'cashout' | 'default'
  secondaryTitle?: string
  secondaryAmount?: number
}

function formatCurrency(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}

export function RevenueCard({ title, amount, subtitle, action, tooltip, variant = 'default', secondaryTitle, secondaryAmount }: Props) {
  // Hero variant - large revenue display (no card wrapper)
  if (variant === 'hero') {
    return (
      <div>
        <div className="flex items-center gap-2">
          <p className="text-sm text-gray-500">{title}</p>
          <span className="cursor-help">
            <Info className="h-4 w-4 text-gray-400" />
          </span>
        </div>
        <p className="text-5xl font-bold text-black mt-1 tracking-tight">{formatCurrency(amount)}</p>
      </div>
    )
  }

  // Payout variant - card with the settled and pending balances, an action slot and a settings link
  if (variant === 'cashout') {
    return (
      <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6 space-y-5">
        {/* Header: settled balance on the left, pending balance on the right */}
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-gray-500">{title}</p>
            <p className="text-3xl font-bold text-black mt-1">{formatCurrency(amount)}</p>
          </div>
          {secondaryTitle && secondaryAmount !== undefined && (
            <div className="text-right">
              <p className="text-xs text-gray-500">{secondaryTitle}</p>
              <p className="text-lg font-semibold text-black mt-1">{formatCurrency(secondaryAmount)}</p>
              <button className="text-xs text-black font-medium hover:underline mt-0.5">
                View breakdown
              </button>
            </div>
          )}
        </div>

        {/* Action slot (the page passes the withdraw button) */}
        {action && <div>{action}</div>}

        {/* Settings link */}
        <div className="flex justify-center">
          <Link
            href="/dashboard/settings?tab=payments"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-black hover:text-gray-600 transition-colors"
          >
            <Settings className="size-4" />
            Settings
          </Link>
        </div>
      </div>
    )
  }

  // Default variant
  return (
    <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6">
      <div className="flex items-center gap-2">
        <p className="text-sm text-gray-500">{title}</p>
        {tooltip && (
          <span title={tooltip} className="cursor-help">
            <Info className="h-4 w-4 text-gray-400" />
          </span>
        )}
      </div>
      <p className="text-3xl font-bold text-black mt-2">{formatCurrency(amount)}</p>
      {subtitle && (
        <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
