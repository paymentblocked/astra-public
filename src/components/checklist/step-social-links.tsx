'use client'

import { useState, useCallback } from 'react'
import { SOCIAL_PLATFORMS } from '@/lib/social-platforms'
import { saveSocialLinks, updateChecklistState } from '@/lib/actions/checklist'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Loader2, ChevronDown, AtSign, Link2, Share2 } from 'lucide-react'
import * as LucideIcons from 'lucide-react'

type StepSocialLinksProps = {
  userId: string
  onComplete: () => void
}

// Platforms listed above the fold in the dialog
const PRIMARY_PLATFORMS: string[] = ['instagram', 'tiktok']

// Platforms that use @ handles
const AT_HANDLE_PLATFORMS = ['instagram', 'tiktok', 'twitter']

/**
 * Normalize a user input to a full URL based on the platform.
 * Handles @username, plain username, and full URLs.
 */
function normalizeUrl(platformId: string, input: string): string {
  const trimmed = input.trim()
  if (!trimmed) return ''

  // If already a URL, return as-is
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed
  }

  // Remove @ prefix if present
  const username = trimmed.startsWith('@') ? trimmed.slice(1) : trimmed

  // Build URL based on platform
  const urlPatterns: Record<string, string> = {
    twitter: `https://x.com/${username}`,
    instagram: `https://instagram.com/${username}`,
    threads: `https://threads.net/@${username}`,
    facebook: `https://facebook.com/${username}`,
    tiktok: `https://tiktok.com/@${username}`,
    snapchat: `https://snapchat.com/add/${username}`,
    youtube: `https://youtube.com/@${username}`,
    twitch: `https://twitch.tv/${username}`,
    linkedin: `https://linkedin.com/in/${username}`,
    pinterest: `https://pinterest.com/${username}`,
    spotify: `https://open.spotify.com/artist/${username}`,
    patreon: `https://patreon.com/${username}`,
    substack: `https://${username}.substack.com`,
    github: `https://github.com/${username}`,
    discord: trimmed, // Discord is invite links, keep as-is
    website: trimmed.startsWith('http') ? trimmed : `https://${trimmed}`,
  }

  return urlPatterns[platformId] || trimmed
}

