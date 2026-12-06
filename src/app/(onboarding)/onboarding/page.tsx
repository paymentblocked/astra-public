import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { OnboardingWizard } from '@/components/onboarding/onboarding-wizard'

export default async function OnboardingPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('users')
    .select('onboarding_step, onboarding_completed_at, username, display_name, avatar_url')
    .eq('id', user.id)
    .single()

  // Already completed onboarding - go to dashboard
  if (profile?.onboarding_completed_at) {
    redirect('/dashboard')
  }

  const initialStep = profile?.onboarding_step ?? 0

  return (
    <OnboardingWizard
      initialStep={initialStep}
      userId={user.id}
      userEmail={user.email ?? ''}
      initialProfileData={
        profile
          ? {
              username: profile.username ?? undefined,
              displayName: profile.display_name ?? undefined,
              avatarUrl: profile.avatar_url ?? undefined,
            }
          : undefined
      }
    />
  )
}
