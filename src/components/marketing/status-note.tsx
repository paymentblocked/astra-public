import { Info } from 'lucide-react'

export function StatusNote() {
  return (
    <section
      aria-label="Project status"
      className="bg-white px-6 pb-16 text-gray-900 md:pb-24 lg:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex items-start gap-3 rounded-2xl border border-gray-200 bg-gray-50 p-6">
          <Info
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-gray-500"
          />
          <p className="text-sm leading-relaxed text-gray-700">
            Astra is a work in progress. File delivery for downloads and
            payouts to creators are not finished: sale proceeds stay in the
            Stripe account of whoever hosts Astra. The README lists what works
            today.
          </p>
        </div>
      </div>
    </section>
  )
}
