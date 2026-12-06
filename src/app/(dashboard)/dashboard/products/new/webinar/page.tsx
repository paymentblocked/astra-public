import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { WebinarForm } from '@/components/products/webinar-form'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Info } from 'lucide-react'

export const metadata = {
  title: 'Webinar | Astra',
  description: 'Sell a seat for a live session',
}

export default async function NewWebinarPage() {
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
          <h1 className="text-2xl font-bold">Webinar</h1>
          <p className="text-muted-foreground">
            Sell a seat for a live session. Meeting links are not generated yet.
          </p>
        </div>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-3 p-4 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 max-w-xl">
        <Info className="size-5 shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-medium">A connected meeting account is required</p>
          <p className="text-blue-700 mt-0.5">
            A webinar can only be published once Zoom or Google Meet is connected under{' '}
            <Link
              href="/dashboard/settings/integrations"
              className="underline hover:text-blue-900"
            >
              Settings &gt; Integrations
            </Link>
            .
          </p>
        </div>
      </div>

      {/* Webinar editor */}
      <WebinarForm
        userId={user.id}
        templateId={profile?.template_id || undefined}
        accentColor={profile?.accent_color || undefined}
        cardBgColor={profile?.card_bg_color || undefined}
        fontFamily={profile?.font_family || undefined}
      />
    </div>
  )
}
