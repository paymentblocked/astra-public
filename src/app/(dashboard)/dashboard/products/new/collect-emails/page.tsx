import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { CollectEmailsForm } from '@/components/products/collect-emails-form'
import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'

export const metadata = {
  title: 'Email signup | Astra',
  description: 'Add a free signup form to your store',
}

export default async function NewCollectEmailsPage() {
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
          <h1 className="text-2xl font-bold">Email signup</h1>
          <p className="text-muted-foreground">
            A free form on your store. Each submission is saved as a contact.
          </p>
        </div>
      </div>

      {/* Email signup editor */}
      <CollectEmailsForm
        userId={user.id}
        templateId={profile?.template_id || undefined}
        accentColor={profile?.accent_color || undefined}
        cardBgColor={profile?.card_bg_color || undefined}
        fontFamily={profile?.font_family || undefined}
      />
    </div>
  )
}
