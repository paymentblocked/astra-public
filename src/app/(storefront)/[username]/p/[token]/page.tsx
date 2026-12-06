import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { getLandingPageByToken } from '@/lib/actions/landing-pages'

type Props = {
  params: Promise<{ username: string; token: string }>
}

/**
 * Generate SEO metadata for the landing page.
 * Returns product title, description, and open graph image.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params
  const data = await getLandingPageByToken(token)

  if (!data) {
    return { title: 'Product Not Found' }
  }

  const displayName = data.user.display_name || data.user.username
  return {
    title: `${displayName} (@${data.user.username})`,
    description: data.product.description || `Check out ${data.product.title}`,
    openGraph: {
      title: data.product.title,
      description: data.product.description || undefined,
      images: data.product.cover_image_url ? [data.product.cover_image_url] : undefined,
    },
  }
}

/**
 * Landing page route that renders a single product.
 * These are "private" links that can be shared without the product
 * appearing on the public storefront.
 *
 * URL format: /{username}/p/{token}
 */
export default async function LandingPage({ params }: Props) {
  const { username, token } = await params
  const data = await getLandingPageByToken(token)

  // If token not found, return 404
  if (!data) {
    notFound()
  }

  // Security: verify the username in URL matches the landing page owner
  // This prevents leaking that a token exists for a different user
  if (data.user.username !== username) {
    notFound()
  }

  const { product, user } = data
  const creatorName = user.display_name || user.username
  const initials = creatorName.charAt(0).toUpperCase()
  const accent = user.accent_color || '#8b5cf6'

  // Get call-to-action text from metadata
  const callToAction = (product.metadata as Record<string, unknown>)?.call_to_action as string | undefined

  // CSS theming variables
  const themeVars = {
    '--store-accent': accent,
  } as React.CSSProperties

  return (
    <main className="min-h-screen bg-background" style={themeVars}>
      <div className="max-w-2xl mx-auto">
        {/* Product image - full width, square aspect ratio */}
        <div className="relative aspect-square w-full overflow-hidden">
          {product.cover_image_url ? (
            <Image
              src={product.cover_image_url}
              alt={product.title}
              fill
              sizes="(max-width: 768px) 100vw, 672px"
              className="object-cover"
              priority
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-muted">
              <span className="text-muted-foreground">No image</span>
            </div>
          )}
        </div>

        {/* Product info */}
        <div className="p-6 space-y-6">
          {/* Title and price */}
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">{product.title}</h1>
            {product.type === 'digital_product' && product.price_cents != null && product.price_cents > 0 ? (
              <p className="mt-2 text-xl font-semibold text-[var(--store-accent)]">
                ${(product.price_cents / 100).toFixed(2)}
              </p>
            ) : (
              <p className="mt-2 text-xl font-semibold text-[var(--store-accent)]">Free</p>
            )}
          </div>

          {/* Description */}
          {product.description && (
            <p className="text-muted-foreground">{product.description}</p>
          )}

          {/* CTA Button - links to checkout */}
          <Button
            asChild
            size="lg"
            className="w-full text-white"
            style={{ backgroundColor: accent }}
          >
            <Link href={`/${username}/${product.slug}`}>
              {callToAction ||
                (product.type === 'digital_product' && product.price_cents && product.price_cents > 0
                  ? 'Buy Now'
                  : 'Get it Free')}
            </Link>
          </Button>

          {/* Creator info with link to store */}
          <Link
            href={`/${username}`}
            className="flex items-center gap-3 p-4 rounded-lg border hover:bg-muted/50 transition-colors"
          >
            <Avatar className="w-12 h-12">
              {user.avatar_url && <AvatarImage src={user.avatar_url} alt={creatorName} />}
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <p className="font-medium">{creatorName}</p>
              <p className="text-sm text-muted-foreground">@{user.username}</p>
            </div>
            <span className="text-sm text-muted-foreground">View store</span>
          </Link>
        </div>
      </div>
    </main>
  )
}
