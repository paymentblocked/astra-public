'use server'

import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import {
  loginSchema,
  signupSchema,
  forgotPasswordSchema,
  resetPasswordSchema
} from '@/lib/validations/auth'
import { rateLimit, resetRateLimit } from '@/lib/rate-limit'
import { getLocationFromHeaders } from '@/lib/geolocation'

export type AuthResult = {
  error?: string
  success?: boolean
  lockedUntil?: number
}

export async function login(formData: FormData): Promise<AuthResult> {
  const supabase = await createClient()

  const result = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    rememberMe: formData.get('rememberMe') === 'true',
  })

  if (!result.success) {
    return { error: 'Invalid form data' }
  }

  const { email, password } = result.data

  // Rate limit by email (5 attempts per 15 minutes)
  const rateLimitResult = rateLimit(`login:${email.toLowerCase()}`, 5, 15 * 60 * 1000)
  if (!rateLimitResult.success) {
    return {
      error: 'Too many login attempts. Please try again later or reset your password.',
      lockedUntil: rateLimitResult.resetAt,
    }
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    // Generic error to prevent email enumeration
    return { error: 'Invalid email or password' }
  }

  // Clear rate limit on successful login
  resetRateLimit(`login:${email.toLowerCase()}`)

  // Capture session information for login_sessions table
  if (data.session && data.user) {
    const headersList = await headers()
    const ip = headersList.get('x-forwarded-for')?.split(',')[0].trim() ||
               headersList.get('x-real-ip') ||
               'unknown'
    const userAgent = headersList.get('user-agent') || 'unknown'

    // Get geo-location from Vercel headers (free, unlimited, instant)
    const location = getLocationFromHeaders(headersList)

    // Insert session record using admin client
    await supabaseAdmin.from('login_sessions').insert({
      user_id: data.user.id,
      session_id: data.session.access_token,
      ip_address: ip,
      user_agent: userAgent,
      city: location.city,
      state: location.state,
      country: location.country,
    })
  }

  // Send the user to the dashboard; the setup checklist is shown on the Home page
  redirect('/dashboard')
}

export async function signup(formData: FormData): Promise<AuthResult> {
  const supabase = await createClient()
  const headersList = await headers()
  const origin = headersList.get('origin') || ''

  const result = signupSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
    agreeToTerms: formData.get('agreeToTerms') === 'true',
  })

  if (!result.success) {
    const firstError = result.error.issues[0]
    return { error: firstError?.message || 'Invalid form data' }
  }

  const { email, password } = result.data

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // No email verification gate
      // User goes straight to onboarding
      emailRedirectTo: `${origin}/auth/confirm?next=/onboarding`,
    },
  })

  if (error) {
    // Handle specific errors while avoiding enumeration
    console.error('[signup] Supabase error:', error.message, error.status)
    if (error.message.includes('already registered')) {
      return { error: 'An account with this email already exists' }
    }
    return { error: 'Something went wrong. Please try again.' }
  }

  // Create profile row in public.users table
  if (data.user) {
    const username = email.split('@')[0].replace(/[^a-zA-Z0-9_-]/g, '') + '-' + Date.now().toString(36)
    await supabaseAdmin.from('users').upsert({
      id: data.user.id,
      email,
      username,
      subscription_status: 'PENDING',
    }, { onConflict: 'id' })

    // Capture session information for login_sessions table
    if (data.session) {
      const ip = headersList.get('x-forwarded-for')?.split(',')[0].trim() ||
                 headersList.get('x-real-ip') ||
                 'unknown'
      const userAgent = headersList.get('user-agent') || 'unknown'

      // Get geo-location from Vercel headers (free, unlimited, instant)
      const location = getLocationFromHeaders(headersList)

      // Insert session record using admin client
      await supabaseAdmin.from('login_sessions').insert({
        user_id: data.user.id,
        session_id: data.session.access_token,
        ip_address: ip,
        user_agent: userAgent,
        city: location.city,
        state: location.state,
        country: location.country,
      })
    }
  }

  // Straight to onboarding wizard (no welcome page, no email verification gate)
  redirect('/onboarding')
}

export async function logout(): Promise<void> {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}

export async function forgotPassword(formData: FormData): Promise<AuthResult> {
  const supabase = await createClient()
  const headersList = await headers()
  const origin = headersList.get('origin') || ''

  const result = forgotPasswordSchema.safeParse({
    email: formData.get('email'),
  })

  if (!result.success) {
    return { error: 'Please enter a valid email address' }
  }

  const { email } = result.data

  // Always show success to prevent email enumeration
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/confirm?next=/reset-password`,
  })

  return { success: true }
}

export async function resetPassword(formData: FormData): Promise<AuthResult> {
  const supabase = await createClient()

  const result = resetPasswordSchema.safeParse({
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
  })

  if (!result.success) {
    const firstError = result.error.issues[0]
    return { error: firstError?.message || 'Invalid form data' }
  }

  const { password } = result.data

  const { error } = await supabase.auth.updateUser({
    password,
  })

  if (error) {
    return { error: 'Something went wrong. Please try again.' }
  }

  // Redirect to login with success message
  redirect('/login?message=password_updated')
}
