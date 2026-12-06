'use client'

import { useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { toast } from 'sonner'

const SUCCESS_MESSAGES: Record<string, string> = {
  zoom_connected: 'Zoom connected',
  google_connected: 'Google Meet connected',
  zoom_disconnected: 'Zoom disconnected',
  google_disconnected: 'Google Meet disconnected',
}

export function IntegrationsToast() {
  const searchParams = useSearchParams()
  const router = useRouter()

  useEffect(() => {
    const success = searchParams.get('success')
    const error = searchParams.get('error')

    if (success && SUCCESS_MESSAGES[success]) {
      toast.success(SUCCESS_MESSAGES[success])
      // Clear the URL params after showing toast
      router.replace('/dashboard/settings/integrations')
    } else if (error) {
      toast.error('Failed to connect. Please try again.')
      router.replace('/dashboard/settings/integrations')
    }
  }, [searchParams, router])

  return null
}
