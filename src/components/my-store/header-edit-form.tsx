'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Plus, Trash2, Camera } from 'lucide-react'
import * as LucideIcons from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { AvatarCropDialog } from '@/components/onboarding/avatar-crop-dialog'
import { SOCIAL_PLATFORMS } from '@/lib/social-platforms'
import { updateStoreSettings, updateSocialLinks } from '@/lib/actions/store-settings'
import { uploadAvatar } from '@/lib/storage'
import { createClient } from '@/lib/supabase/client'

type SocialLink = {
  id: string
  platform: string
  url: string
  display_order: number
}

type HeaderEditFormProps = {
  initialData: {
    avatarUrl: string | null
    displayName: string | null
    bio: string | null
    accentColor: string
    socialLinks: SocialLink[]
  }
  onPreviewChange: (data: {
    avatarUrl: string | null
    displayName: string | null
    bio: string | null
    accentColor: string
    socialLinks: Array<{ id: string; platform: string; url: string }>
  }) => void
  onNavigateBack?: () => void
}

/**
 * Normalize a user input to a full URL based on the platform.
 * Handles @username, plain username, and full URLs.
 */
// Platforms that use @ handles
const AT_HANDLE_PLATFORMS = ['instagram', 'tiktok', 'twitter']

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
    discord: trimmed,
    website: trimmed.startsWith('http') ? trimmed : `https://${trimmed}`,
  }

  return urlPatterns[platformId] || trimmed
}

