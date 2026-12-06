import { notFound } from 'next/navigation'
import { getUserByUsername } from '@/lib/queries/storefront'
import { getTemplateById, getDefaultTemplate, getFontCssVar } from '@/lib/store-templates'

/**
 * Adjust brightness of a hex color by a given amount.
 * Positive values lighten, negative values darken.
 */
function adjustBrightness(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16)
  const r = Math.min(255, Math.max(0, (num >> 16) + amount))
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amount))
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + amount))
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`
}

/**
 * Theme injection layout for /{username} storefront pages.
 * Fetches user data and sets CSS custom properties for dynamic theming.
 * Derives hover and light accent variants from the base accent color.
 * Applies the user's selected font family.
 * Returns 404 for invalid usernames.
 */
export default async function StorefrontLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ username: string }>
}) {
  const { username } = await params
  const user = await getUserByUsername(username)

  if (!user) notFound()

  const template = user.template_id
    ? getTemplateById(user.template_id) || getDefaultTemplate()
    : getDefaultTemplate()
  const { styles } = template

  const accent = user.accent_color || styles.defaultAccent

  const themeVars = {
    '--store-accent': accent,
    '--store-accent-hover': adjustBrightness(accent, -20),
    '--store-accent-light': adjustBrightness(accent, 90),
    fontFamily: getFontCssVar(user.font_family),
    backgroundColor: styles.defaultBackground,
    color: styles.defaultTextColor,
  } as React.CSSProperties

  return (
    <div style={themeVars} className="min-h-screen">
      {children}
    </div>
  )
}
