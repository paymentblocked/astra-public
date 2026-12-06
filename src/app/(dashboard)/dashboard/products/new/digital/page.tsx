import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { DigitalProductForm } from '@/components/products/digital-product-form'
import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'

export const metadata = {
  title: 'Download | Astra',
  description: 'Add a file or link that buyers receive after paying',
}

export default async function NewDigitalProductPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Fetch user's template settings for themed preview
  const { data: profile } = await supabase
    .from('users')
    .select('template_id, accent_color, card_bg_color, font_family')
    .eq('id', user.id)
    .single()

  return (
    <div className="p-6 pl-16 lg:pl-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/products/new">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Download</h1>
          <p className="text-muted-foreground">
            Upload a file or enter a link. Buyers receive it after they pay.
          </p>
        </div>
      </div>

      {/* Download editor */}
      <DigitalProductForm
        userId={user.id}
        templateId={profile?.template_id || undefined}
        accentColor={profile?.accent_color || undefined}
        cardBgColor={profile?.card_bg_color || undefined}
        fontFamily={profile?.font_family || undefined}
      />
    </div>
  )
}
