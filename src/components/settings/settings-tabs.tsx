'use client'

import {
  User,
  Link2,
  CircleDollarSign,
  CreditCard,
  Mail,
  Shield,
} from 'lucide-react'

export type SettingsTabValue = 'profile' | 'integrations' | 'billing' | 'payments' | 'notifications' | 'security'

type Tab = {
  value: SettingsTabValue
  label: string
  icon: React.ReactNode
}

const TABS: Tab[] = [
  { value: 'profile', label: 'Profile', icon: <User className="size-4" /> },
  { value: 'integrations', label: 'Integrations', icon: <Link2 className="size-4" /> },
  { value: 'billing', label: 'Billing', icon: <CircleDollarSign className="size-4" /> },
  { value: 'payments', label: 'Payments', icon: <CreditCard className="size-4" /> },
  { value: 'notifications', label: 'Notifications', icon: <Mail className="size-4" /> },
  { value: 'security', label: 'Security', icon: <Shield className="size-4" /> },
]

type SettingsTabsProps = {
  activeTab: SettingsTabValue
  onTabChange: (tab: SettingsTabValue) => void
  children: React.ReactNode
}

export function SettingsTabs({ activeTab, onTabChange, children }: SettingsTabsProps) {
  return (
    <div>
      {/* Tab navigation - pill style with icons */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.value
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => onTabChange(tab.value)}
              className={
                'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium border transition-colors cursor-pointer ' +
                (isActive
                  ? 'border-black text-black bg-white'
                  : 'border-gray-200 text-gray-500 hover:text-black')
              }
            >
              {tab.icon}
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab content */}
      <div className="mt-6">{children}</div>
    </div>
  )
}

/** Simple wrapper to conditionally render tab content */
export function TabsContent({
  value,
  children,
  activeTab,
}: {
  value: SettingsTabValue
  children: React.ReactNode
  activeTab?: SettingsTabValue
}) {
  // When used inside SettingsClient, activeTab is passed
  // Fallback: always render (parent handles visibility)
  return <>{children}</>
}
