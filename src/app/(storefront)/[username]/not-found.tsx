import Link from 'next/link'
import { Button } from '@/components/ui/button'

/**
 * Custom 404 page for invalid usernames.
 * Shown when notFound() is called from the storefront layout or page.
 */
export default function StorefrontNotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-4xl font-bold">404</h1>
        <p className="mt-2 text-lg text-muted-foreground">
          This creator page doesn&apos;t exist
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          The username you&apos;re looking for may have been changed or removed.
        </p>
        <Button asChild className="mt-6">
          <Link href="/">Go to homepage</Link>
        </Button>
      </div>
    </div>
  )
}
