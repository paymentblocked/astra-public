'use client'

import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ExternalLink, Calendar, Clock, Video } from 'lucide-react'
import type { ProductType } from '@/types/products'

type PreviewData = {
  type: ProductType
  title: string
  description?: string
  coverImageUrl?: string
  priceCents?: number
  callToAction?: string
  // Link (url_media) only
  redirectUrl?: string
  // Webinar only
  scheduledAt?: string
  durationMinutes?: number
  meetingProvider?: 'zoom' | 'google_meet' | null
}

type Props = {
  data: PreviewData
  className?: string
}

export function ProductPreview({ data, className }: Props) {
  const formatPrice = (cents: number | undefined) => {
    if (!cents || cents === 0) return 'Free'
    return `$${(cents / 100).toFixed(2)}`
  }

  const getDefaultCTA = () => {
    if (data.type === 'url_media') return 'Open'
    if (data.type === 'webinar') return data.priceCents ? 'Register' : 'Register free'
    if (data.type === 'collect_emails') return 'Sign up'
    if (!data.priceCents || data.priceCents === 0) return 'Get'
    return 'Buy'
  }

  const formatDuration = (minutes: number | undefined) => {
    if (!minutes) return null
    if (minutes < 60) return `${minutes} min`
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`
  }

  const formatDateTime = (isoString: string | undefined) => {
    if (!isoString) return null
    try {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(new Date(isoString))
    } catch {
      return null
    }
  }

  const showPrice = data.type === 'digital_product' || data.type === 'webinar'

  return (
    <div className={className}>
      <Card className="overflow-hidden">
        {/* Card image */}
        <div className="relative aspect-[4/3] bg-muted">
          {data.coverImageUrl ? (
            <Image
              src={data.coverImageUrl}
              alt={data.title || 'Product preview'}
              fill
              className="object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center text-muted-foreground">
                <p className="text-sm">No image yet</p>
              </div>
            </div>
          )}

          {/* Link badge */}
          {data.type === 'url_media' && (
            <div className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1.5">
              <ExternalLink className="size-4" />
            </div>
          )}
        </div>

        <CardContent className="p-6 space-y-4">
          {/* Title */}
          <h2 className="text-xl font-bold">
            {data.title || 'Untitled'}
          </h2>

          {/* Description */}
          {data.description ? (
            <p className="text-muted-foreground text-sm whitespace-pre-wrap">
              {data.description}
            </p>
          ) : (
            <p className="text-muted-foreground/50 text-sm italic">
              No description yet
            </p>
          )}

          {/* Link - show the destination address */}
          {data.type === 'url_media' && data.redirectUrl && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <ExternalLink className="size-3.5" />
              <span className="truncate">{data.redirectUrl}</span>
            </div>
          )}

          {/* Webinar - show date/time/duration */}
          {data.type === 'webinar' && (
            <div className="space-y-2 p-3 rounded-lg bg-muted/50 border">
              {data.scheduledAt && (
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="size-4 text-muted-foreground" />
                  <span>{formatDateTime(data.scheduledAt)}</span>
                </div>
              )}
              {data.durationMinutes && (
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="size-4 text-muted-foreground" />
                  <span>{formatDuration(data.durationMinutes)}</span>
                </div>
              )}
              {data.meetingProvider && (
                <div className="flex items-center gap-2 text-sm">
                  <Video className="size-4 text-muted-foreground" />
                  <span>{data.meetingProvider === 'zoom' ? 'Zoom' : 'Google Meet'}</span>
                </div>
              )}
            </div>
          )}

          {/* Price and CTA */}
          <div className="flex items-center justify-between pt-4 border-t">
            {showPrice ? (
              <div className="text-lg font-bold">
                {formatPrice(data.priceCents)}
              </div>
            ) : data.type === 'url_media' ? (
              <div className="text-sm text-muted-foreground">
                External link
              </div>
            ) : (
              <div className="text-lg font-bold">Free</div>
            )}
            <Button className="bg-black hover:bg-gray-800">
              {data.callToAction || getDefaultCTA()}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Preview label */}
      <p className="text-xs text-center text-muted-foreground mt-2">
        Preview updates as you edit
      </p>
    </div>
  )
}
