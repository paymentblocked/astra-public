import { Skeleton } from '@/components/ui/skeleton'

export default function StorefrontLoading() {
  return (
    <main className="min-h-screen">
      {/* === MOBILE LAYOUT (below xl) === */}
      <div className="xl:hidden">
        <div className="max-w-lg mx-auto px-4 py-6 md:py-8 space-y-6 md:space-y-8">
          {/* Profile header skeleton — mobile (full header with hero image) */}
          <div className="flex flex-col items-center space-y-4">
            {/* Hero image placeholder */}
            <Skeleton className="w-full h-64 rounded-3xl" />
            {/* Name */}
            <Skeleton className="h-10 w-56" />
            {/* Bio */}
            <Skeleton className="h-4 w-64" />
            {/* Social links */}
            <div className="flex gap-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="w-10 h-10 rounded-full" />
              ))}
            </div>
          </div>

          {/* Product grid skeleton — mobile (single column, stacked cards) */}
          <div className="flex flex-col gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* === DESKTOP LAYOUT (xl and above) === */}
      <div className="hidden xl:flex xl:h-screen">
        {/* Left 1/3 — compact profile skeleton */}
        <aside className="w-1/3 flex-shrink-0 flex items-center justify-center px-8">
          <div className="flex flex-col items-center text-center">
            {/* Avatar — 160x160 rounded-2xl to match compact ProfileHeader */}
            <Skeleton className="w-40 h-40 rounded-2xl" />
            {/* Display name */}
            <Skeleton className="h-7 w-48 mt-5" />
            {/* Bio */}
            <Skeleton className="h-4 w-40 mt-2" />
            {/* Social links */}
            <div className="flex gap-3 mt-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="w-9 h-9 rounded-full" />
              ))}
            </div>
          </div>
        </aside>

        {/* Right 2/3 — 2-column product grid skeleton (masonry-like) */}
        <section className="w-2/3 overflow-y-auto scrollbar-hidden p-8">
          <div className="columns-2 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="mb-5 break-inside-avoid space-y-3">
                <Skeleton
                  className="w-full rounded-xl"
                  style={{ aspectRatio: i % 2 === 0 ? '4/3' : '3/4' }}
                />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
