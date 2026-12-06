import { ProfileHeader } from '@/components/storefront/profile-header'
import { getTemplateById, getDefaultTemplate, getFontCssVar } from '@/lib/store-templates'

type SocialLink = {
  id: string
  platform: string
  url: string
}

type HeaderPreviewContentProps = {
  displayName: string | null
  avatarUrl: string | null
  bio: string | null
  accentColor: string
  socialLinks: SocialLink[]
  templateId: string
  fontFamily?: string
}

/**
 * Scaled-down header preview for the iPhone preview.
 * Reuses actual storefront ProfileHeader component with CSS theming.
 * Used on the Edit Header page to show header changes only (no product cards).
 */
export function HeaderPreviewContent({
  displayName,
  avatarUrl,
  bio,
  accentColor,
  socialLinks,
  templateId,
  fontFamily,
}: HeaderPreviewContentProps) {
  const template = getTemplateById(templateId) || getDefaultTemplate()
  const { styles } = template

  const themeVars = {
    '--store-accent': accentColor,
    backgroundColor: styles.defaultBackground,
    color: styles.defaultTextColor,
    fontFamily: getFontCssVar(fontFamily),
  } as React.CSSProperties

  // Match the main store preview layout: scrollable from top, not centered
  const needsOverlap = styles.layout === 'horizon' || styles.layout === 'midnight'

  return (
    <div
      className="w-[375px] h-[812px] overflow-y-auto overflow-x-hidden scrollbar-hidden"
      style={themeVars}
    >
      {needsOverlap ? (
        <ProfileHeader
          user={{
            display_name: displayName,
            avatar_url: avatarUrl,
            bio: bio,
          }}
          socialLinks={socialLinks}
          headerStyle={styles.headerStyle}
          accentColor={accentColor}
        />
      ) : (
        <div className="px-4 py-4">
          <ProfileHeader
            user={{
              display_name: displayName,
              avatar_url: avatarUrl,
              bio: bio,
            }}
            socialLinks={socialLinks}
            headerStyle={styles.headerStyle}
            accentColor={accentColor}
          />
        </div>
      )}
    </div>
  )
}
