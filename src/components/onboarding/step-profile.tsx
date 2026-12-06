'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { profileStepSchema, type ProfileStepData } from '@/lib/validations/onboarding'
import { checkUsernameAvailability, saveProfileStep } from '@/lib/actions/onboarding'
import { uploadAvatar } from '@/lib/storage'
import { useDebounce } from '@/hooks/use-debounce'
import { AvatarCropDialog } from '@/components/onboarding/avatar-crop-dialog'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Camera, Check, X, Loader2 } from 'lucide-react'
import { APP_HOST } from '@/lib/site-url'

type Props = {
  onComplete: (data?: { username: string; displayName: string; avatarUrl: string }) => void
  userId: string
  initialData?: {
    username?: string
    displayName?: string
    avatarUrl?: string
  }
}

type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken'

export function StepProfile({ onComplete, userId, initialData }: Props) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isValid },
  } = useForm<ProfileStepData>({
    resolver: zodResolver(profileStepSchema),
    mode: 'onChange',
    defaultValues: {
      username: initialData?.username ?? '',
      displayName: initialData?.displayName ?? '',
      avatarUrl: initialData?.avatarUrl ?? '',
    },
  })

  const username = watch('username')
  const avatarUrl = watch('avatarUrl')
  const debouncedUsername = useDebounce(username, 400)

  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>(
    initialData?.username ? 'available' : 'idle'
  )
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  // Avatar upload state
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [cropDialogOpen, setCropDialogOpen] = useState(false)
  const [rawImageSrc, setRawImageSrc] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Check username availability when debounced value changes
  useEffect(() => {
    const trimmed = debouncedUsername?.trim().toLowerCase()

    // Only check if format is valid and at least 3 chars
    if (!trimmed || trimmed.length < 3 || !/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
      if (usernameStatus !== 'idle') setUsernameStatus('idle')
      return
    }

    // Skip check if it's the same as initial (returning user)
    if (initialData?.username && trimmed === initialData.username.toLowerCase()) {
      setUsernameStatus('available')
      return
    }

    let cancelled = false
    setUsernameStatus('checking')

    checkUsernameAvailability(trimmed).then((available) => {
      if (!cancelled) {
        setUsernameStatus(available ? 'available' : 'taken')
      }
    })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- usernameStatus intentionally excluded to prevent infinite loop
  }, [debouncedUsername, initialData?.username])

  // Handle file selection for avatar
  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      const objectUrl = URL.createObjectURL(file)
      setRawImageSrc(objectUrl)
      setCropDialogOpen(true)

      // Reset input so selecting the same file triggers onChange again
      e.target.value = ''
    },
    []
  )

  // Handle cropped image upload
  const handleCropComplete = useCallback(
    async (blob: Blob) => {
      setCropDialogOpen(false)
      setIsUploadingAvatar(true)

      try {
        const publicUrl = await uploadAvatar(userId, blob)
        setValue('avatarUrl', publicUrl, { shouldValidate: true })
      } catch (err) {
        console.error('[StepProfile] Avatar upload error:', err)
      } finally {
        setIsUploadingAvatar(false)
        // Clean up object URL
        if (rawImageSrc) {
          URL.revokeObjectURL(rawImageSrc)
          setRawImageSrc(null)
        }
      }
    },
    [userId, setValue, rawImageSrc]
  )

  // Submit handler
  async function onSubmit(data: ProfileStepData) {
    setIsSaving(true)
    setSaveError(null)

    const result = await saveProfileStep({
      username: data.username.toLowerCase(),
      displayName: data.displayName,
      avatarUrl: data.avatarUrl,
    })

    if (result.error) {
      setSaveError(result.error)
      setIsSaving(false)
      // If username was taken between check and save, update status
      if (result.error.includes('taken')) {
        setUsernameStatus('taken')
      }
      return
    }

    onComplete({
      username: data.username.toLowerCase(),
      displayName: data.displayName,
      avatarUrl: data.avatarUrl,
    })
  }

  const isFormReady =
    isValid && usernameStatus === 'available' && !!avatarUrl && !isUploadingAvatar

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 sm:p-8">
      {/* Step header */}
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold mb-1">Set up your profile</h2>
        <p className="text-muted-foreground">
          Choose a username and photo that represents you
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Avatar upload - centered */}
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="relative group cursor-pointer"
            disabled={isUploadingAvatar}
          >
            {isUploadingAvatar ? (
              <Skeleton className="w-24 h-24 rounded-full" />
            ) : (
              <Avatar className="w-24 h-24">
                {avatarUrl ? (
                  <AvatarImage src={avatarUrl} alt="Profile photo" />
                ) : null}
                <AvatarFallback className="bg-gray-50 text-gray-400">
                  <Camera className="size-8" />
                </AvatarFallback>
              </Avatar>
            )}
            {/* Hover overlay */}
            {!isUploadingAvatar && (
              <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Camera className="size-6 text-white" />
              </div>
            )}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileSelect}
          />
          <span className="text-sm text-muted-foreground">
            {avatarUrl ? 'Click to change photo' : 'Upload a profile photo'}
          </span>
          {errors.avatarUrl && (
            <p className="text-sm text-destructive">{errors.avatarUrl.message}</p>
          )}
        </div>

        {/* Username field */}
        <div className="space-y-1.5">
          <Label htmlFor="username" className="mb-1.5">
            Username
          </Label>
          <div className="relative">
            <Input
              id="username"
              placeholder="yourname"
              autoComplete="off"
              {...register('username')}
            />
            {/* Status indicator */}
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              {usernameStatus === 'checking' && (
                <Loader2 className="size-4 animate-spin text-muted-foreground" />
              )}
              {usernameStatus === 'available' && (
                <Check className="size-4 text-green-500" />
              )}
              {usernameStatus === 'taken' && (
                <X className="size-4 text-destructive" />
              )}
            </div>
          </div>

          {/* URL preview */}
          {username && username.length >= 1 && (
            <p className="text-sm text-muted-foreground">
              {APP_HOST}/
              <span className="font-medium text-foreground">
                {username.toLowerCase()}
              </span>
            </p>
          )}

          {/* Availability message */}
          {usernameStatus === 'available' && (
            <p className="text-sm text-green-600">Username is available</p>
          )}
          {usernameStatus === 'taken' && (
            <p className="text-sm text-destructive">Username is already taken</p>
          )}

          {/* Validation errors */}
          {errors.username && (
            <p className="text-sm text-destructive">{errors.username.message}</p>
          )}
        </div>

        {/* Display name field */}
        <div className="space-y-1.5">
          <Label htmlFor="displayName" className="mb-1.5">
            Display Name
          </Label>
          <Input
            id="displayName"
            placeholder="Your name"
            autoComplete="off"
            {...register('displayName')}
          />
          {errors.displayName && (
            <p className="text-sm text-destructive">
              {errors.displayName.message}
            </p>
          )}
        </div>

        {/* Save error */}
        {saveError && (
          <p className="text-sm text-destructive text-center">{saveError}</p>
        )}

        {/* Continue button */}
        <Button
          type="submit"
          size="lg"
          className="w-full bg-black hover:bg-gray-800"
          disabled={!isFormReady || isSaving}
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
      </form>

      {/* Avatar crop dialog */}
      {rawImageSrc && (
        <AvatarCropDialog
          imageSrc={rawImageSrc}
          open={cropDialogOpen}
          onClose={() => {
            setCropDialogOpen(false)
            if (rawImageSrc) {
              URL.revokeObjectURL(rawImageSrc)
              setRawImageSrc(null)
            }
          }}
          onCropComplete={handleCropComplete}
        />
      )}
    </div>
  )
}
