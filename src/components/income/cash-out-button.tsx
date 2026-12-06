'use client'

import { Plus } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'

export function CashOutButton() {
  const handleClick = () => {
    // Placeholder: no payout request is made.
    toast('Not available', {
      description: 'Payouts are not implemented yet.',
    })
  }

  return (
    <Button
      variant="outline"
      onClick={handleClick}
      className="w-full h-11 rounded-full border-gray-200 text-black font-medium"
    >
      <Plus className="size-4 mr-1.5" />
      Withdraw
    </Button>
  )
}
