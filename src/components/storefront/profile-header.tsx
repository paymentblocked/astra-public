import Image from 'next/image'
import { SocialLinkIcon } from '@/components/storefront/social-link-icons'
import type { HeaderStyle } from '@/lib/store-templates'

type ProfileUser = {
  display_name: string | null
  avatar_url: string | null
  bio: string | null
}

type SocialLink = {
  id: string
  platform: string
  url: string
}

type ProfileHeaderProps = {
  user: ProfileUser
  socialLinks: SocialLink[]
  headerStyle?: HeaderStyle
  accentColor?: string
  compact?: boolean
}

/**
 * Template-aware profile header for the public storefront.
 */
export function ProfileHeader({
  user,
  socialLinks,
  headerStyle = 'horizon-overlay',
  accentColor,
  compact = false,
}: ProfileHeaderProps) {
  const displayName = user.display_name ?? 'Creator'

  // Compact desktop profile variant (used in two-panel layout — no card container)
  if (compact) {
    let socialLinkClass = 'w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors'
    let avatarRounded = 'rounded-2xl'
    let nameClass = 'text-2xl font-bold'
    let mutedTextClass = 'text-gray-500'

    if (headerStyle === 'midnight-overlay') {
      socialLinkClass = 'w-9 h-9 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/30 transition-colors'
      mutedTextClass = 'text-white/60'
    } else if (headerStyle === 'linen-centered') {
      socialLinkClass = 'w-9 h-9 rounded-full border-2 border-black flex items-center justify-center hover:bg-black/5 transition-colors'
      nameClass = 'text-2xl font-bold font-serif italic'
    } else if (headerStyle === 'blush-split') {
      socialLinkClass = 'w-9 h-9 rounded-full border-2 border-black flex items-center justify-center hover:bg-black/5 transition-colors'
    } else if (headerStyle === 'vivid-centered') {
      socialLinkClass = 'w-9 h-9 rounded-full bg-black/80 text-white flex items-center justify-center hover:bg-black transition-colors'
      avatarRounded = 'rounded-full'
    }

    return (
      <header className="text-center">
        {/* Avatar */}
        <div className={`mx-auto w-40 h-40 ${avatarRounded} overflow-hidden shadow-lg mb-5`}>
          {user.avatar_url ? (
            <Image
              src={user.avatar_url}
              alt={displayName}
              width={160}
              height={160}
              className="w-full h-full object-cover"
              priority
            />
          ) : (
            <div
              className={`w-full h-full flex items-center justify-center text-4xl font-bold ${headerStyle === 'midnight-overlay' ? 'bg-gray-700 text-white' : 'bg-gray-300 text-gray-600'}`}
            >
              {displayName.charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        {/* Display name */}
        <h1 className={nameClass}>{displayName}</h1>

        {/* Bio */}
        {user.bio && (
          <p className={`mt-2 text-sm line-clamp-3 max-w-[200px] mx-auto ${mutedTextClass}`}>
            {user.bio}
          </p>
        )}

        {/* Social links */}
        {socialLinks.length > 0 && (
          <div className="mt-4 flex justify-center gap-3 flex-wrap">
            {socialLinks.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className={socialLinkClass}
              >
                <SocialLinkIcon platform={link.platform} className="w-4 h-4" />
              </a>
            ))}
          </div>
        )}
      </header>
    )
  }

  /* ----- Horizon ----- */
  /* Full-bleed hero image, name + socials overlaid at CENTER, white text */
  if (headerStyle === 'horizon-overlay') {
    return (
      <header className="relative w-full overflow-hidden" style={{ height: '700px' }}>
        {/* Full-bleed background image */}
        {user.avatar_url ? (
          <Image
            src={user.avatar_url}
            alt={displayName}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 896px"
            priority
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-b from-gray-700 to-gray-900" />
        )}
        {/* Gradient overlay for text readability */}
        <div className="absolute inset-0 bg-black/20" />

        {/* Overlaid content at CENTER */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight">{displayName}</h1>
          {socialLinks.length > 0 && (
            <div className="mt-6 flex justify-center gap-3">
              {socialLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/30 transition-colors"
                >
                  <SocialLinkIcon platform={link.platform} className="w-4 h-4" />
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Bottom gradient fade to page background - use same-color transparent to avoid dark band */}
        <div className="absolute bottom-0 inset-x-0 h-48" style={{ background: 'linear-gradient(to top, #f5f5f5, rgba(245, 245, 245, 0))' }} />
      </header>
    )
  }

  /* ----- Linen ----- */
  /* Large rounded hero image, italic serif name centered below, socials in outlined circles */
  if (headerStyle === 'linen-centered') {
    return (
      <header className="text-center">
        {/* Large hero image */}
        {user.avatar_url && (
          <div className="relative w-full rounded-3xl overflow-hidden h-64 shadow-lg mb-8">
            <Image
              src={user.avatar_url}
              alt={displayName}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 896px"
              priority
            />
          </div>
        )}
        {/* Name - italic serif */}
        <h1 className="mt-5 text-4xl md:text-5xl font-serif italic">{displayName}</h1>
        {/* Bio - italic */}
        {user.bio && (
          <p className="mt-3 text-sm md:text-base italic text-gray-500 max-w-md mx-auto text-center">
            {user.bio}
          </p>
        )}
        {/* Socials in outlined circular containers */}
        {socialLinks.length > 0 && (
          <div className="mt-5 flex justify-center gap-3">
            {socialLinks.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full border-2 border-black flex items-center justify-center hover:bg-black/5 transition-colors"
              >
                <SocialLinkIcon platform={link.platform} className="w-4 h-4" />
              </a>
            ))}
          </div>
        )}
      </header>
    )
  }

  /* ----- Blush ----- */
  /* Large rounded hero image, name LEFT-aligned (large), bio below, socials in outlined row */
  if (headerStyle === 'blush-split') {
    return (
      <header>
        {/* Large hero image */}
        {user.avatar_url && (
          <div className="relative w-full rounded-3xl overflow-hidden h-64 shadow-lg mb-6">
            <Image
              src={user.avatar_url}
              alt={displayName}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 896px"
              priority
            />
          </div>
        )}
        {/* Name - large, left-aligned */}
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight">{displayName}</h1>

        {/* Bio - left aligned */}
        {user.bio && (
          <p className="mt-2 text-sm md:text-base text-gray-700 mb-6 max-w-lg">
            {user.bio}
          </p>
        )}

        {/* Socials in outlined circles - separate row below */}
        {socialLinks.length > 0 && (
          <div className="flex gap-3">
            {socialLinks.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full border-2 border-black flex items-center justify-center hover:bg-black/5 transition-colors"
              >
                <SocialLinkIcon platform={link.platform} className="w-4 h-4" />
              </a>
            ))}
          </div>
        )}
      </header>
    )
  }

  /* ----- Midnight ----- */
  /* Full-bleed hero image with dark overlay, name + socials overlaid at CENTER */
  if (headerStyle === 'midnight-overlay') {
    return (
      <header className="relative w-full overflow-hidden" style={{ height: '700px' }}>
        {user.avatar_url ? (
          <Image
            src={user.avatar_url}
            alt={displayName}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 896px"
            priority
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-b from-gray-700 to-gray-900" />
        )}
        {/* Gradient overlay - heavy at bottom */}
        <div className="absolute inset-0 bg-black/20" />
        <div className="absolute bottom-0 inset-x-0 h-96" style={{ background: 'linear-gradient(to top, #1a1a1a, rgba(26, 26, 26, 0))' }} />

        {/* Name and socials at CENTER */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-center">{displayName}</h1>
          {socialLinks.length > 0 && (
            <div className="mt-6 flex justify-center gap-3">
              {socialLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/30 transition-colors"
                >
                  <SocialLinkIcon platform={link.platform} className="w-4 h-4" />
                </a>
              ))}
            </div>
          )}
        </div>
      </header>
    )
  }

  /* ----- Vivid ----- */
  /* Solid bg, large circular avatar centered, bold name centered, bio centered, socials in dark filled circles */
  if (headerStyle === 'vivid-centered') {
    return (
      <header className="text-center pt-4">
        {/* Circular avatar - larger */}
        <div className="mx-auto w-48 h-48 rounded-full overflow-hidden border-4 border-white shadow-xl mb-6">
          {user.avatar_url ? (
            <Image
              src={user.avatar_url}
              alt={displayName}
              width={192}
              height={192}
              className="w-full h-full object-cover"
              priority
            />
          ) : (
            <div className="w-full h-full bg-gray-300 flex items-center justify-center text-2xl font-bold text-gray-600">
              {displayName.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        {/* Name - larger and bolder */}
        <h1 className="mt-4 text-4xl md:text-5xl font-bold">{displayName}</h1>
        {/* Bio - larger text */}
        {user.bio && (
          <p className="mt-2 text-sm md:text-lg text-gray-700 max-w-md mx-auto">
            {user.bio}
          </p>
        )}
        {/* Socials in dark filled circles */}
        {socialLinks.length > 0 && (
          <div className="mt-5 flex justify-center gap-3">
            {socialLinks.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full bg-black/80 text-white flex items-center justify-center hover:bg-black transition-colors"
              >
                <SocialLinkIcon platform={link.platform} className="w-4 h-4" />
              </a>
            ))}
          </div>
        )}
      </header>
    )
  }

  return null
}
