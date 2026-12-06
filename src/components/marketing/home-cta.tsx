import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { TRIAL_DAYS } from '@/lib/stripe/config'

export function HomeCta() {
  return (
    <section className="bg-black px-6 py-16 text-center text-white md:py-24 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Start with a {TRIAL_DAYS}-day trial
        </h2>
        <p className="mt-4 text-white/80">
          Cancel any time before it ends.
        </p>
        <Button
          size="lg"
          className="mt-8 h-12 rounded-full bg-white px-8 text-base font-semibold text-black hover:bg-white/90"
          asChild
        >
          <Link href="/signup">Create your store</Link>
        </Button>
      </div>
    </section>
  )
}
