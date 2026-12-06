'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Home,
  Store,
  Wallet,
  BarChart3,
  Heart,
  Zap,
  Settings,
  Menu,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import { cn } from '@/lib/utils'
import { ProfilePopover } from './profile-popover'
import { Logo } from '@/components/ui/logo'

type NavItem = {
  label: string
  href: string
  icon: LucideIcon
}

type DashboardSidebarProps = {
  username: string
  displayName?: string | null
  email: string
  avatarUrl?: string | null
}

const MAIN_NAV_ITEMS: NavItem[] = [
  { label: 'Home', href: '/dashboard', icon: Home },
  { label: 'My Store', href: '/dashboard/my-store', icon: Store },
  { label: 'Income', href: '/dashboard/income', icon: Wallet },
  { label: 'Analytics', href: '/dashboard/analytics', icon: BarChart3 },
  { label: 'Customers', href: '/dashboard/customers', icon: Heart },
  { label: 'Auto-replies', href: '/dashboard/auto-replies', icon: Zap },
]

const BOTTOM_NAV_ITEMS: NavItem[] = [
  { label: 'Settings', href: '/dashboard/settings', icon: Settings },
]

export function DashboardSidebar({ username, displayName, email, avatarUrl }: DashboardSidebarProps) {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)

  // Check if current path matches nav item (exact match for /dashboard, prefix match for others)
  const isActive = (href: string) => {
    if (href === '/dashboard') {
      return pathname === '/dashboard'
    }
    return pathname.startsWith(href)
  }

  const renderNavLink = (item: NavItem) => {
    const active = isActive(item.href)
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setIsOpen(false)}
        className={cn(
          'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
          active
            ? 'bg-gray-100 text-black'
            : 'text-black hover:bg-gray-50'
        )}
      >
        <item.icon className={cn('size-5 shrink-0', active ? 'text-black' : 'text-gray-500')} strokeWidth={1.5} />
        <span className="lg:inline">{item.label}</span>
      </Link>
    )
  }

  return (
    <>
      {/* Mobile hamburger button (fixed, aligned with header, only on mobile when sidebar closed) */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed top-3 left-3 z-50 flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 bg-white shadow-sm hover:bg-gray-50 active:bg-gray-100 transition-colors lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="size-5 text-black" />
        </button>
      )}

      {/* Click-outside overlay (no visual backdrop, captures clicks to close) */}
      <div
        className={cn('fixed inset-0 z-30 lg:hidden', isOpen ? 'block' : 'hidden')}
        onClick={() => setIsOpen(false)}
      />

      {/* Sidebar */}
      <aside className={cn(
        'fixed inset-y-0 left-0 z-40 w-52 flex flex-col bg-white border-r border-gray-200 transition-transform duration-200',
        'lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-52 lg:translate-x-0',
        isOpen ? 'flex translate-x-0' : 'hidden -translate-x-full lg:flex'
      )}>
        {/* Logo */}
        <div className="flex h-20 items-center px-5">
          <Link href="/dashboard">
            <Logo size="md" />
          </Link>

          {/* X close button (mobile only) */}
          <button
            onClick={() => setIsOpen(false)}
            className="ml-auto p-2 rounded-md hover:bg-gray-50 lg:hidden"
            aria-label="Close menu"
          >
            <X className="size-5 text-black" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex flex-1 flex-col px-2 pt-2">
          {/* Main nav items */}
          <div className="flex flex-col gap-1">
            {MAIN_NAV_ITEMS.map(renderNavLink)}
          </div>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Bottom nav items (Settings pinned to bottom) */}
          <div className="flex flex-col gap-1 pb-2">
            {BOTTOM_NAV_ITEMS.map(renderNavLink)}
          </div>

          {/* Profile button with popup menu */}
          <div className="border-t border-gray-200 pt-3 pb-4">
            <ProfilePopover
              username={username}
              displayName={displayName}
              email={email}
              avatarUrl={avatarUrl}
            />
          </div>
        </nav>
      </aside>
    </>
  )
}
