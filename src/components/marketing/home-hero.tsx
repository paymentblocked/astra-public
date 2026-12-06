import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { StorefrontPreview } from '@/components/marketing/storefront-preview'

export function HomeHero() {
  return (
    <section className="bg-black text-white">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 pt-32 pb-20 lg:grid-cols-[1fr_auto] lg:gap-20 lg:px-8 lg:pt-40 lg:pb-28">
        <div className="max-w-xl">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Your storefront, in one link
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-white/80">
            Astra is an open-source link-in-bio storefront. Sell digital
            downloads, collect emails, and share your links from one page you
            host yourself.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Button
              size="lg"
              className="h-12 rounded-full bg-white px-8 text-base font-semibold text-black hover:bg-white/90"
              asChild
            >
              <Link href="/signup">Create your store</Link>
            </Button>
            <Link
              href="/pricing"
              className="text-base font-medium text-white underline underline-offset-4 hover:text-white/80"
            >
              See pricing
            </Link>
          </div>
        </div>

        <div className="flex justify-center lg:w-80 lg:justify-end">
          <StorefrontPreview />
        </div>
      </div>
    </section>
  )
}
