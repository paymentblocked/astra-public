import Link from 'next/link'

interface PlaceholderNoticeProps {
  children: React.ReactNode
}

/**
 * Body of a placeholder legal page: a clearly marked notice and a way back.
 */
export function PlaceholderNotice({ children }: PlaceholderNoticeProps) {
  return (
    <section className="flex-1 bg-white px-6 py-16 text-gray-900 md:py-24 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <div
          role="note"
          className="rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 p-6 sm:p-8"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            Placeholder
          </p>
          <p className="mt-3 leading-relaxed text-gray-800">{children}</p>
        </div>
        <p className="mt-8 text-sm">
          <Link
            href="/"
            className="font-medium text-gray-900 underline underline-offset-4 hover:text-gray-600"
          >
            Back to the home page
          </Link>
        </p>
      </div>
    </section>
  )
}
