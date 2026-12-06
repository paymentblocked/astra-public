'use client'

import { Sparkles, Rocket } from 'lucide-react'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

type ChecklistSuccessModalProps = {
  open: boolean
  onClose: () => void
}

export function ChecklistSuccessModal({
  open,
  onClose,
}: ChecklistSuccessModalProps) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="sm:max-w-md text-center" showCloseButton={false}>
        {/* Completion icon */}
        <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[#f1f5f9]">
          <div className="relative">
            <Rocket className="h-10 w-10 text-[#000000]" />
            <Sparkles className="absolute -top-2 -right-2 h-5 w-5 text-[#f59e0b]" />
          </div>
        </div>

        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-bold text-[#000000]">
            Setup complete
          </DialogTitle>
        </DialogHeader>

        <p className="text-[#64748b] text-base">
          All four steps are done. Your page is ready to share.
        </p>

        <DialogFooter className="sm:justify-center pt-2">
          <Button 
            onClick={onClose} 
            className="w-full bg-[#000000] hover:bg-[#1a1a1a] text-white py-5 text-base font-medium rounded-lg cursor-pointer active:scale-[0.98] transition-all"
          >
            Go to dashboard
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
