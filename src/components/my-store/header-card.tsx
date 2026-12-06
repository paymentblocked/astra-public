'use client'

import { Pencil } from 'lucide-react'
import { toast } from 'sonner'

import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { SocialLinkIcon } from '@/components/storefront/social-link-icons'
import { APP_URL } from '@/lib/site-url'

type SocialLink = {
  id: string
  platform: string
  url: string
}

type HeaderCardProps = {
  avatarUrl: string | null
  displayName: string | null
  username: string
  bio: string | null
  socialLinks: SocialLink[]
  onEditClick?: () => void
}

/**
 * Profile header section with left-aligned layout.
 * Displays avatar, name with edit icon, @username (clickable to copy), and social icons.
 */
export function HeaderCard({
  avatarUrl,
  displayName,
  username,
  bio,
  socialLinks,
  onEditClick,
}: HeaderCardProps) {
  const name = displayName || 'Creator'
  const initials = name.charAt(0).toUpperCase()
  const storeUrl = `${APP_URL}/${username}`

  // Show first 4 social links, then "+X more" if more exist
  const visibleLinks = socialLinks.slice(0, 4)
  const extraCount = socialLinks.length - 4

  const handleCopyUsername = async () => {
    try {
      await navigator.clipboard.writeText(storeUrl)
      toast.success('Store URL copied to clipboard')
    } catch {
      // Fallback for older browsers
      const textArea = document.createElement('textarea')
      textArea.value = storeUrl
      document.body.appendChild(textArea)
      textArea.select()
      document.execCommand('copy')
      document.body.removeChild(textArea)
      toast.success('Store URL copied to clipboard')
    }
  }

  return (
    <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6">
      <div className="flex items-start gap-5">
        {/* Avatar */}
        <Avatar className="w-20 h-20 rounded-lg border-2 border-background shrink-0">
          {avatarUrl && <AvatarImage src={avatarUrl} alt={name} className="rounded-lg" />}
          <AvatarFallback className="text-2xl rounded-lg bg-black text-white">{initials}</AvatarFallback>
        </Avatar>

        {/* Info */}
        <div className="flex-1 min-w-0">
          {/* Display name with edit icon */}
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-black">{name}</h2>
            {onEditClick && (
              <button
                type="button"
                onClick={onEditClick}
                className="text-gray-500 hover:text-black transition-all cursor-pointer active:scale-90"
              >
                <Pencil className="size-4" />
                <span className="sr-only">Edit header</span>
              </button>
            )}
          </div>

          {/* @username - clickable to copy */}
          <button
            type="button"
            onClick={handleCopyUsername}
            className="mt-0.5 text-sm text-gray-500 hover:text-black transition-colors"
          >
            @{username}
          </button>

          {/* Social links row */}
          {socialLinks.length > 0 && (
            <div className="mt-3 flex items-center gap-3">
              {visibleLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-black hover:text-gray-600 transition-colors"
                >
                  <SocialLinkIcon platform={link.platform} />
                </a>
              ))}
              {extraCount > 0 && (
                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                  +{extraCount} more
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
