export type WizardScreen = 'welcome' | 'profile' | 'social' | 'product' | 'success'

export const STEP_ORDER: WizardScreen[] = [
  'welcome',
  'profile',
  'social',
  'product',
  'success',
]

/**
 * Data passed between onboarding steps.
 * Each step populates its relevant fields and passes forward.
 */
export type OnboardingStepData = {
  // Profile step
  username?: string
  displayName?: string
  avatarUrl?: string
  // Social step
  socialLinks?: { platform: string; url: string }[]
  // Product step
  productId?: string
}

/**
 * Maps the DB onboarding_step (1-4) to the wizard screen.
 *
 * DB steps:
 *   1 = profile not yet completed -> show profile screen
 *   2 = profile done, social not yet completed -> show social screen
 *   3 = payouts (auto-skipped) -> show product screen
 *   4 = product not yet completed -> show product screen
 *
 * If onboarding_completed_at is set, the user shouldn't be here at all.
 */
export function mapStepToScreen(dbStep: number): WizardScreen {
  switch (dbStep) {
    case 1:
      return 'profile'
    case 2:
      return 'social'
    case 3:
    case 4:
      return 'product'
    default:
      return 'welcome'
  }
}
