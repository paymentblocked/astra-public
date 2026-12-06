import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/ui/logo'

/**
 * Header for the marketing pages. It sits on top of the black band that
 * starts every marketing page, so its text is white.
 */
export function MarketingHeader() {
  return (
    <header className="absolute top-0 left-0 right-0 z-50">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label="Astra home"
          className="flex shrink-0 items-center text-white"
        >
          {/* Icon only on narrow phones so the three links fit on one row */}
          <Logo
            variant="white"
            size="md"
            showText={false}
            className="min-[440px]:hidden"
          />
          <Logo
            variant="white"
            size="lg"
            className="hidden min-[440px]:flex"
          />
        </Link>

        <nav
          aria-label="Main"
          className="flex items-center gap-1 sm:gap-3"
        >
          <Button
            variant="ghost"
            size="sm"
            className="text-white hover:bg-white/10 hover:text-white"
            asChild
          >
            <Link href="/pricing">Pricing</Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-white hover:bg-white/10 hover:text-white"
            asChild
          >
            <Link href="/login">Log In</Link>
          </Button>
          <Button
            size="sm"
            className="rounded-full bg-white px-5 text-black hover:bg-white/90 sm:px-6"
            asChild
          >
            <Link href="/signup">Sign Up</Link>
          </Button>
        </nav>
      </div>
    </header>
  )
}
