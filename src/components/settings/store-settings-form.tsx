'use client'

import { useState } from 'react'
import { HexColorPicker, HexColorInput } from 'react-colorful'
import { updateStoreSettings, updateSocialLinks } from '@/lib/actions/store-settings'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Plus, Trash2 } from 'lucide-react'
import { SOCIAL_PLATFORMS } from '@/lib/social-platforms'

// Platforms that use @ handles
const AT_HANDLE_PLATFORMS = ['instagram', 'tiktok', 'twitter']

type SocialLink = {
  id?: string
  platform: string
  url: string
  display_order: number
}

type Props = {
  initialData: {
    accent_color: string
    store_layout: 'grid' | 'list'
    bio: string
    social_links: SocialLink[]
  }
}

export function StoreSettingsForm({ initialData }: Props) {
  // State for color picker
  const [accentColor, setAccentColor] = useState(initialData.accent_color)
  const [storeLayout, setStoreLayout] = useState(initialData.store_layout)
  const [bio, setBio] = useState(initialData.bio)
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(initialData.social_links)

  const [isSaving, setIsSaving] = useState(false)
  const [savedSection, setSavedSection] = useState<string | null>(null)

  // Save appearance settings (color + layout + bio)
  async function handleSaveAppearance() {
    setIsSaving(true)
    const result = await updateStoreSettings({
      accent_color: accentColor,
      store_layout: storeLayout,
      bio,
    })
    setIsSaving(false)
    if (result.success) {
      setSavedSection('appearance')
      setTimeout(() => setSavedSection(null), 2000)
    }
  }

  // Save social links
  async function handleSaveLinks() {
    setIsSaving(true)
    const result = await updateSocialLinks(socialLinks)
    setIsSaving(false)
    if (result.success) {
      setSavedSection('links')
      setTimeout(() => setSavedSection(null), 2000)
    }
  }

  function addLink() {
    setSocialLinks([
      ...socialLinks,
      { platform: '', url: '', display_order: socialLinks.length },
    ])
  }

  function removeLink(index: number) {
    setSocialLinks(socialLinks.filter((_, i) => i !== index))
  }

  function updateLink(index: number, field: 'platform' | 'url', value: string) {
    setSocialLinks(
      socialLinks.map((link, i) =>
        i === index ? { ...link, [field]: value } : link
      )
    )
  }

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Appearance Section */}
      <Card>
        <CardHeader>
          <CardTitle>Store Appearance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Accent Color */}
          <div className="space-y-3">
            <Label>Accent Color</Label>
            <div className="flex gap-6 items-start">
              <HexColorPicker color={accentColor} onChange={setAccentColor} />
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">#</span>
                  <HexColorInput
                    color={accentColor}
                    onChange={setAccentColor}
                    prefixed={false}
                    className="w-24 rounded-md border px-2 py-1 text-sm"
                  />
                </div>
                <div
                  className="h-10 w-24 rounded-md border"
                  style={{ backgroundColor: accentColor }}
                />
              </div>
            </div>
          </div>

          {/* Layout Toggle */}
          <div className="space-y-2">
            <Label>Product Layout</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={storeLayout === 'grid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStoreLayout('grid')}
              >
                Grid
              </Button>
              <Button
                type="button"
                variant={storeLayout === 'list' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStoreLayout('list')}
              >
                List
              </Button>
            </div>
          </div>

          {/* Bio */}
          <div className="space-y-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell visitors about yourself..."
              rows={4}
            />
          </div>

          <div className="flex items-center gap-3">
            <Button onClick={handleSaveAppearance} disabled={isSaving}>
              Save Appearance
            </Button>
            {savedSection === 'appearance' && (
              <span className="text-sm text-green-600">Saved</span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Social Links Section */}
      <Card>
        <CardHeader>
          <CardTitle>Social Links</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {socialLinks.map((link, index) => {
            const isAtHandle = AT_HANDLE_PLATFORMS.includes(link.platform.toLowerCase())
            return (
              <div key={index} className="flex gap-2 items-center">
                <Input
                  placeholder="Platform (e.g., Twitter)"
                  value={link.platform}
                  onChange={(e) => updateLink(index, 'platform', e.target.value)}
                  className="w-32"
                />
                <span className="text-xs text-muted-foreground font-medium shrink-0 w-6">{isAtHandle ? '@' : 'URL'}</span>
                <Input
                  placeholder={isAtHandle ? 'Your Username' : 'URL'}
                  value={link.url}
                  onChange={(e) => updateLink(index, 'url', e.target.value)}
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeLink(index)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            )
          })}

          <Button type="button" variant="outline" size="sm" onClick={addLink}>
            <Plus className="h-4 w-4 mr-2" />
            Add Link
          </Button>

          <div className="flex items-center gap-3 pt-2">
            <Button onClick={handleSaveLinks} disabled={isSaving}>
              Save Links
            </Button>
            {savedSection === 'links' && (
              <span className="text-sm text-green-600">Saved</span>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