export function HeaderEditForm({ initialData, onPreviewChange, onNavigateBack }: HeaderEditFormProps) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Form state
  const [avatarUrl, setAvatarUrl] = useState(initialData.avatarUrl)
  const [displayName, setDisplayName] = useState(initialData.displayName || '')
  const [bio, setBio] = useState(initialData.bio || '')
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(initialData.socialLinks)

  // UI state
  const [isSaving, setIsSaving] = useState(false)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [cropDialogOpen, setCropDialogOpen] = useState(false)
  const [selectedImageSrc, setSelectedImageSrc] = useState<string | null>(null)
  const [addingPlatform, setAddingPlatform] = useState(false)

  // Update preview on form changes
  useEffect(() => {
    onPreviewChange({
      avatarUrl,
      displayName: displayName || null,
      bio: bio || null,
      accentColor: initialData.accentColor,
      socialLinks: socialLinks.map((link) => ({
        id: link.id,
        platform: link.platform,
        url: link.url,
      })),
    })
  }, [avatarUrl, displayName, bio, socialLinks, initialData.accentColor, onPreviewChange])

  // Handle file selection for avatar
  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Create object URL for cropper
    const objectUrl = URL.createObjectURL(file)
    setSelectedImageSrc(objectUrl)
    setCropDialogOpen(true)

    // Reset input so same file can be selected again
    e.target.value = ''
  }, [])

  // Handle cropped image upload
  const handleCropComplete = useCallback(async (blob: Blob) => {
    setCropDialogOpen(false)
    setIsUploadingAvatar(true)

    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        toast.error('Not authenticated')
        return
      }

      // Upload to avatars bucket using shared utility
      const publicUrl = await uploadAvatar(user.id, blob)

      setAvatarUrl(publicUrl)
      toast.success('Photo uploaded')
    } catch (err) {
      console.error('[HeaderEditForm] Crop upload error:', err)
      toast.error('Failed to upload photo')
    } finally {
      setIsUploadingAvatar(false)
      // Clean up object URL
      if (selectedImageSrc) {
        URL.revokeObjectURL(selectedImageSrc)
        setSelectedImageSrc(null)
      }
    }
  }, [selectedImageSrc])

  // Handle adding a new social link
  const handleAddPlatform = useCallback((platformId: string) => {
    const platform = SOCIAL_PLATFORMS.find((p) => p.id === platformId)
    if (!platform) return

    setSocialLinks((prev) => [
      ...prev,
      {
        id: `new-${Date.now()}`,
        platform: platformId,
        url: '',
        display_order: prev.length,
      },
    ])
    setAddingPlatform(false)
  }, [])

  // Handle removing a social link
  const handleRemoveLink = useCallback((id: string) => {
    setSocialLinks((prev) => prev.filter((link) => link.id !== id))
  }, [])

  // Handle updating a social link URL
  const handleLinkUrlChange = useCallback((id: string, url: string) => {
    setSocialLinks((prev) =>
      prev.map((link) => (link.id === id ? { ...link, url } : link))
    )
  }, [])

  // Handle save
  const handleSave = useCallback(async () => {
    setIsSaving(true)

    try {
      // Update profile settings (including avatar_url)
      const settingsResult = await updateStoreSettings({
        bio: bio || null,
        avatar_url: avatarUrl,
        display_name: displayName || null,
      })

      if (settingsResult.error) {
        toast.error(settingsResult.error)
        return
      }

      // Update social links with normalized URLs
      const normalizedLinks = socialLinks
        .filter((link) => link.url.trim()) // Only save links with URLs
        .map((link, index) => ({
          platform: link.platform,
          url: normalizeUrl(link.platform, link.url),
          display_order: index,
        }))

      const linksResult = await updateSocialLinks(normalizedLinks)

      if (linksResult.error) {
        toast.error(linksResult.error)
        return
      }

      toast.success('Changes saved')
      if (onNavigateBack) {
        onNavigateBack()
      } else {
        router.push('/dashboard/my-store')
      }
      router.refresh()
    } catch (err) {
      console.error('[HeaderEditForm] Save error:', err)
      toast.error('Failed to save changes')
    } finally {
      setIsSaving(false)
    }
  }, [avatarUrl, displayName, bio, socialLinks, router])

  // Handle cancel
  const handleCancel = useCallback(() => {
    if (onNavigateBack) {
      onNavigateBack()
    } else {
      router.push('/dashboard/my-store')
    }
  }, [router, onNavigateBack])

  // Get platforms not yet added
  const availablePlatforms = SOCIAL_PLATFORMS.filter(
    (p) => !socialLinks.some((link) => link.platform === p.id)
  )

  const initials = (displayName || 'C').charAt(0).toUpperCase()

  return (
    <div className="space-y-8">
      {/* Profile Photo Section */}
      <div className="space-y-3">
        <Label>Profile Photo</Label>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar className="w-20 h-20 border-2 border-background">
              {avatarUrl && <AvatarImage src={avatarUrl} alt={displayName || 'Avatar'} />}
              <AvatarFallback className="text-2xl">{initials}</AvatarFallback>
            </Avatar>
            {isUploadingAvatar && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full">
                <Loader2 className="size-6 text-white animate-spin" />
              </div>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploadingAvatar}
          >
            <Camera className="size-4 mr-2" />
            Change Photo
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>
      </div>

      {/* Display Name Section */}
      <div className="space-y-3">
        <Label htmlFor="displayName">Display Name</Label>
        <Input
          id="displayName"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value.slice(0, 50))}
          placeholder="Your display name"
          maxLength={50}
        />
        <p className="text-xs text-muted-foreground">
          {displayName.length}/50 characters
        </p>
      </div>

      {/* Bio Section */}
      <div className="space-y-3">
        <Label htmlFor="bio">Bio</Label>
        <Textarea
          id="bio"
          value={bio}
          onChange={(e) => setBio(e.target.value.slice(0, 300))}
          placeholder="Tell visitors about yourself..."
          rows={4}
          maxLength={300}
        />
        <p className="text-xs text-muted-foreground">
          {bio.length}/300 characters
        </p>
      </div>

      {/* Social Links Section */}
      <div className="space-y-3">
        <Label>Social Links</Label>

        {/* Existing links */}
        {socialLinks.length > 0 && (
          <div className="space-y-3">
            {socialLinks.map((link) => {
              const platform = SOCIAL_PLATFORMS.find((p) => p.id === link.platform)
              const IconComponent = platform
                ? (LucideIcons[platform.icon as keyof typeof LucideIcons] as React.ComponentType<{ className?: string }>)
                : null

              const isAtHandle = AT_HANDLE_PLATFORMS.includes(link.platform)

              return (
                <div key={link.id} className="flex items-center gap-3">
                  <div className="flex items-center gap-2 w-28 shrink-0">
                    {IconComponent && <IconComponent className="size-4 text-muted-foreground" />}
                    <span className="text-sm truncate">{platform?.label || link.platform}</span>
                  </div>
                  <span className="text-xs text-muted-foreground font-medium shrink-0 w-6">{isAtHandle ? '@' : 'URL'}</span>
                  <Input
                    value={link.url}
                    onChange={(e) => handleLinkUrlChange(link.id, e.target.value)}
                    placeholder={isAtHandle ? 'Your Username' : (platform?.placeholder || 'URL')}
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveLink(link.id)}
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              )
            })}
          </div>
        )}

        {/* Add link button/selector */}
        {addingPlatform ? (
          <div className="flex items-center gap-3">
            <Select onValueChange={handleAddPlatform}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Select platform" />
              </SelectTrigger>
              <SelectContent>
                {availablePlatforms.map((platform) => {
                  const IconComponent = LucideIcons[
                    platform.icon as keyof typeof LucideIcons
                  ] as React.ComponentType<{ className?: string }>

                  return (
                    <SelectItem key={platform.id} value={platform.id}>
                      <div className="flex items-center gap-2">
                        {IconComponent && <IconComponent className="size-4" />}
                        <span>{platform.label}</span>
                      </div>
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setAddingPlatform(false)}
            >
              Cancel
            </Button>
          </div>
        ) : (
          availablePlatforms.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAddingPlatform(true)}
            >
              <Plus className="size-4 mr-2" />
              Add Link
            </Button>
          )
        )}
      </div>

      {/* Action buttons */}
      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button variant="outline" onClick={handleCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? (
            <>
              <Loader2 className="size-4 animate-spin mr-2" />
              Saving...
            </>
          ) : (
            'Save Changes'
          )}
        </Button>
      </div>

      {/* Avatar crop dialog */}
      {selectedImageSrc && (
        <AvatarCropDialog
          imageSrc={selectedImageSrc}
          open={cropDialogOpen}
          onClose={() => {
            setCropDialogOpen(false)
            if (selectedImageSrc) {
              URL.revokeObjectURL(selectedImageSrc)
              setSelectedImageSrc(null)
            }
          }}
          onCropComplete={handleCropComplete}
        />
      )}
    </div>
  )
}
