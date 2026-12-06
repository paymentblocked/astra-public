import type { Metadata } from 'next'
import { PageBand } from '@/components/marketing/page-band'
import { PlaceholderNotice } from '@/components/marketing/placeholder-notice'

export const metadata: Metadata = {
  title: 'Terms of Service',
  description:
    'Placeholder page. Astra does not ship legal documents; whoever hosts it supplies their own terms.',
}

export default function TermsPage() {
  return (
    <>
      <PageBand title="Terms of Service" />
      <PlaceholderNotice>
        This is a placeholder. Astra is open-source software and does not ship
        legal documents. If you host Astra for other people, replace this page
        with your own terms before accepting real users.
      </PlaceholderNotice>
    </>
  )
}
