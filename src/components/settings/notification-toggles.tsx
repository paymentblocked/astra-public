'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Switch } from '@/components/ui/switch'
import { updateNotificationPreferences } from '@/lib/actions/notifications'
import {
  NotificationPreferences,
  NotificationKey,
  NOTIFICATION_LABELS,
  TO_ME_KEYS,
} from '@/types/notifications'

interface NotificationTogglesProps {
  initialPreferences: NotificationPreferences
}

export function NotificationToggles({
  initialPreferences,
}: NotificationTogglesProps) {
  const [preferences, setPreferences] =
    useState<NotificationPreferences>(initialPreferences)
  const [isPending, startTransition] = useTransition()

  const handleToggle = (key: NotificationKey, checked: boolean) => {
    setPreferences((prev) => ({ ...prev, [key]: checked }))

    startTransition(async () => {
      const result = await updateNotificationPreferences({ [key]: checked })

      if (result.error) {
        setPreferences((prev) => ({ ...prev, [key]: !checked }))
        toast.error('Could not save that setting')
      } else {
        toast.success('Setting saved')
      }
    })
  }

  const renderToggle = (key: NotificationKey) => {
    const { label, description } = NOTIFICATION_LABELS[key]
    return (
      <div key={key} className="flex items-start gap-4 py-4">
        <Switch
          id={key}
          checked={preferences[key]}
          onCheckedChange={(checked) => handleToggle(key, checked)}
          disabled={isPending}
          className="mt-0.5"
        />
        <div className="space-y-1">
          <label
            htmlFor={key}
            className="text-sm font-bold text-black cursor-pointer"
          >
            {label}
          </label>
          <p className="text-sm text-gray-500">{description}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Emails sent to the account owner */}
      <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6">
        <h2 className="text-lg font-bold text-black">Emails to you</h2>
        <p className="text-sm text-gray-500 mt-1 mb-2">
          These emails are not sent yet. The switches only record your choice.
        </p>
        <div className="divide-y divide-gray-100">
          {TO_ME_KEYS.map(renderToggle)}
        </div>
      </div>
    </div>
  )
}
