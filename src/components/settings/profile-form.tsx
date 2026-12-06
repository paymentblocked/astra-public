'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useDebounce } from '@/hooks/use-debounce'
import { AvatarCropDialog } from '@/components/onboarding/avatar-crop-dialog'
import { uploadAvatar } from '@/lib/storage'
import {
  updateProfile,
  checkUsernameAvailable,
  updateEmail,
  changePassword,
} from '@/lib/actions/profile'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Camera, Check, X, Loader2, Eye, EyeOff } from 'lucide-react'
import { APP_HOST } from '@/lib/site-url'

type ProfileFormProps = {
  userId: string
  initialData: {
    display_name: string
    username: string
    avatar_url: string
    email: string
    phone: string
  }
}

type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken'

// ─────────────────────────────────────────────────────────────────────────────
// Avatar Section
// ─────────────────────────────────────────────────────────────────────────────

function AvatarSection({
  userId,
  initialAvatarUrl,
}: {
  userId: string
  initialAvatarUrl: string
}) {
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl)
  const [isUploading, setIsUploading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cropDialogOpen, setCropDialogOpen] = useState(false)
  const [rawImageSrc, setRawImageSrc] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      const objectUrl = URL.createObjectURL(file)
      setRawImageSrc(objectUrl)
      setCropDialogOpen(true)
      e.target.value = ''
    },
    []
  )

  const handleCropComplete = useCallback(
    async (blob: Blob) => {
      setCropDialogOpen(false)
      setIsUploading(true)
      setError(null)

      try {
        const publicUrl = await uploadAvatar(userId, blob)
        setAvatarUrl(publicUrl)
      } catch {
        setError('Failed to upload avatar')
      } finally {
        setIsUploading(false)
        if (rawImageSrc) {
          URL.revokeObjectURL(rawImageSrc)
          setRawImageSrc(null)
        }
      }
    },
    [userId, rawImageSrc]
  )

  async function handleSave() {
    if (!avatarUrl || avatarUrl === initialAvatarUrl) return

    setIsSaving(true)
    setError(null)
    setSaved(false)

    const result = await updateProfile({ avatar_url: avatarUrl })

    if (result.error) {
      setError(result.error)
    } else {
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    }

    setIsSaving(false)
  }

  const hasChanges = avatarUrl !== initialAvatarUrl

  return (
    <div className="flex items-center gap-6">
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="relative group cursor-pointer"
        disabled={isUploading}
      >
        {isUploading ? (
          <Skeleton className="w-16 h-16 rounded-full" />
        ) : (
          <Avatar className="w-16 h-16">
            {avatarUrl ? (
              <AvatarImage src={avatarUrl} alt="Profile photo" />
            ) : null}
            <AvatarFallback className="bg-gray-50 text-gray-400">
              <Camera className="size-5" />
            </AvatarFallback>
          </Avatar>
        )}
        {!isUploading && (
          <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Camera className="size-4 text-white" />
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
      <div className="flex flex-col gap-1">
        {hasChanges && (
          <Button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            size="sm"
            className="bg-gray-200 text-black hover:bg-gray-300 rounded-lg"
          >
            {isSaving ? (
              <>
                <Loader2 className="size-4 animate-spin mr-1" />
                Saving...
              </>
            ) : (
              'Save Photo'
            )}
          </Button>
        )}
        {saved && <span className="text-sm text-green-600">Saved</span>}
        {error && <span className="text-sm text-destructive">{error}</span>}
      </div>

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

// ─────────────────────────────────────────────────────────────────────────────
// Profile Info Section
// ─────────────────────────────────────────────────────────────────────────────

type ProfileInfoData = {
  display_name: string
  username: string
  email: string
  phone: string
}

function ProfileInfoSection({
  initialDisplayName,
  initialUsername,
  initialEmail,
  initialPhone,
}: {
  initialDisplayName: string
  initialUsername: string
  initialEmail: string
  initialPhone: string
}) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ProfileInfoData>({
    defaultValues: {
      display_name: initialDisplayName,
      username: initialUsername,
      email: initialEmail,
      phone: initialPhone,
    },
  })

  const [isSaving, setIsSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>(
    initialUsername ? 'available' : 'idle'
  )

  const username = watch('username')
  const displayName = watch('display_name')
  const email = watch('email')
  const phone = watch('phone')
  const debouncedUsername = useDebounce(username, 400)

  // Check username availability
  useEffect(() => {
    const trimmed = debouncedUsername?.trim().toLowerCase()

    if (!trimmed || trimmed.length < 3 || !/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
      if (usernameStatus !== 'idle') setUsernameStatus('idle')
      return
    }

    // Skip check if unchanged
    if (trimmed === initialUsername.toLowerCase()) {
      setUsernameStatus('available')
      return
    }

    let cancelled = false
    setUsernameStatus('checking')

    checkUsernameAvailable(trimmed).then((result) => {
      if (!cancelled && result.available !== undefined) {
        setUsernameStatus(result.available ? 'available' : 'taken')
      }
    })

    return () => {
      cancelled = true
    }
  }, [debouncedUsername, initialUsername, usernameStatus])

  async function onSubmit(data: ProfileInfoData) {
    if (usernameStatus === 'taken') return

    setIsSaving(true)
    setSaveError(null)
    setSaved(false)

    // Update profile fields (name, username, phone)
    const result = await updateProfile({
      display_name: data.display_name,
      username: data.username.toLowerCase(),
      phone: data.phone,
    })

    if (result.error) {
      setSaveError(result.error)
      if (result.error.includes('taken')) {
        setUsernameStatus('taken')
      }
      setIsSaving(false)
      return
    }

    // If email changed, trigger email update (sends verification)
    if (data.email !== initialEmail) {
      const emailResult = await updateEmail(data.email)
      if (emailResult.error) {
        setSaveError(emailResult.error)
        setIsSaving(false)
        return
      }
    }

    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    setIsSaving(false)
  }

  const hasChanges =
    displayName !== initialDisplayName ||
    username.toLowerCase() !== initialUsername.toLowerCase() ||
    email !== initialEmail ||
    phone !== initialPhone

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* Row 1: Name + Username */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="display_name" className="text-sm font-medium text-black">
            Name
          </Label>
          <Input
            id="display_name"
            placeholder="Your Name"
            className="border-gray-200"
            {...register('display_name', {
              required: 'Display name is required',
              minLength: { value: 1, message: 'Display name is required' },
            })}
          />
          {errors.display_name && (
            <p className="text-sm text-destructive">
              {errors.display_name.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="username" className="text-sm font-medium text-black">
            Username
          </Label>
          <div className="relative">
            <Input
              id="username"
              placeholder="yourname"
              className="border-gray-200"
              {...register('username', {
                required: 'Username is required',
                minLength: { value: 3, message: 'At least 3 characters' },
                pattern: {
                  value: /^[a-zA-Z0-9_-]+$/,
                  message: 'Only letters, numbers, _ and -',
                },
              })}
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              {usernameStatus === 'checking' && (
                <Loader2 className="size-4 animate-spin text-gray-400" />
              )}
              {usernameStatus === 'available' && (
                <Check className="size-4 text-green-500" />
              )}
              {usernameStatus === 'taken' && (
                <X className="size-4 text-destructive" />
              )}
            </div>
          </div>

          {username && username.length >= 1 && (
            <p className="text-sm text-gray-400">
              {APP_HOST}/
              <span className="font-medium text-black">
                {username.toLowerCase()}
              </span>
            </p>
          )}

          {usernameStatus === 'available' &&
            username.toLowerCase() !== initialUsername.toLowerCase() && (
              <p className="text-sm text-green-600">Username is available</p>
            )}
          {usernameStatus === 'taken' && (
            <p className="text-sm text-destructive">
              Username is already taken
            </p>
          )}
          {errors.username && (
            <p className="text-sm text-destructive">
              {errors.username.message}
            </p>
          )}
        </div>
      </div>

      {/* Row 2: Email + Phone Number */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-sm font-medium text-black">
            Email
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            className="border-gray-200"
            {...register('email', {
              required: 'Email is required',
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: 'Enter a valid email',
              },
            })}
          />
          {errors.email && (
            <p className="text-sm text-destructive">
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="phone" className="text-sm font-medium text-black">
            Phone Number
          </Label>
          <Input
            id="phone"
            type="tel"
            placeholder="+1 (555) 000-0000"
            className="border-gray-200"
            {...register('phone')}
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button
          type="submit"
          disabled={!hasChanges || isSaving || usernameStatus === 'taken'}
          size="sm"
          className="bg-gray-200 text-black hover:bg-gray-300 rounded-lg"
        >
          {isSaving ? (
            <>
              <Loader2 className="size-4 animate-spin mr-1" />
              Saving...
            </>
          ) : (
            'Update'
          )}
        </Button>
        {saved && <span className="text-sm text-green-600">Saved</span>}
        {saveError && (
          <span className="text-sm text-destructive">{saveError}</span>
        )}
      </div>
    </form>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Password Section
// ─────────────────────────────────────────────────────────────────────────────

type PasswordData = {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

function PasswordSection() {
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<PasswordData>({
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  })

  const [isSaving, setIsSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const newPassword = watch('newPassword')

  async function onSubmit(data: PasswordData) {
    if (data.newPassword !== data.confirmPassword) return

    setIsSaving(true)
    setSaveError(null)
    setSaved(false)

    const result = await changePassword({
      currentPassword: data.currentPassword,
      newPassword: data.newPassword,
    })

    if (result.error) {
      setSaveError(result.error)
    } else {
      setSaved(true)
      reset()
      setTimeout(() => setSaved(false), 2000)
    }

    setIsSaving(false)
  }

  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="currentPassword" className="text-sm font-medium text-black">
          Current Password
        </Label>
        <div className="relative max-w-md">
          <Input
            id="currentPassword"
            type={showCurrent ? 'text' : 'password'}
            className="border-gray-200 pr-10"
            {...register('currentPassword', {
              required: 'Current password is required',
            })}
          />
          <button
            type="button"
            onClick={() => setShowCurrent(!showCurrent)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            {showCurrent ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        {errors.currentPassword && (
          <p className="text-sm text-destructive">
            {errors.currentPassword.message}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="newPassword" className="text-sm font-medium text-black">
            New Password
          </Label>
          <div className="relative">
            <Input
              id="newPassword"
              type={showNew ? 'text' : 'password'}
              className="border-gray-200 pr-10"
              {...register('newPassword', {
                required: 'New password is required',
                minLength: { value: 8, message: 'At least 8 characters' },
              })}
            />
            <button
              type="button"
              onClick={() => setShowNew(!showNew)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showNew ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {errors.newPassword && (
            <p className="text-sm text-destructive">
              {errors.newPassword.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword" className="text-sm font-medium text-black">
            Confirm Password
          </Label>
          <div className="relative">
            <Input
              id="confirmPassword"
              type={showConfirm ? 'text' : 'password'}
              className="border-gray-200 pr-10"
              {...register('confirmPassword', {
                required: 'Please confirm your password',
                validate: (value) =>
                  value === newPassword || 'Passwords do not match',
              })}
            />
            <button
              type="button"
              onClick={() => setShowConfirm(!showConfirm)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="text-sm text-destructive">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button
          type="submit"
          disabled={isSaving}
          size="sm"
          className="bg-gray-200 text-black hover:bg-gray-300 rounded-lg"
        >
          {isSaving ? (
            <>
              <Loader2 className="size-4 animate-spin mr-1" />
              Saving...
            </>
          ) : (
            'Update'
          )}
        </Button>
        {saved && (
          <span className="text-sm text-green-600">Password changed</span>
        )}
        {saveError && (
          <span className="text-sm text-destructive">{saveError}</span>
        )}
      </div>
    </form>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Main ProfileForm
// ─────────────────────────────────────────────────────────────────────────────

export function ProfileForm({ userId, initialData }: ProfileFormProps) {
  return (
    <div className="space-y-8">
      {/* Profile details */}
      <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6 space-y-6">
        <h2 className="text-lg font-bold text-black">Profile details</h2>
        <ProfileInfoSection
          initialDisplayName={initialData.display_name}
          initialUsername={initialData.username}
          initialEmail={initialData.email}
          initialPhone={initialData.phone}
        />
      </div>

      {/* Password Section */}
      <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6 space-y-6">
        <h2 className="text-lg font-bold text-black">Password</h2>
        <PasswordSection />
      </div>
    </div>
  )
}
