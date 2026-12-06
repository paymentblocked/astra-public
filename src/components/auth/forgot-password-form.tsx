'use client'

import { useState, useTransition } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import emailSpellChecker from '@zootools/email-spell-checker'

import { forgotPasswordSchema } from '@/lib/validations/auth'
import { forgotPassword } from '@/lib/actions/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2, ArrowLeft, Mail } from 'lucide-react'
import { z } from 'zod'

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>

export function ForgotPasswordForm() {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [emailSuggestion, setEmailSuggestion] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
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

  function onSubmit(data: ForgotPasswordFormValues) {
    setError(null)
    setEmailSuggestion(null)

    startTransition(async () => {
      const formData = new FormData()
      formData.set('email', data.email)

      const result = await forgotPassword(formData)
      if (result?.error) {
        setError(result.error)
      } else if (result?.success) {
        setSuccess(true)
      }
    })
  }

  if (success) {
    return (
      <div className="text-center">
        <div className="mx-auto w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-4">
          <Mail className="h-6 w-6 text-black" />
        </div>
        <h2 className="text-2xl font-semibold mb-2">Check your email</h2>
        <p className="text-gray-500 mb-6">
          We&apos;ve sent a password reset link to <strong>{email}</strong>
        </p>
        <p className="text-sm text-gray-400 mb-6">
          The link will expire in 24 hours.
        </p>
        <Link href="/login">
          <Button variant="outline" className="w-full">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to sign in
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold text-center mb-2">Forgot password?</h2>
      <p className="text-gray-500 text-center mb-6">
        Enter your email and we&apos;ll send you a reset link
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        <div>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              id="email"
              type="email"
              placeholder="Email"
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

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <Button type="submit" className="w-full bg-black hover:bg-gray-800 text-white py-6 text-base font-medium rounded-lg cursor-pointer active:scale-[0.98] transition-all" disabled={isPending}>
          {isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Sending...
            </>
          ) : (
            'Send reset link'
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-gray-500 mt-6">
        <Link href="/login" className="text-black hover:underline">
          <ArrowLeft className="inline h-4 w-4 mr-1" />
          Back to sign in
        </Link>
      </p>
    </div>
  )
}
