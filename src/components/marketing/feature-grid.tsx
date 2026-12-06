import { BarChart3, Download, Mail, Palette } from 'lucide-react'

const features = [
  {
    icon: Download,
    title: 'Digital downloads',
    description:
      'Set a price and take payment through Stripe Checkout. Buyers get a confirmation email and a private purchase page. Attaching the file to that page is not finished yet.',
  },
  {
    icon: Mail,
    title: 'Email signups',
    description:
      'Add a signup product to your page. New signups are counted as leads on your dashboard and can be exported as CSV.',
  },
  {
    icon: Palette,
    title: 'Storefront page',
    description:
      'Choose one of five templates, then set your colours and font. Drag products into the order you want.',
  },
  {
    icon: BarChart3,
    title: 'Dashboard',
    description:
      'See visits, sales and customers for the date range you pick.',
  },
]

export function FeatureGrid() {
  return (
    <section className="bg-white px-6 py-16 text-gray-900 md:py-24 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          What&apos;s included
        </h2>
        <ul className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <li
              key={feature.title}
              className="rounded-2xl border border-gray-200 p-6"
            >
              <div className="inline-flex size-10 items-center justify-center rounded-lg bg-gray-100 text-gray-900">
                <feature.icon aria-hidden="true" className="size-5" />
              </div>
              <h3 className="mt-4 font-semibold">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">
                {feature.description}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
