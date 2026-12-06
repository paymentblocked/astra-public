import { z } from 'zod'
import { isReservedUsername, RESERVED_USERNAME_MESSAGE } from '@/lib/reserved-usernames'

export const accountStepSchema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be 30 characters or less')
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      'Username can only contain letters, numbers, underscores, and dashes'
    )
    .refine((value) => !isReservedUsername(value), RESERVED_USERNAME_MESSAGE),
  fullName: z
    .string()
    .min(1, 'Full name is required')
    .max(100, 'Full name must be 100 characters or less'),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().min(1, 'Phone number is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/\d/, 'Password must contain at least one number'),
})

export type AccountStepData = z.infer<typeof accountStepSchema>
