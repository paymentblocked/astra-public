'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { accountStepSchema, type AccountStepData } from '@/lib/validations/signup'
import { checkUsernameAvailability, checkEmailAvailability } from '@/lib/actions/signup'
import { useDebounce } from '@/hooks/use-debounce'
import { PhoneInput } from '@/components/signup/phone-input'
import { PasswordInput } from '@/components/auth/password-input'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Check, X, Loader2 } from 'lucide-react'
import { APP_HOST } from '@/lib/site-url'

type Props = {
  onComplete: (data: {
    username: string
    fullName: string
    email: string
    phone: string
    password: string
  }) => void
  initialData?: {
    username: string
    fullName: string
    email: string
    phone: string
    password: string
  }
}

type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken'
type EmailStatus = 'idle' | 'checking' | 'available' | 'taken'

export function StepAccount({ onComplete, initialData }: Props) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isValid },
  } = useForm<AccountStepData>({
    resolver: zodResolver(accountStepSchema),
    mode: 'onChange',
    defaultValues: initialData || {
      username: '',
      fullName: '',
      email: '',
      phone: '',
      password: '',
    },
  })

  const username = watch('username')
  const email = watch('email')
  const phone = watch('phone')
  const debouncedUsername = useDebounce(username, 400)
  const debouncedEmail = useDebounce(email, 400)

  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle')
  const [usernameSuggestions, setUsernameSuggestions] = useState<string[]>([])
  const [emailStatus, setEmailStatus] = useState<EmailStatus>('idle')

  // Check username availability when debounced value changes
  useEffect(() => {
    const trimmed = debouncedUsername?.trim().toLowerCase()

    // Only check if format is valid and at least 3 chars
    if (!trimmed || trimmed.length < 3 || !/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
      if (usernameStatus !== 'idle') setUsernameStatus('idle')
      return
    }

    let cancelled = false
    setUsernameStatus('checking')
    setUsernameSuggestions([])

    checkUsernameAvailability(trimmed).then((available) => {
      if (!cancelled) {
        setUsernameStatus(available ? 'available' : 'taken')

        // Generate suggestions if taken
        if (!available) {
          const suggestions = [
            `${trimmed}${Math.floor(Math.random() * 90 + 10)}`,
            `${trimmed}${Math.floor(Math.random() * 90 + 10)}`,
            `${trimmed}${Math.floor(Math.random() * 90 + 10)}`,
          ]
          setUsernameSuggestions(suggestions)
        }
      }
    })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedUsername])

  // Check email availability when debounced value changes
  useEffect(() => {
    const trimmed = debouncedEmail?.trim().toLowerCase()

    // Only check if email contains @ (basic format check)
    if (!trimmed || !trimmed.includes('@')) {
      if (emailStatus !== 'idle') setEmailStatus('idle')
      return
    }

    let cancelled = false
    setEmailStatus('checking')

    checkEmailAvailability(trimmed).then((available) => {
      if (!cancelled) {
        setEmailStatus(available ? 'available' : 'taken')
      }
    })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedEmail])

  function onSubmit(data: AccountStepData) {
    onComplete({
      username: data.username.toLowerCase(),
      fullName: data.fullName,
      email: data.email,
      phone: data.phone,
      password: data.password,
    })
  }

  const isFormReady = isValid && usernameStatus === 'available' && emailStatus === 'available'

  return (
    <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6">
      {/* Step header */}
      <div className="text-center mb-4">
        <h2 className="text-xl font-bold mb-0.5">Create your account</h2>
        <p className="text-muted-foreground">
          Get started with your creator storefront
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        {/* Username field */}
        <div className="space-y-1.5">
          <Label htmlFor="username">Username</Label>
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
              {usernameStatus === 'taken' && <X className="size-4 text-destructive" />}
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
            <div className="space-y-2">
              <p className="text-sm text-destructive">Username is already taken</p>
              {usernameSuggestions.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Suggestions:</p>
                  <div className="flex flex-wrap gap-2">
                    {usernameSuggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => setValue('username', suggestion, { shouldValidate: true })}
                        className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-900 hover:bg-gray-200 transition-colors"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Validation errors */}
          {errors.username && (
            <p className="text-sm text-destructive">{errors.username.message}</p>
          )}
        </div>

        {/* Full name field */}
        <div className="space-y-1.5">
          <Label htmlFor="fullName">Full Name</Label>
          <Input
            id="fullName"
            placeholder="Your name"
            autoComplete="name"
            {...register('fullName')}
          />
          {errors.fullName && (
            <p className="text-sm text-destructive">{errors.fullName.message}</p>
          )}
        </div>

        {/* Email field */}
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <div className="relative">
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              {...register('email')}
            />
            {/* Status indicator */}
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              {emailStatus === 'checking' && (
                <Loader2 className="size-4 animate-spin text-muted-foreground" />
              )}
              {emailStatus === 'available' && (
                <Check className="size-4 text-green-500" />
              )}
              {emailStatus === 'taken' && <X className="size-4 text-destructive" />}
            </div>
          </div>

          {/* Availability message */}
          {emailStatus === 'available' && (
            <p className="text-sm text-green-600">Email is available</p>
          )}
          {emailStatus === 'taken' && (
            <p className="text-sm text-destructive">Email already registered</p>
          )}

          {/* Validation errors */}
          {errors.email && (
            <p className="text-sm text-destructive">{errors.email.message}</p>
          )}
        </div>

        {/* Phone field */}
        <div className="space-y-1.5">
          <Label htmlFor="phone">Phone Number</Label>
          <PhoneInput
            value={phone}
            onChange={(value) => setValue('phone', value, { shouldValidate: true })}
            error={errors.phone?.message}
          />
        </div>

        {/* Password field */}
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <PasswordInput
            id="password"
            placeholder="••••••••"
            autoComplete="new-password"
            {...register('password')}
          />
          <p className="text-xs text-muted-foreground">
            Must be 8+ characters with a number
          </p>
          {errors.password && (
            <p className="text-sm text-destructive">{errors.password.message}</p>
          )}
        </div>

        {/* Continue button */}
        <Button
          type="submit"
          className="w-full mt-4 bg-black hover:bg-gray-800"
          disabled={!isFormReady}
        >
          Continue
        </Button>
      </form>
    </div>
  )
}
