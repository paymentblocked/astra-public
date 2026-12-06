'use client'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import type { IntegrationProvider } from '@/types/integrations'

interface DisconnectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  provider: string
  providerType: IntegrationProvider
  onConfirm: () => void
  isLoading?: boolean
}

function getWarningMessage(providerType: IntegrationProvider): string {
  switch (providerType) {
    case 'instagram':
      return 'This removes the saved Instagram connection. Your keywords are kept.'
    case 'zoom':
    case 'google_meet':
      return 'New webinar products need a connected meeting provider. You can connect again at any time.'
    default:
      return 'This removes the saved connection. You can connect again at any time.'
  }
}

export function DisconnectDialog({
  open,
  onOpenChange,
  provider,
  providerType,
  onConfirm,
  isLoading,
}: DisconnectDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Disconnect {provider}?</DialogTitle>
          <DialogDescription>
            {getWarningMessage(providerType)}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={onConfirm}
            disabled={isLoading}
          >
            {isLoading ? 'Disconnecting...' : 'Disconnect'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
