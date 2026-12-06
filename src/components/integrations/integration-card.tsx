'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { DisconnectDialog } from './disconnect-dialog'
import type { IntegrationProvider, IntegrationStatus } from '@/types/integrations'

interface IntegrationCardProps {
  provider: IntegrationProvider
  name: string
  description: string
  icon: React.ReactNode
  connected: boolean
  username?: string | null
  avatarUrl?: string | null
  status?: IntegrationStatus
  connectUrl: string
  onDisconnect: () => Promise<void>
}

export function IntegrationCard({
  provider,
  name,
  description,
  icon,
  connected,
  username,
  avatarUrl,
  status = 'active',
  connectUrl,
  onDisconnect,
}: IntegrationCardProps) {
  const [showDisconnect, setShowDisconnect] = useState(false)
  const [isDisconnecting, setIsDisconnecting] = useState(false)

  const needsReconnect = status === 'expired' || status === 'revoked'

  const handleDisconnect = async () => {
    setIsDisconnecting(true)
    try {
      await onDisconnect()
      setShowDisconnect(false)
    } finally {
      setIsDisconnecting(false)
    }
  }

  return (
    <>
      <div className="rounded-xl border border-gray-200 bg-white p-5 flex flex-col justify-between">
        <div>
          <div className="flex size-10 items-center justify-center rounded-lg bg-muted mb-3">
            {icon}
          </div>
          <h3 className="font-bold text-black text-base">{name}</h3>
          <p className="text-sm font-bold text-black mt-2">{description}</p>

          {connected && !needsReconnect && (
            <div className="flex items-center gap-2 mt-3">
              {avatarUrl && (
                <Avatar size="sm">
                  <AvatarImage src={avatarUrl} alt={username || name} />
                  <AvatarFallback>
                    {(username || name).charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              )}
              <div className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-green-500" />
                <span className="text-sm text-gray-500">
                  {username ? `@${username}` : 'Connected'}
                </span>
              </div>
            </div>
          )}

          {needsReconnect && (
            <div className="flex items-center gap-1.5 mt-3">
              <span className="size-2 rounded-full bg-yellow-500" />
              <span className="text-sm text-gray-500">Reconnect required</span>
            </div>
          )}
        </div>

        <div className="mt-4">
          {connected && !needsReconnect ? (
            <Button
              variant="outline"
              className="w-full border-gray-300 text-black hover:bg-gray-50 rounded-lg"
              onClick={() => setShowDisconnect(true)}
            >
              Disconnect
            </Button>
          ) : needsReconnect ? (
            <Button asChild className="w-full bg-black text-white hover:bg-black/90 rounded-lg">
              <Link href={connectUrl}>Reconnect</Link>
            </Button>
          ) : (
            <Button asChild className="w-full bg-black text-white hover:bg-black/90 rounded-lg">
              <Link href={connectUrl}>
                <span className="mr-1">+</span> Connect
              </Link>
            </Button>
          )}
        </div>
      </div>

      <DisconnectDialog
        open={showDisconnect}
        onOpenChange={setShowDisconnect}
        provider={name}
        providerType={provider}
        onConfirm={handleDisconnect}
        isLoading={isDisconnecting}
      />
    </>
  )
}
