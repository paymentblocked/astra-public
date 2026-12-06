import { ImageResponse } from 'next/og'
import { getUserByUsername, getProductBySlug } from '@/lib/queries/storefront'

export const runtime = 'edge'
export const alt = 'Product'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function Image({
  params,
}: {
  params: Promise<{ username: string; slug: string }>
}) {
  const { username, slug } = await params
  const user = await getUserByUsername(username)

  if (!user) {
    return new ImageResponse(
      (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            height: '100%',
            background: 'white',
            fontSize: 48,
            color: '#6b7280',
          }}
        >
          Not Found
        </div>
      ),
      { ...size }
    )
  }

  const product = await getProductBySlug(user.id, slug)

  if (!product) {
    return new ImageResponse(
      (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            height: '100%',
            background: 'white',
            fontSize: 48,
            color: '#6b7280',
          }}
        >
          Not Found
        </div>
      ),
      { ...size }
    )
  }

  // If product has a cover image, show it at the top
  if (product.cover_image_url) {
    return new ImageResponse(
      (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
            height: '100%',
            background: 'white',
          }}
        >
          <img
            src={product.cover_image_url}
            style={{
              width: '100%',
              height: '420px',
              objectFit: 'cover',
            }}
            alt=""
          />
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              padding: 32,
            }}
          >
            <div
              style={{
                fontSize: 40,
                fontWeight: 'bold',
                color: '#18181b',
              }}
            >
              {product.title}
            </div>
            <div
              style={{
                fontSize: 24,
                color: '#6b7280',
                marginTop: 8,
              }}
            >
              by {user.display_name || user.username}
            </div>
          </div>
        </div>
      ),
      { ...size }
    )
  }

  // No cover image - center title on white background
  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          height: '100%',
          background: 'white',
          padding: 48,
        }}
      >
        <div
          style={{
            fontSize: 48,
            fontWeight: 'bold',
            color: '#18181b',
            textAlign: 'center',
          }}
        >
          {product.title}
        </div>
        <div
          style={{
            fontSize: 28,
            color: '#6b7280',
            marginTop: 16,
          }}
        >
          by {user.display_name || user.username}
        </div>
      </div>
    ),
    { ...size }
  )
}
