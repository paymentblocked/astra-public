const services = [
  { name: 'Next.js', role: 'The web app you deploy' },
  { name: 'Supabase', role: 'Data and file storage' },
  { name: 'Stripe', role: 'Payments' },
  { name: 'Resend', role: 'Email' },
]

export function SelfHostedSection() {
  return (
    <section className="bg-white px-6 py-16 text-gray-900 md:py-24 lg:px-8">
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Runs on your own accounts
          </h2>
          <p className="mt-4 max-w-xl leading-relaxed text-gray-600">
            Astra is self-hosted. It is a Next.js app that you deploy and
            connect to your own Supabase project for data and file storage,
            your own Stripe account for payments, and your own Resend account
            for email.
          </p>
        </div>

        <dl className="divide-y divide-gray-200 rounded-2xl border border-gray-200">
          {services.map((service) => (
            <div
              key={service.name}
              className="flex items-baseline justify-between gap-6 px-6 py-4"
            >
              <dt className="font-semibold">{service.name}</dt>
              <dd className="text-right text-sm text-gray-600">
                {service.role}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
