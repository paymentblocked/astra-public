import { SignupWizard } from '@/components/signup/signup-wizard'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Sign Up',
  description: 'Create your Astra account and start building your creator storefront',
}

export default function SignupPage() {
  return <SignupWizard />
}
