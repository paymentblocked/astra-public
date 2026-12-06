'use client'

import { useState, useTransition } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import emailSpellChecker from '@zootools/email-spell-checker'

import { loginSchema } from '@/lib/validations/auth'
import { login } from '@/lib/actions/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/auth/password-input'
import { Loader2, User, Lock } from 'lucide-react'
import { z } from 'zod'

type LoginFormValues = z.infer<typeof loginSchema>

export function LoginForm() {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [emailSuggestion, setEmailSuggestion] = useState<string | null>(null)
  const searchParams = useSearchParams()

  const message = searchParams.get('message')
  const linkError = searchParams.get('error')

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
  })

  const email = watch('email')

  function handleEmailBlur() {
    if (email) {
      const suggestion = emailSpellChecker.run({ email })
      if (suggestion) {
        setEmailSuggestion(suggestion.full)
      } else {
        setEmailSuggestion(null)
      }
    }
  }

  function applySuggestion() {
    if (emailSuggestion) {
      setValue('email', emailSuggestion)
      setEmailSuggestion(null)
    }
  }

  function onSubmit(data: LoginFormValues) {
    setError(null)
    setEmailSuggestion(null)

    startTransition(async () => {
      const formData = new FormData()
      formData.set('email', data.email)
      formData.set('password', data.password)
      formData.set('rememberMe', String(data.rememberMe))

      const result = await login(formData)
      if (result?.error) {
        setError(result.error)
      }
    })
  }

  return (
    <div>
      {message === 'password_updated' && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
          Your password has been updated. Please sign in with your new password.
        </div>
      )}

      {linkError === 'expired_link' && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          This link has expired. <Link href="/forgot-password" className="underline">Request a new one</Link>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        {/* Email input with icon */}
        <div>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              id="email"
              type="email"
              placeholder="Email or Username"
              disabled={isPending}
              className={`pl-10 border-0 border-b border-gray-200 rounded-none focus-visible:ring-0 focus-visible:border-black bg-transparent py-6 text-base ${errors.email ? 'border-red-500' : ''}`}
              {...register('email')}
              onBlur={handleEmailBlur}
            />
          </div>
          {errors.email && (
            <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
          )}
          {emailSuggestion && (
            <p className="text-sm mt-1 text-gray-600">
              Did you mean{' '}
              <button
                type="button"
                onClick={applySuggestion}
                className="text-black underline"
              >
                {emailSuggestion}
              </button>
              ?
            </p>
          )}
        </div>

        {/* Password input with icon */}
        <div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 z-10" />
            <PasswordInput
              id="password"
              placeholder="Password"
              disabled={isPending}
              className={`pl-10 border-0 border-b border-gray-200 rounded-none focus-visible:ring-0 focus-visible:border-black bg-transparent py-6 text-base ${errors.password ? 'border-red-500' : ''}`}
              {...register('password')}
            />
          </div>
          {errors.password && (
            <p className="text-red-500 text-sm mt-1">{errors.password.message}</p>
          )}
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="pt-2">
          <Button
            type="submit"
            className="w-full bg-black hover:bg-gray-800 text-white py-6 text-base font-medium rounded-lg cursor-pointer active:scale-[0.98] transition-all"
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </Button>
        </div>
      </form>

      <div className="mt-4 text-center">
        <Link
          href="/forgot-password"
          className="text-sm text-gray-500 hover:text-black transition-colors"
        >
          Forgot password?
        </Link>
      </div>

      <p className="text-center text-sm text-gray-500 mt-8">
        {"Don't have an account? "}
        <Link href="/signup" className="text-black font-medium hover:underline">
          Sign Up
        </Link>
      </p>
    </div>
  )
}
