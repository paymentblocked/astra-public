import type { Metadata } from 'next'
import { PageBand } from '@/components/marketing/page-band'
import { PricingCard } from '@/components/marketing/pricing-card'
import { TRIAL_DAYS } from '@/lib/stripe/config'

const description = `Example monthly and annual plans for a hosted copy of Astra. Both include every feature and start with a ${TRIAL_DAYS}-day trial.`

export const metadata: Metadata = {
  title: 'Pricing',
  description,
  openGraph: {
    title: 'Pricing | Astra',
    description,
    siteName: 'Astra',
    type: 'website',
    images: [{ url: '/logo.png', width: 2000, height: 2000, alt: 'Astra' }],
  },
}

const planFeatures = [
  'Unlimited products',
  'Digital downloads, email signups and links',
  'Storefront with five templates',
  'Visits, sales and customer dashboard',
  'Customer list and CSV export',
]

const faqs = [
  {
    question: 'What happens when the trial ends?',
    answer:
      `The plan you chose at signup starts and Stripe takes the first payment. If you cancel during the ${TRIAL_DAYS} days, nothing is charged.`,
  },
  {
    question: 'Can I move between monthly and annual?',
    answer:
      'Yes. You can change plan from the billing tab in your dashboard settings.',
  },
  {
    question: 'How are payments handled?',
    answer:
      'Subscription payments go through Stripe. You enter your payment details in a Stripe form, and Astra does not store card numbers.',
  },
  {
    question: 'How do creators get paid?',
    answer:
      'They do not yet. Payouts are not implemented, so money from sales stays in the Stripe account of whoever hosts Astra. A card is required to start the trial when Stripe is configured.',
  },
  {
    question: 'Are these prices fixed?',
    answer:
      'No. The amounts on this page are examples. Whoever hosts Astra sets the real prices in their Stripe account.',
  },
]

export default function PricingPage() {
  return (
    <>
      <PageBand
        title="Two plans, same features"
        subtitle={`Start with a ${TRIAL_DAYS}-day trial. Cancel any time before it ends.`}
      />

      <div className="flex-1 bg-white px-6 py-16 text-gray-900 md:py-24 lg:px-8">
        <section aria-labelledby="plans-heading">
          <h2 id="plans-heading" className="sr-only">
            Plans
          </h2>
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-8 md:flex-row md:items-stretch md:justify-center md:gap-6">
            <PricingCard
              name="Monthly"
              price="$19"
              period="month"
              features={planFeatures}
              ctaText="Start trial"
              ctaHref="/signup"
            />
            <PricingCard
              name="Annual"
              price="$190"
              period="year"
              description="About $15.83 a month. Save $38 a year."
              features={planFeatures}
              ctaText="Start trial"
              ctaHref="/signup"
              highlighted
              badge="Best value"
            />
          </div>
        </section>

        <section
          aria-labelledby="faq-heading"
          className="mx-auto mt-20 max-w-2xl"
        >
          <h2
            id="faq-heading"
            className="text-center text-2xl font-bold tracking-tight"
          >
            Questions
          </h2>
          <dl className="mt-8 space-y-6">
            {faqs.map((faq) => (
              <div key={faq.question}>
                <dt className="font-semibold">{faq.question}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-gray-600">
                  {faq.answer}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  )
}
