'use client'

import { useState, useTransition } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { resetPasswordSchema } from '@/lib/validations/auth'
import { resetPassword } from '@/lib/actions/auth'
import { Button } from '@/components/ui/button'
import { PasswordInput } from '@/components/auth/password-input'
import { PasswordStrength } from '@/components/auth/password-strength'
import { Loader2, Lock } from 'lucide-react'
import { z } from 'zod'

type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>

export function ResetPasswordForm() {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  })

  const password = watch('password')

  function onSubmit(data: ResetPasswordFormValues) {
    setError(null)

    startTransition(async () => {
      const formData = new FormData()
      formData.set('password', data.password)
      formData.set('confirmPassword', data.confirmPassword)

      const result = await resetPassword(formData)
      if (result?.error) {
        setError(result.error)
      }
      // On success, resetPassword action redirects to /login?message=password_updated
    })
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold text-center mb-2">Set new password</h2>
      <p className="text-gray-500 text-center mb-6">
        Your new password must be at least 8 characters
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        <div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 z-10" />
            <PasswordInput
              id="password"
              placeholder="New password"
              disabled={isPending}
              className={`pl-10 border-0 border-b border-gray-200 rounded-none focus-visible:ring-0 focus-visible:border-black bg-transparent py-6 text-base ${errors.password ? 'border-red-500' : ''}`}
              {...register('password')}
            />
          </div>
          {errors.password && (
            <p className="text-red-500 text-sm mt-1">{errors.password.message}</p>
          )}
          <PasswordStrength password={password} />
        </div>

        <div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 z-10" />
            <PasswordInput
              id="confirmPassword"
              placeholder="Confirm new password"
              disabled={isPending}
              className={`pl-10 border-0 border-b border-gray-200 rounded-none focus-visible:ring-0 focus-visible:border-black bg-transparent py-6 text-base ${errors.confirmPassword ? 'border-red-500' : ''}`}
              {...register('confirmPassword')}
            />
          </div>
          {errors.confirmPassword && (
            <p className="text-red-500 text-sm mt-1">{errors.confirmPassword.message}</p>
          )}
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="pt-2">
        <Button type="submit" className="w-full bg-black hover:bg-gray-800 text-white py-6 text-base font-medium rounded-lg cursor-pointer active:scale-[0.98] transition-all" disabled={isPending}>
          {isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Updating...
            </>
          ) : (
            'Update password'
          )}
        </Button>
        </div>
      </form>
    </div>
  )
}
