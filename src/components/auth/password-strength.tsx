'use client'

import { cn } from '@/lib/utils'

interface PasswordStrengthProps {
  password: string
}

function getStrength(password: string): {
  score: number
  label: string
  color: string
} {
  if (!password) return { score: 0, label: '', color: '' }

  let score = 0

  // Length checks
  if (password.length >= 8) score += 1
  if (password.length >= 12) score += 1

  // Character variety
  if (/[a-z]/.test(password)) score += 1
  if (/[A-Z]/.test(password)) score += 1
  if (/[0-9]/.test(password)) score += 1
  if (/[^a-zA-Z0-9]/.test(password)) score += 1

  // Normalize to 0-3 scale
  const normalized = Math.min(Math.floor(score / 2), 3)

  const levels = [
    { label: 'Weak', color: 'bg-red-500' },
    { label: 'Fair', color: 'bg-orange-500' },
    { label: 'Good', color: 'bg-yellow-500' },
    { label: 'Strong', color: 'bg-green-500' },
  ]

  return {
    score: normalized,
    label: levels[normalized].label,
    color: levels[normalized].color,
  }
}

export function PasswordStrength({ password }: PasswordStrengthProps) {
  const { score, label, color } = getStrength(password)

  if (!password) return null

  return (
    <div className="mt-2">
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className={cn(
              'h-1 flex-1 rounded-full transition-colors',
              index <= score ? color : 'bg-gray-200'
            )}
          />
        ))}
      </div>
      <p className="text-xs text-gray-500 mt-1">{label}</p>
    </div>
  )
}
