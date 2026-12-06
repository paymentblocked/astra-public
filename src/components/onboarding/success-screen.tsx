'use client'

import Link from 'next/link'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { CheckCircle2, ExternalLink, User } from 'lucide-react'
import { APP_HOST } from '@/lib/site-url'

type Props = {
  username: string
  displayName: string
  avatarUrl: string
  productTitle: string
}

export function SuccessScreen({
  username,
  displayName,
  avatarUrl,
  productTitle,
}: Props) {
  const storefrontUrl = `/${username}`

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 sm:p-8">
      {/* Celebration header */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
          <CheckCircle2 className="size-8 text-green-600" />
        </div>
        <h2 className="text-2xl font-bold mb-1">Your store is ready!</h2>
        <p className="text-muted-foreground">
          Everything is set up and your first product is live
        </p>
      </div>

      {/* Mini storefront preview */}
      <div className="border rounded-xl p-6 mb-8 bg-gradient-to-b from-gray-50/50 to-white">
        <div className="flex flex-col items-center gap-3 mb-6">
          <Avatar className="w-16 h-16">
            {avatarUrl ? (
              <AvatarImage src={avatarUrl} alt={displayName} />
            ) : null}
            <AvatarFallback className="bg-gray-100 text-gray-600">
              <User className="size-6" />
            </AvatarFallback>
          </Avatar>
          <div className="text-center">
            <h3 className="font-semibold text-lg">{displayName}</h3>
            <a
              href={storefrontUrl}
              className="text-sm text-black hover:underline inline-flex items-center gap-1"
            >
              {APP_HOST}/{username}
              <ExternalLink className="size-3" />
            </a>
          </div>
        </div>

        {/* Product card preview */}
        <div className="border rounded-lg p-4 bg-white">
          <p className="font-medium text-sm">{productTitle}</p>
          <p className="text-xs text-muted-foreground mt-1">Published</p>
        </div>
      </div>

      {/* Summary */}
      <div className="space-y-2 mb-8 text-sm text-muted-foreground">
        <p className="flex items-center gap-2">
          <CheckCircle2 className="size-4 text-green-500 shrink-0" />
          Profile created with username and photo
        </p>
        <p className="flex items-center gap-2">
          <CheckCircle2 className="size-4 text-green-500 shrink-0" />
          First product published and live
        </p>
        <p className="flex items-center gap-2">
          <CheckCircle2 className="size-4 text-green-500 shrink-0" />
          Storefront ready to share
        </p>
      </div>

      {/* CTA */}
      <Button
        asChild
        size="lg"
        className="w-full bg-black hover:bg-gray-800"
      >
        <Link href="/dashboard">Go to Dashboard</Link>
      </Button>
    </div>
  )
}
