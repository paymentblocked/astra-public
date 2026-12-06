'use client'

import { useState, useEffect, useRef } from 'react'
import { LogOut } from 'lucide-react'

import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import { logout } from '@/lib/actions/auth'

type ProfilePopoverProps = {
  username: string
  displayName?: string | null
  email: string
  avatarUrl?: string | null
}

export function ProfilePopover({ username, displayName, email, avatarUrl }: ProfilePopoverProps) {
  // Use displayName if available, fallback to username
  const profileName = displayName || username
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Handle click outside to close
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleEscape)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen])

  async function handleLogout() {
    setIsOpen(false)
    await logout()
  }

  // Get initials for avatar fallback (use profileName for better initials from full name)
  const initials = profileName
    .split(/[^a-zA-Z]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')

  return (
    <div ref={containerRef} className="relative">
      {/* Profile button trigger */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors w-full cursor-pointer',
          'hover:bg-gray-50',
          'text-[#1e1b4b]'
        )}
      >
        <Avatar className="size-8 shrink-0 border-2 border-[#EEF2FF]">
          {avatarUrl ? (
            <AvatarImage src={avatarUrl} alt={profileName} />
          ) : null}
          <AvatarFallback className="text-xs bg-[#EEF2FF] text-[#5B5FC7]">{initials || 'U'}</AvatarFallback>
        </Avatar>
        <span className="lg:inline truncate">{profileName}</span>
      </button>

      {/* Popup menu */}
      {isOpen && (
        <div
          className={cn(
            'absolute bottom-full left-0 mb-2 w-52 rounded-xl border border-[#e2e8f0] bg-white p-2 shadow-lg',
            'animate-in fade-in-0 zoom-in-95 data-[side=bottom]:slide-in-from-top-2'
          )}
        >
          {/* Account Header */}
          <div className="flex items-center gap-3 px-2 py-2">
            <Avatar className="size-10 shrink-0 border-2 border-[#EEF2FF]">
              {avatarUrl ? (
                <AvatarImage src={avatarUrl} alt={profileName} />
              ) : null}
              <AvatarFallback className="bg-[#EEF2FF] text-[#5B5FC7]">{initials || 'U'}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col min-w-0">
              <span className="font-medium text-sm truncate text-[#1e1b4b]">{profileName}</span>
              <span className="text-xs text-[#64748b] truncate">{email}</span>
            </div>
          </div>

          {/* Divider */}
          <div className="my-1 h-px bg-[#e2e8f0]" />

          {/* Actions */}
          <button
            onClick={handleLogout}
            className={cn(
              'flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm cursor-pointer',
              'hover:bg-gray-50 text-[#64748b] hover:text-[#1e1b4b] transition-colors'
            )}
          >
            <LogOut className="size-4" />
            <span>Logout</span>
          </button>
        </div>
      )}
    </div>
  )
}