export function StepSocialLinks({ userId, onComplete }: StepSocialLinksProps) {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [showMorePlatforms, setShowMorePlatforms] = useState(false)
  const [urlValues, setUrlValues] = useState<Record<string, string>>({})
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Update URL value for a platform
  const handleUrlChange = useCallback((platformId: string, value: string) => {
    setUrlValues((prev) => ({
      ...prev,
      [platformId]: value,
    }))
  }, [])

  // Save and continue
  const handleSave = useCallback(async () => {
    setIsSaving(true)
    setError(null)

    try {
      // Build links array with normalized URLs
      const links: Array<{ platform: string; url: string }> = []
      Object.entries(urlValues).forEach(([platformId, rawUrl]) => {
        const normalizedUrl = normalizeUrl(platformId, rawUrl)
        if (normalizedUrl) {
          links.push({ platform: platformId, url: normalizedUrl })
        }
      })

      // Save to database
      const saveResult = await saveSocialLinks(links)
      if (saveResult.error) {
        setError(saveResult.error)
        return
      }

      // Mark step as complete
      const updateResult = await updateChecklistState({ social_links: true })
      if (updateResult.error) {
        setError(updateResult.error)
        return
      }

      setIsModalOpen(false)
      onComplete()
    } catch (err) {
      console.error('[StepSocialLinks] Save error:', err)
      setError('Failed to save. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }, [urlValues, onComplete])

  // Get primary and secondary platforms
  const primaryPlatforms = SOCIAL_PLATFORMS.filter((p) => PRIMARY_PLATFORMS.includes(p.id))
  const secondaryPlatforms = SOCIAL_PLATFORMS.filter((p) => !PRIMARY_PLATFORMS.includes(p.id))

  // Check if any links have been added
  const hasLinks = Object.values(urlValues).some(v => v.trim() !== '')

  return (
    <div className="flex flex-col md:flex-row md:items-start gap-6">
      {/* Left: Button and action area */}
      <div className="flex-1 space-y-4">
        {/* Primary action button */}
        <Button
          onClick={() => setIsModalOpen(true)}
          className="w-full bg-[#000000] hover:bg-[#1a1a1a] text-white py-6 text-base font-medium rounded-lg cursor-pointer active:scale-[0.98] transition-all"
        >
          Add links
        </Button>

        {/* Error message */}
        {error && <p className="text-sm text-red-500">{error}</p>}
      </div>

      {/* Right: Illustration (generic icons, no brand marks) */}
      <div className="hidden md:flex items-center justify-center w-48 h-32" aria-hidden="true">
        <div className="relative w-32 h-24 bg-[#f8fafc] rounded-full flex items-center justify-center">
          <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black flex items-center justify-center">
            <AtSign className="w-5 h-5 text-white" />
          </div>
          <div className="absolute left-1/2 -translate-x-1/2 w-12 h-12 rounded-xl bg-gray-800 flex items-center justify-center">
            <Link2 className="w-6 h-6 text-white" />
          </div>
          <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-gray-500 flex items-center justify-center">
            <Share2 className="w-5 h-5 text-white" />
          </div>
        </div>
      </div>

      {/* Link entry dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-[#000000]">Your profiles</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Platforms always shown */}
            {primaryPlatforms.map((platform) => {
              const IconComponent = LucideIcons[
                platform.icon as keyof typeof LucideIcons
              ] as React.ComponentType<{ className?: string }>
              const isAtHandle = AT_HANDLE_PLATFORMS.includes(platform.id)

              return (
                <div key={platform.id} className="flex items-center gap-3">
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 flex items-center justify-center">
                      {IconComponent && <IconComponent className="w-4 h-4 text-white" />}
                    </div>
                    <span className="text-sm text-[#64748b] font-medium">{isAtHandle ? '@' : 'URL'}</span>
                  </div>
                  <Input
                    type="text"
                    placeholder={isAtHandle ? 'Your Username' : platform.placeholder || `https://${platform.id}.com/...`}
                    value={urlValues[platform.id] || ''}
                    onChange={(e) => handleUrlChange(platform.id, e.target.value)}
                    className="flex-1 border-[#e2e8f0] focus:border-[#000000] focus:ring-[#000000]"
                  />
                </div>
              )
            })}

            {/* Expands the rest of the platform list */}
            <button
              type="button"
              onClick={() => setShowMorePlatforms(!showMorePlatforms)}
              className="flex items-center justify-between w-full text-sm font-semibold text-[#000000] hover:text-[#1a1a1a] py-2"
            >
              More platforms
              <div className={`w-6 h-6 rounded-full bg-[#000000] flex items-center justify-center transition-transform ${showMorePlatforms ? 'rotate-180' : ''}`}>
                <ChevronDown className="w-4 h-4 text-white" />
              </div>
            </button>

            {/* Remaining platforms */}
            {showMorePlatforms && (
              <div className="space-y-3 border-t border-[#e2e8f0] pt-4">
                {secondaryPlatforms.map((platform) => {
                  const IconComponent = LucideIcons[
                    platform.icon as keyof typeof LucideIcons
                  ] as React.ComponentType<{ className?: string }>
                  const isAtHandle = AT_HANDLE_PLATFORMS.includes(platform.id)

                  return (
                    <div key={platform.id} className="flex items-center gap-3">
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="w-8 h-8 rounded-full bg-[#f1f5f9] flex items-center justify-center">
                          {IconComponent && <IconComponent className="w-4 h-4 text-[#64748b]" />}
                        </div>
                        <span className="text-xs text-[#64748b] font-medium w-8">{isAtHandle ? '@' : 'URL'}</span>
                      </div>
                      <Input
                        type="text"
                        placeholder={isAtHandle ? 'Your Username' : (platform.placeholder || `https://${platform.id}.com/...`)}
                        value={urlValues[platform.id] || ''}
                        onChange={(e) => handleUrlChange(platform.id, e.target.value)}
                        className="flex-1 border-[#e2e8f0] focus:border-[#000000] focus:ring-[#000000] text-sm"
                      />
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Error message */}
          {error && <p className="text-sm text-red-500 mb-4">{error}</p>}

          {/* Save button */}
          <Button
            onClick={handleSave}
            disabled={isSaving || !hasLinks}
            className="w-full bg-[#000000] hover:bg-[#1a1a1a] text-white py-5 text-base font-medium rounded-lg cursor-pointer active:scale-[0.98] transition-all"
          >
            {isSaving ? (
              <>
                <Loader2 className="size-4 animate-spin mr-2" />
                Saving...
              </>
            ) : (
              'Save'
            )}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  )
}
