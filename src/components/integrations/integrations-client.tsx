'use client'

import { useRouter } from 'next/navigation'
import { Video, Instagram } from 'lucide-react'
import { toast } from 'sonner'
import { IntegrationCard } from './integration-card'
import { IntegrationsToast } from './integrations-toast'
import { disconnectIntegration } from '@/lib/actions/integrations'
import type { IntegrationDisplay, IntegrationProvider } from '@/types/integrations'

interface IntegrationConfig {
  provider: IntegrationProvider
  name: string
  description: string
  icon: React.ReactNode
  connectUrl: string
}

const SOCIAL_INTEGRATIONS: IntegrationConfig[] = [
  {
    provider: 'instagram',
    name: 'Instagram',
    description: 'Connect for keyword replies',
    icon: <Instagram className="size-5 text-[#E4405F]" />,
    connectUrl: '/api/oauth/instagram',
  },
]

const MEETING_INTEGRATIONS: IntegrationConfig[] = [
  {
    provider: 'zoom',
    name: 'Zoom',
    description: 'Lets you pick Zoom when creating a webinar product',
    icon: <Video className="size-5 text-[#2D8CFF]" />,
    connectUrl: '/api/oauth/zoom',
  },
  {
    provider: 'google_meet',
    name: 'Google Meet',
    description: 'Lets you pick Google Meet when creating a webinar product',
    icon: <Video className="size-5 text-[#00897B]" />,
    connectUrl: '/api/oauth/google',
  },
]

interface IntegrationsClientProps {
  integrations: IntegrationDisplay[]
}

export function IntegrationsClient({ integrations }: IntegrationsClientProps) {
  const router = useRouter()

  // Map integrations to lookup by provider
  const integrationMap = new Map(
    integrations.map((i) => [i.provider, i])
  )

  const handleDisconnect = async (provider: IntegrationProvider, name: string) => {
    const result = await disconnectIntegration(provider)
    if (result.error) {
      toast.error(`Failed to disconnect ${name}`)
    } else {
      toast.success(`${name} disconnected`)
      router.refresh()
    }
  }

  return (
    <>
      <IntegrationsToast />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* One card per supported provider */}
        {[...SOCIAL_INTEGRATIONS, ...MEETING_INTEGRATIONS].map((config) => {
          const integration = integrationMap.get(config.provider)
          return (
            <IntegrationCard
              key={config.provider}
              provider={config.provider}
              name={config.name}
              description={config.description}
              icon={config.icon}
              connected={integration?.status === 'active'}
              username={integration?.provider_username}
              avatarUrl={integration?.provider_avatar_url}
              status={integration?.status}
              connectUrl={config.connectUrl}
              onDisconnect={() => handleDisconnect(config.provider, config.name)}
            />
          )
        })}
      </div>
    </>
  )
}
