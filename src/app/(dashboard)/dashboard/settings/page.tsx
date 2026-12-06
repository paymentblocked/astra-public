import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getSubscriptionDetails, getInvoiceHistory } from '@/lib/actions/billing'
import { getIntegrations } from '@/lib/actions/integrations'
import { getNotificationPreferences } from '@/lib/actions/notifications'
import { DashboardTopbar } from '@/components/dashboard/dashboard-topbar'
import { SettingsClient } from '@/components/settings/settings-client'
import type { SubscriptionStatus, PlanTier } from '@/lib/stripe/config'
import {
  type NotificationPreferences,
  DEFAULT_NOTIFICATION_PREFERENCES,
} from '@/types/notifications'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // Fetch profile (matching pattern from my-store/page.tsx)
  const { data: profile } = await supabase
    .from('users')
    .select('display_name, username, avatar_url, email, phone')
    .eq('id', user.id)
    .single()

  // Fetch remaining data in parallel
  const [subscriptionResult, invoicesResult, integrationsResult, notificationsResult] = await Promise.all([
    getSubscriptionDetails(),
    getInvoiceHistory(),
    getIntegrations(),
    getNotificationPreferences(),
  ])

  // Prepare profile data
  const profileData = {
    userId: user.id,
    display_name: profile?.display_name || '',
    username: profile?.username || '',
    avatar_url: profile?.avatar_url || '',
    email: profile?.email || user.email || '',
    phone: profile?.phone || '',
  }

  // Prepare billing data
  const status = (subscriptionResult.status || 'PENDING') as SubscriptionStatus
  const tier = (subscriptionResult.tier || null) as PlanTier | null
  const hasActiveSubscription = ['ACTIVE_TRIAL', 'ACTIVE_PAID'].includes(status)
  const isDemoMode = !process.env.STRIPE_SECRET_KEY

  const billingData = {
    status,
    tier,
    trialEndsAt: subscriptionResult.trialEndsAt ?? null,
    currentPeriodEnd: subscriptionResult.currentPeriodEnd ?? null,
    cancelAtPeriodEnd: subscriptionResult.cancelAtPeriodEnd ?? false,
    hasActiveSubscription,
    isDemoMode,
  }

  // Stored preferences, or the defaults if they could not be read
  const notificationPreferences: NotificationPreferences =
    notificationsResult.preferences ?? DEFAULT_NOTIFICATION_PREFERENCES

  return (
    <>
      <DashboardTopbar pageTitle="Settings" username={profile?.username || ''} />
      <div className="p-6">
        <Suspense fallback={<SettingsLoading />}>
          <SettingsClient
            profile={profileData}
            billing={billingData}
            invoices={invoicesResult.invoices || []}
            integrations={integrationsResult.integrations || []}
            integrationsError={integrationsResult.error || null}
            notificationPreferences={notificationPreferences}
          />
        </Suspense>
      </div>
    </>
  )
}

function SettingsLoading() {
  return (
    <div className="space-y-4">
      <div className="h-10 w-96 bg-muted animate-pulse rounded-md" />
      <div className="h-64 w-full max-w-2xl bg-muted animate-pulse rounded-lg" />
    </div>
  )
}
