import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function ProductNotFound() {
  return (
    <div className="p-6 text-center space-y-4">
      <h1 className="text-2xl font-bold">Product not found</h1>
      <p className="text-muted-foreground">
        No product matches this address. It may have been deleted or renamed.
      </p>
      <Button asChild>
        <Link href="/dashboard/my-store">Back to store</Link>
      </Button>
    </div>
  )
}
