import { Download, Link as LinkIcon, Mail, Video } from 'lucide-react'

const sampleRows = [
  { icon: Download, label: 'Sample download', price: '$12' },
  { icon: Mail, label: 'Join the newsletter', price: 'Free' },
  { icon: Video, label: 'Watch the latest video', price: null },
]

/**
 * Static illustration of a storefront page, drawn with plain elements.
 * Every value in it is sample data.
 */
export function StorefrontPreview() {
  return (
    <figure className="w-full max-w-xs">
      <div className="rounded-[2rem] bg-white p-5 text-gray-900 shadow-2xl ring-1 ring-white/10">
        <p className="mx-auto w-fit rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
          /your-username
        </p>

        <div className="mt-6 flex flex-col items-center gap-3">
          <div
            aria-hidden="true"
            className="flex size-16 items-center justify-center rounded-full bg-gray-200 text-lg font-semibold text-gray-600"
          >
            YN
          </div>
          <p className="font-semibold">Your Name</p>
        </div>

        <ul className="mt-6 space-y-3">
          {sampleRows.map((row) => (
            <li
              key={row.label}
              className="flex items-center gap-3 rounded-xl border border-gray-200 p-3"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-700">
                <row.icon aria-hidden="true" className="size-4" />
              </span>
              <span className="min-w-0 flex-1 text-sm font-medium">
                {row.label}
              </span>
              {row.price ? (
                <span className="shrink-0 text-sm text-gray-600">
                  {row.price}
                </span>
              ) : (
                <span className="shrink-0 text-gray-500">
                  <LinkIcon aria-hidden="true" className="size-4" />
                  <span className="sr-only">Link</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="mt-4 text-center text-xs text-white/60">
        Example page with sample content.
      </figcaption>
    </figure>
  )
}
