import { z } from 'zod'
import { isReservedUsername, RESERVED_USERNAME_MESSAGE } from '@/lib/reserved-usernames'

export const profileStepSchema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be at most 30 characters')
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      'Only letters, numbers, hyphens, and underscores'
    )
    .refine((value) => !isReservedUsername(value), RESERVED_USERNAME_MESSAGE),
  displayName: z
    .string()
    .min(1, 'Display name is required')
    .max(50, 'Display name must be at most 50 characters'),
  avatarUrl: z.string().url('Please upload a profile photo'),
})

export type ProfileStepData = z.infer<typeof profileStepSchema>

export const socialLinksStepSchema = z.object({
  links: z
    .array(
      z.object({
        platform: z.string(),
        url: z.string().url('Please enter a valid URL'),
      })
    )
    .optional(),
})

export type SocialLinksStepData = z.infer<typeof socialLinksStepSchema>
