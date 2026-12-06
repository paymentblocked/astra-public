import { ImageResponse } from 'next/og'
import { getUserByUsername } from '@/lib/queries/storefront'

export const runtime = 'edge'
export const alt = 'Creator storefront'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function Image({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  const { username } = await params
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
        {user.avatar_url && (
          <img
            src={user.avatar_url}
            width={120}
            height={120}
            style={{ borderRadius: '50%' }}
            alt=""
          />
        )}
        <div
          style={{
            fontSize: 48,
            fontWeight: 'bold',
            marginTop: user.avatar_url ? 24 : 0,
            color: '#18181b',
          }}
        >
          {user.display_name || user.username}
        </div>
        <div
          style={{
            fontSize: 28,
            color: '#6b7280',
            marginTop: 8,
          }}
        >
          @{user.username}
        </div>
      </div>
    ),
    { ...size }
  )
}
