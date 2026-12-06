'use client'

import { useState, useTransition } from 'react'
import { Instagram, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { disconnectIntegration, setAutoDMEnabled } from '@/lib/actions/integrations'

interface AutoDMStatusProps {
  connected: boolean
  username?: string | null
  avatarUrl?: string | null
  enabled: boolean
  needsReconnect?: boolean
}

/**
 * AutoDMStatus - Shows the connected Instagram account and the on/off setting
 * for auto-replies. The setting is stored only; no code sends replies.
 */
export function AutoDMStatus({
  connected,
  username,
  avatarUrl,
  enabled,
  needsReconnect,
}: AutoDMStatusProps) {
  const [showDisconnect, setShowDisconnect] = useState(false)
  const [isToggling, startToggle] = useTransition()
  const [isDisconnecting, startDisconnect] = useTransition()
  const [localEnabled, setLocalEnabled] = useState(enabled)

  const handleToggle = (checked: boolean) => {
    setLocalEnabled(checked)
    startToggle(async () => {
      const result = await setAutoDMEnabled(checked)
      if (result.error) {
        setLocalEnabled(!checked) // Revert on error
        toast.error(result.error)
      } else {
        toast.success(checked ? 'Auto-replies turned on' : 'Auto-replies paused')
      }
    })
  }

  const handleDisconnect = () => {
    startDisconnect(async () => {
      const result = await disconnectIntegration('instagram')
      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success('Instagram disconnected')
        // Page will refresh due to revalidation
      }
      setShowDisconnect(false)
    })
  }

  if (!connected) {
    return null
  }

  return (
    <>
      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Connection status */}
          <div className="flex items-center gap-3">
            <Avatar size="lg">
              {avatarUrl ? (
                <AvatarImage src={avatarUrl} alt={username || 'Instagram'} />
              ) : (
                <AvatarFallback>
                  <Instagram className="h-5 w-5" />
                </AvatarFallback>
              )}
            </Avatar>
            <div>
              <div className="flex items-center gap-2">
                <div
                  className={`h-2 w-2 rounded-full ${
                    needsReconnect ? 'bg-yellow-500' : 'bg-green-500'
                  }`}
                />
                <span className="font-medium">
                  {needsReconnect ? 'Reconnect required' : 'Connected'}
                </span>
              </div>
              {username && (
                <p className="text-sm text-muted-foreground">@{username}</p>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-4">
            {/* Global toggle */}
            <div className="flex items-center gap-2">
              <Switch
                id="autodm-toggle"
                checked={localEnabled}
                onCheckedChange={handleToggle}
                disabled={isToggling || needsReconnect}
              />
              <Label htmlFor="autodm-toggle" className="text-sm">
                {localEnabled ? 'On' : 'Paused'}
              </Label>
            </div>

            {/* Reconnect or Disconnect button */}
            {needsReconnect ? (
              <Button asChild size="sm">
                <a href="/api/oauth/instagram">Reconnect</a>
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowDisconnect(true)}
              >
                Disconnect
              </Button>
            )}
          </div>
        </div>

        {/* Notice when paused */}
        {!localEnabled && !needsReconnect && (
          <div className="mt-4 flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 rounded-md p-3">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Auto-replies are paused.</span>
          </div>
        )}

        {/* Warning when needs reconnect */}
        {needsReconnect && (
          <div className="mt-4 flex items-center gap-2 text-sm text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-950/30 rounded-md p-3">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              The Instagram connection has expired. Reconnect to keep the account
              linked for auto-replies.
            </span>
          </div>
        )}
      </div>

      {/* Disconnect confirmation dialog */}
      <Dialog open={showDisconnect} onOpenChange={setShowDisconnect}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disconnect Instagram?</DialogTitle>
            <DialogDescription>
              This removes the saved Instagram connection. Your keywords are kept.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDisconnect(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDisconnect}
              disabled={isDisconnecting}
            >
              {isDisconnecting ? 'Disconnecting...' : 'Disconnect'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
