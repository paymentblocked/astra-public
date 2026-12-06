import { Skeleton } from '@/components/ui/skeleton'

export default function ProductLoading() {
  return (
    <main className="min-h-screen">
      {/* === MOBILE LAYOUT (below xl) === */}
      <div className="xl:hidden">
        <div className="max-w-lg mx-auto px-4 py-6 md:py-8 space-y-6 md:space-y-8">
          {/* Profile header skeleton — mobile (full header with hero image) */}
          <div className="flex flex-col items-center space-y-4">
            <Skeleton className="w-full h-64 rounded-3xl" />
            <Skeleton className="h-10 w-56" />
            <Skeleton className="h-4 w-64" />
          </div>

          {/* Product detail skeleton — mobile */}
          <div className="space-y-4">
            {/* Back link */}
            <Skeleton className="h-4 w-32" />
            {/* Cover image */}
            <Skeleton className="aspect-square rounded-lg w-full" />
            {/* Title */}
            <Skeleton className="h-6 w-3/4" />
            {/* Price */}
            <Skeleton className="h-7 w-24" />
            {/* Description lines */}
            <div className="space-y-2 mt-4">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
            {/* Checkout form */}
            <div className="mt-6 pt-6 border-t space-y-4">
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-12 w-full rounded-md" />
            </div>
          </div>
        </div>
      </div>

      {/* === DESKTOP LAYOUT (xl and above) === */}
      <div className="hidden xl:flex xl:h-screen">
        {/* Left 1/3 — compact profile skeleton (no social links on product page) */}
        <aside className="w-1/3 flex-shrink-0 flex items-center justify-center px-8">
          <div className="flex flex-col items-center text-center">
            {/* Avatar — 160x160 rounded-2xl to match compact ProfileHeader */}
            <Skeleton className="w-40 h-40 rounded-2xl" />
            {/* Display name */}
            <Skeleton className="h-7 w-48 mt-5" />
            {/* Bio */}
            <Skeleton className="h-4 w-40 mt-2" />
          </div>
        </aside>

        {/* Right 2/3 — product detail skeleton */}
        <section className="w-2/3 overflow-y-auto scrollbar-hidden p-8">
          <div className="max-w-2xl space-y-4">
            {/* Back link */}
            <Skeleton className="h-4 w-32" />
            {/* Cover image */}
            <Skeleton className="aspect-square rounded-lg w-full max-w-lg" />
            {/* Title */}
            <Skeleton className="h-7 w-3/4" />
            {/* Price */}
            <Skeleton className="h-7 w-24" />
            {/* Description lines */}
            <div className="space-y-2 mt-4">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
            {/* Checkout form */}
            <div className="mt-6 pt-6 border-t space-y-4">
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-12 w-full rounded-md" />
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
