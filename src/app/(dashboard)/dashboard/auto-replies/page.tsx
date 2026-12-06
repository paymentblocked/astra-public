import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'
import { DashboardTopbar } from '@/components/dashboard/dashboard-topbar'
import { getIntegrationState, getAutoDMEnabled } from '@/lib/actions/integrations'
import { getKeywords } from '@/lib/actions/autodm'
import { getProducts } from '@/lib/actions/products'
import { InstagramConnectCard } from '@/components/autodm/instagram-connect-card'
import { AutoDMPageClient } from './autodm-page-client'
import { APP_URL } from '@/lib/site-url'

interface AutoDMPageProps {
  searchParams: Promise<{ success?: string; error?: string }>
}

export default async function AutoDMPage({ searchParams }: AutoDMPageProps) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('username')
    .eq('id', user.id)
    .single()

  // Get Instagram connection state
  const integrationState = await getIntegrationState('instagram')

  // Get the account-wide auto-replies setting
  const autoDMEnabled = await getAutoDMEnabled()

  // Get keywords and products (only if connected)
  let keywords: Awaited<ReturnType<typeof getKeywords>>['keywords'] = []
  let products: Awaited<ReturnType<typeof getProducts>>['products'] = []

  if (integrationState.connected) {
    const [keywordsResult, productsResult] = await Promise.all([
      getKeywords(),
      getProducts(user.id),
    ])

    keywords = keywordsResult.keywords || []
    products = productsResult.products || []
  }

  // Handle URL params
  const params = await searchParams
  const successMessage = params.success === 'instagram_connected' ? 'Instagram connected' : null
  const errorMessage = params.error ? getErrorMessage(params.error) : null

  // Build store URL for keyword form preview
  const storeUrl = profile?.username
    ? `${APP_URL}/${profile.username}`
    : ''

  return (
    <>
      <DashboardTopbar pageTitle="Auto-replies" username={profile?.username || ''} />
      <div className="p-6 space-y-6">
        {/* Not connected - show the connect card */}
        {!integrationState.connected && <InstagramConnectCard />}

        {/* Connected - show status and keywords */}
        {integrationState.connected && (
          <AutoDMPageClient
            integration={integrationState.integration!}
            needsReconnect={integrationState.needsReconnect}
            enabled={autoDMEnabled}
            keywords={keywords.map((k) => ({
              id: k.id,
              keyword: k.keyword,
              reply_message: k.reply_message,
              product_id: k.product_id,
              product_title: k.product_title,
              trigger_count: k.trigger_count,
              is_active: k.is_active,
            }))}
            products={products
              .filter((p) => p.status === 'PUBLISHED')
              .map((p) => ({
                id: p.id,
                title: p.title,
                slug: p.slug,
              }))}
            storeUrl={storeUrl}
            successMessage={successMessage}
            errorMessage={errorMessage}
          />
        )}

        {/* Not connected but has URL params */}
        {!integrationState.connected && (successMessage || errorMessage) && (
          <AutoDMPageClient
            integration={null}
            needsReconnect={false}
            enabled={false}
            keywords={[]}
            products={[]}
            storeUrl={storeUrl}
            successMessage={successMessage}
            errorMessage={errorMessage}
          />
        )}
      </div>
    </>
  )
}

function getErrorMessage(error: string): string {
  switch (error) {
    case 'oauth_denied':
      return 'Instagram authorization was denied. Please try again.'
    case 'missing_code':
      return 'Authorization failed. No code received from Instagram.'
    case 'token_exchange_failed':
      return 'Failed to connect to Instagram. Please try again.'
    case 'no_page_access':
      return 'No Instagram Business account found. Please link your Instagram to a Facebook Page.'
    default:
      return 'An error occurred while connecting to Instagram.'
  }
}
