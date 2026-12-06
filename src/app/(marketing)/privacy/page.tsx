import type { Metadata } from 'next'
import { PageBand } from '@/components/marketing/page-band'
import { PlaceholderNotice } from '@/components/marketing/placeholder-notice'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'Placeholder page. Astra does not ship legal documents; whoever hosts it supplies their own privacy policy.',
}

export default function PrivacyPage() {
  return (
    <>
      <PageBand title="Privacy Policy" />
      <PlaceholderNotice>
        This is a placeholder. Astra is open-source software and does not ship
        legal documents. If you host Astra for other people, replace this page
        with your own privacy policy before accepting real users.
      </PlaceholderNotice>
    </>
  )
}
