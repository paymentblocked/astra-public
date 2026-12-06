import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { ProductTypeGrid } from '@/components/products/product-type-grid'
import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'

export const metadata = {
  title: 'New product | Astra',
  description: 'Pick what kind of product to add to your store',
}

export default async function NewProductPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="p-6 pl-16 lg:pl-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/my-store">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">New product</h1>
          <p className="text-muted-foreground">Pick a type to open its editor.</p>
        </div>
      </div>

      {/* Type selection grid */}
      <ProductTypeGrid />
    </div>
  )
}
