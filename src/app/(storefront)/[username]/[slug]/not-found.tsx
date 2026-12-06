import Link from 'next/link'
import { Button } from '@/components/ui/button'

/**
 * Custom 404 page for invalid product slugs.
 * Shown when notFound() is called from the product detail page.
 */
export default function ProductNotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-4xl font-bold">404</h1>
        <p className="mt-2 text-lg text-muted-foreground">
          This product doesn&apos;t exist
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          The product you&apos;re looking for may have been removed or isn&apos;t
          available.
        </p>
        <Button asChild className="mt-6">
          <Link href="/">Go to homepage</Link>
        </Button>
      </div>
    </div>
  )
}
