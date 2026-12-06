import type { Metadata } from 'next'
import { HomeHero } from '@/components/marketing/home-hero'
import { FeatureGrid } from '@/components/marketing/feature-grid'
import { HowItWorks } from '@/components/marketing/how-it-works'
import { SelfHostedSection } from '@/components/marketing/self-hosted-section'
import { StatusNote } from '@/components/marketing/status-note'
import { HomeCta } from '@/components/marketing/home-cta'

const title = 'Astra - open-source creator storefront'
const description =
  'A self-hostable link-in-bio storefront built with Next.js, Supabase and Stripe. Sell digital downloads, collect emails and share links from one page.'

export const metadata: Metadata = {
  // absolute: skip the root layout's "%s | Astra" template
  title: { absolute: title },
  description,
  openGraph: {
    title,
    description,
    siteName: 'Astra',
    type: 'website',
    images: [{ url: '/logo.png', width: 2000, height: 2000, alt: 'Astra' }],
  },
}

export default function MarketingPage() {
  return (
    <>
      <HomeHero />
      <FeatureGrid />
      <HowItWorks />
      <SelfHostedSection />
      <StatusNote />
      <HomeCta />
    </>
  )
}
