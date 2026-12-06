'use client'

import { useState } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import {
  saveSocialLinksStep,
  skipSocialLinksStep,
} from '@/lib/actions/onboarding'
import { SOCIAL_PLATFORMS } from '@/lib/social-platforms'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Twitter,
  Instagram,
  Youtube,
  Music2,
  Linkedin,
  Github,
  Globe,
  Loader2,
} from 'lucide-react'

const ICON_MAP: Record<string, React.ElementType> = {
  Twitter,
  Instagram,
  Youtube,
  Music2,
  Linkedin,
  Github,
  Globe,
}

// Platforms that use @ handles
const AT_HANDLE_PLATFORMS = ['instagram', 'tiktok', 'twitter']

type Props = {
  onComplete: () => void
  onSkip: () => void
  userId: string
  initialLinks?: { platform: string; url: string }[]
}

type FormValues = {
  links: { platform: string; url: string }[]
}

export function StepSocialLinks({
  onComplete,
  onSkip,
  initialLinks,
}: Props) {
  const [isSaving, setIsSaving] = useState(false)
  const [isSkipping, setIsSkipping] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  // Build default values from SOCIAL_PLATFORMS, pre-filling from initialLinks
  const defaultLinks = SOCIAL_PLATFORMS.map((p) => {
    const existing = initialLinks?.find((l) => l.platform === p.id)
    return { platform: p.id, url: existing?.url ?? '' }
  })

  const { register, control, handleSubmit } = useForm<FormValues>({
    defaultValues: { links: defaultLinks },
  })

  const { fields } = useFieldArray({ control, name: 'links' })

  async function onSubmit(data: FormValues) {
    setIsSaving(true)
    setSaveError(null)

    // Only send links that have a non-empty URL
    const nonEmpty = data.links.filter((l) => l.url.trim() !== '')

    // Basic URL validation for non-empty links
    for (const link of nonEmpty) {
      try {
        new URL(link.url.trim())
      } catch {
        setSaveError('Please enter valid URLs for all filled-in links')
        setIsSaving(false)
        return
      }
    }

    const result = await saveSocialLinksStep(nonEmpty)

    if (result.error) {
      setSaveError(result.error)
      setIsSaving(false)
      return
    }

    onComplete()
  }

  async function handleSkip() {
    setIsSkipping(true)
    setSaveError(null)

    const result = await skipSocialLinksStep()

    if (result.error) {
      setSaveError(result.error)
      setIsSkipping(false)
      return
    }

    onSkip()
  }

  const isLoading = isSaving || isSkipping

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 sm:p-8">
      {/* Step header */}
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold mb-1">Add your social links</h2>
        <p className="text-muted-foreground">
          Help your audience find you across the web
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {fields.map((field, index) => {
          const platform = SOCIAL_PLATFORMS.find(
            (p) => p.id === field.platform
          )
          if (!platform) return null

          const Icon = ICON_MAP[platform.icon]

          const isAtHandle = AT_HANDLE_PLATFORMS.includes(platform.id)

          return (
            <div key={field.id} className="space-y-1.5">
              <Label htmlFor={`link-${platform.id}`} className="mb-1.5 flex items-center gap-2">
                {Icon && <Icon className="size-4 text-muted-foreground" />}
                {platform.label}
                <span className="text-xs text-muted-foreground font-normal">{isAtHandle ? '@' : 'URL'}</span>
              </Label>
              <Input
                id={`link-${platform.id}`}
                placeholder={isAtHandle ? 'Your Username' : platform.placeholder}
                autoComplete="off"
                {...register(`links.${index}.url`)}
              />
            </div>
          )
        })}

        {/* Error */}
        {saveError && (
          <p className="text-sm text-destructive text-center">{saveError}</p>
        )}

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <Button
            type="button"
            variant="ghost"
            size="lg"
            className="flex-1"
            onClick={handleSkip}
            disabled={isLoading}
          >
            {isSkipping ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Skipping...
              </>
            ) : (
              'Skip'
            )}
          </Button>
          <Button
            type="submit"
            size="lg"
            className="flex-1 bg-black hover:bg-gray-800"
            disabled={isLoading}
          >
            {isSaving ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving...
              </>
            ) : (
              'Continue'
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
