import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { CollectEmailsForm } from '@/components/products/collect-emails-form'
import { DigitalProductForm } from '@/components/products/digital-product-form'
import { UrlMediaForm } from '@/components/products/url-media-form'
import { WebinarForm } from '@/components/products/webinar-form'
import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'

export const metadata = {
  title: 'Edit product | Astra',
  description: 'Change a product in your store',
}

type Props = {
  params: Promise<{ slug: string }>
}

export default async function EditProductPage({ params }: Props) {
  const { slug } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Fetch product by slug
  const { data: product, error } = await supabase
    .from('products')
    .select('*, product_files(*)')
    .eq('user_id', user.id)
    .eq('slug', slug)
    .is('deleted_at', null)
    .single()

  if (error || !product) {
    notFound()
  }

  // Fetch user's template settings for themed preview
  const { data: profile } = await supabase
    .from('users')
    .select('template_id, accent_color, card_bg_color, font_family')
    .eq('id', user.id)
    .single()

  const themeProps = {
    templateId: profile?.template_id || undefined,
    accentColor: profile?.accent_color || undefined,
    cardBgColor: profile?.card_bg_color || undefined,
    fontFamily: profile?.font_family || undefined,
  }

  // Pick the editor that matches the product type
  const renderEditor = () => {
    switch (product.type) {
      case 'collect_emails':
        return (
          <CollectEmailsForm
            userId={user.id}
            mode="edit"
            product={product}
            {...themeProps}
          />
        )
      case 'digital_product':
        return (
          <DigitalProductForm
            userId={user.id}
            mode="edit"
            product={product}
            {...themeProps}
          />
        )
      case 'url_media':
        return (
          <UrlMediaForm
            userId={user.id}
            mode="edit"
            product={product}
            {...themeProps}
          />
        )
      case 'webinar':
        return (
          <WebinarForm
            userId={user.id}
            mode="edit"
            product={product}
            {...themeProps}
          />
        )
      default:
        // Rows with a type that has no editor of its own (the reserved values
        // in ProductType) open in the download editor. Saving never changes
        // the stored type, so the row stays valid.
        return (
          <DigitalProductForm
            userId={user.id}
            mode="edit"
            product={product}
            {...themeProps}
          />
        )
    }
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
          <h1 className="text-2xl font-bold">Edit product</h1>
          <p className="text-muted-foreground">
            {product.title}
          </p>
        </div>
      </div>

      {/* Editor */}
      {renderEditor()}
    </div>
  )
}
