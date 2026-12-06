'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { SettingsTabs, type SettingsTabValue } from '@/components/settings/settings-tabs'
import { ProfileForm } from '@/components/settings/profile-form'
import { IntegrationsClient } from '@/components/integrations/integrations-client'
import { NotificationToggles } from '@/components/settings/notification-toggles'
import { LoginSessions } from '@/components/settings/login-sessions'
import { AccountDeletion } from '@/components/settings/account-deletion'
import { BillingDetailsCard } from '@/components/billing/billing-details-card'
import { PlanSelector } from '@/components/billing/plan-selector'
import { InvoiceHistory } from '@/components/billing/invoice-history'
import { CardManagement } from '@/components/billing/card-management'
import { CancelSubscriptionDialog } from '@/components/billing/cancel-subscription-dialog'
import type { SubscriptionStatus, PlanTier } from '@/lib/stripe/config'
import type { IntegrationDisplay } from '@/types/integrations'
import type { NotificationPreferences } from '@/types/notifications'
import type { Invoice } from '@/lib/actions/billing'

type ProfileData = {
  userId: string
  display_name: string
  username: string
  avatar_url: string
  email: string
  phone: string
}

type BillingData = {
  status: SubscriptionStatus
  tier: PlanTier | null
  trialEndsAt: string | null
  currentPeriodEnd: string | null
  cancelAtPeriodEnd: boolean
  hasActiveSubscription: boolean
  isDemoMode: boolean
}

type SettingsClientProps = {
  profile: ProfileData
  billing: BillingData
  invoices: Invoice[]
  integrations: IntegrationDisplay[]
  integrationsError: string | null
  notificationPreferences: NotificationPreferences
}

const VALID_TABS: SettingsTabValue[] = ['profile', 'integrations', 'billing', 'payments', 'notifications', 'security']

export function SettingsClient({
  profile,
  billing,
  invoices,
  integrations,
  integrationsError,
  notificationPreferences,
}: SettingsClientProps) {
  const searchParams = useSearchParams()

  // Initialize from URL or default to 'profile'
  const initialTab = searchParams.get('tab') as SettingsTabValue | null
  const [activeTab, setActiveTab] = useState<SettingsTabValue>(
    initialTab && VALID_TABS.includes(initialTab) ? initialTab : 'profile'
  )

  // Handle tab change with URL sync (replaceState avoids Next.js soft navigation overhead)
  const handleTabChange = (tab: SettingsTabValue) => {
    setActiveTab(tab)
    window.history.replaceState(null, '', `/dashboard/settings?tab=${tab}`)
  }

  // Sync back/forward navigation
  useEffect(() => {
    const tab = searchParams.get('tab') as SettingsTabValue | null
    if (tab && VALID_TABS.includes(tab) && tab !== activeTab) {
      setActiveTab(tab)
    }
  }, [searchParams, activeTab])

  return (
    <SettingsTabs activeTab={activeTab} onTabChange={handleTabChange}>
      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <ProfileForm
          userId={profile.userId}
          initialData={{
            display_name: profile.display_name,
            username: profile.username,
            avatar_url: profile.avatar_url,
            email: profile.email,
            phone: profile.phone,
          }}
        />
      )}

      {/* Integrations Tab */}
      {activeTab === 'integrations' && (
        <>
          {integrationsError ? (
            <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] p-12 text-center">
              <h3 className="font-medium text-black">Integrations could not be loaded</h3>
              <p className="text-sm text-gray-500 mt-1">
                Reload the page to try again.
              </p>
            </div>
          ) : (
            <IntegrationsClient integrations={integrations} />
          )}
        </>
      )}

      {/* Billing Tab */}
      {activeTab === 'billing' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <BillingDetailsCard
              status={billing.status}
              tier={billing.tier}
              trialEndsAt={billing.trialEndsAt}
              currentPeriodEnd={billing.currentPeriodEnd}
              cancelAtPeriodEnd={billing.cancelAtPeriodEnd}
            />
            <CardManagement
              hasSubscription={billing.hasActiveSubscription}
              isDemoMode={billing.isDemoMode}
            />
          </div>
          <PlanSelector
            currentTier={billing.tier}
            hasActiveSubscription={billing.hasActiveSubscription}
          />
          <InvoiceHistory invoices={invoices} />
          {billing.hasActiveSubscription && !billing.cancelAtPeriodEnd && (
            <div className="pt-4 border-t border-gray-200">
              <CancelSubscriptionDialog
                currentPeriodEnd={billing.currentPeriodEnd}
              />
            </div>
          )}
        </div>
      )}

      {/* Payments Tab */}
      {activeTab === 'payments' && (
        <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-12 text-center">
          <h3 className="font-medium text-black">Payouts</h3>
          <p className="text-sm text-gray-500 mt-1">
            Payouts are not implemented yet. Buyer payments stay in the
            platform&apos;s Stripe account.
          </p>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <NotificationToggles initialPreferences={notificationPreferences} />
      )}

      {/* Security Tab */}
      {activeTab === 'security' && (
        <div className="space-y-8">
          {/* Active sessions */}
          <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6">
            <LoginSessions />
          </div>

          {/* Delete account */}
          <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6">
            <AccountDeletion />
          </div>
        </div>
      )}
    </SettingsTabs>
  )
}
