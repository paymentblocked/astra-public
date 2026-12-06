/**
 * Store template definitions
 * Each template provides a complete visual style including layout, headers, and cards.
 *
 * Horizon  - Full-bleed hero, name at top, purple CTA
 * Linen    - Cream bg, large hero, italic serif, dark CTA
 * Blush    - Pastel pink, hero image, name left + socials right
 * Midnight - Full-bleed dark hero, dark cards, white CTA
 * Vivid    - Solid pink bg, circular avatar, pink CTA
 */

export type TemplateLayout = 'horizon' | 'linen' | 'blush' | 'midnight' | 'vivid'
export type HeaderStyle = 'horizon-overlay' | 'linen-centered' | 'blush-split' | 'midnight-overlay' | 'vivid-centered'
export type CardStyle = 'horizon-floating' | 'linen-warm' | 'blush-light' | 'midnight-dark' | 'vivid-pink'

export type StoreTemplate = {
  id: string
  name: string
  description: string
  styles: {
    layout: TemplateLayout
    headerStyle: HeaderStyle
    cardStyle: CardStyle
    defaultAccent: string
    defaultFont: string
    /** Page background color */
    defaultBackground: string
    /** Card background color */
    defaultCardBg: string
    /** Primary text color for the page body (below hero) */
    defaultTextColor: string
    /** CTA button background */
    defaultCtaBg: string
    /** CTA button text color */
    defaultCtaText: string
  }
}

export const STORE_TEMPLATES: StoreTemplate[] = [
  {
    id: 'horizon',
    name: 'Horizon',
    description: 'Full-bleed hero with floating product cards',
    styles: {
      layout: 'horizon',
      headerStyle: 'horizon-overlay',
      cardStyle: 'horizon-floating',
      defaultAccent: '#4f46e5',
      defaultFont: 'Inter',
      defaultBackground: '#f5f5f5',
      defaultCardBg: '#ffffff',
      defaultTextColor: '#1a1a1a',
      defaultCtaBg: '#4f46e5',
      defaultCtaText: '#ffffff',
    },
  },
  {
    id: 'linen',
    name: 'Linen',
    description: 'Elegant cream with italic serif typography',
    styles: {
      layout: 'linen',
      headerStyle: 'linen-centered',
      cardStyle: 'linen-warm',
      defaultAccent: '#8a7a5e',
      defaultFont: 'Fraunces',
      defaultBackground: '#f5f0ea',
      defaultCardBg: '#ede4d7',
      defaultTextColor: '#1a1a1a',
      defaultCtaBg: '#1a1a1a',
      defaultCtaText: '#ffffff',
    },
  },
  {
    id: 'blush',
    name: 'Blush',
    description: 'Soft pastel pink with editorial cards',
    styles: {
      layout: 'blush',
      headerStyle: 'blush-split',
      cardStyle: 'blush-light',
      defaultAccent: '#ec4899',
      defaultFont: 'DM Serif Display',
      defaultBackground: '#f5e6f0',
      defaultCardBg: '#ffffff',
      defaultTextColor: '#1a1a1a',
      defaultCtaBg: '#ec4899',
      defaultCtaText: '#ffffff',
    },
  },
  {
    id: 'midnight',
    name: 'Midnight',
    description: 'Dark theme with full-bleed hero',
    styles: {
      layout: 'midnight',
      headerStyle: 'midnight-overlay',
      cardStyle: 'midnight-dark',
      defaultAccent: '#ffffff',
      defaultFont: 'Noto Serif Display',
      defaultBackground: '#1a1a1a',
      defaultCardBg: '#2a2a2a',
      defaultTextColor: '#ffffff',
      defaultCtaBg: '#ffffff',
      defaultCtaText: '#0a0a0a',
    },
  },
  {
    id: 'vivid',
    name: 'Vivid',
    description: 'Vibrant pink with centered circular avatar',
    styles: {
      layout: 'vivid',
      headerStyle: 'vivid-centered',
      cardStyle: 'vivid-pink',
      defaultAccent: '#ec4899',
      defaultFont: 'Inter',
      defaultBackground: '#fbc8d4',
      defaultCardBg: '#ffffff',
      defaultTextColor: '#1a1a1a',
      defaultCtaBg: '#ec4899',
      defaultCtaText: '#ffffff',
    },
  },
]

/**
 * Fonts offered in the store font picker.
 * `value` is what gets stored in users.font_family; `cssVar` is the custom
 * property that next/font defines for that family in the root layout.
 */
export const STORE_FONTS = [
  { value: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans', style: 'font-sans', cssVar: 'var(--font-plus-jakarta-sans)' },
  { value: 'Fraunces', label: 'Fraunces', style: 'font-serif', cssVar: 'var(--font-fraunces)' },
  { value: 'Noto Serif Display', label: 'Noto Serif Display', style: 'font-serif', cssVar: 'var(--font-noto-serif-display)' },
  { value: 'DM Serif Display', label: 'DM Serif Display', style: 'font-serif', cssVar: 'var(--font-dm-serif-display)' },
  { value: 'Inter', label: 'Inter', style: 'font-sans', cssVar: 'var(--font-inter)' },
] as const

/** Font used when no font is stored, or the stored name is not in STORE_FONTS. */
export const DEFAULT_STORE_FONT = 'DM Serif Display'

/**
 * Turn a stored font name into one the picker knows.
 * Missing values and names that are no longer offered (for example a label
 * saved by an earlier version of the picker) become DEFAULT_STORE_FONT.
 */
export function resolveStoreFont(fontFamily: string | null | undefined): string {
  const font = STORE_FONTS.find((f) => f.value === fontFamily)
  return font ? font.value : DEFAULT_STORE_FONT
}

/**
 * CSS font-family value for a stored font name.
 * Unknown names resolve the same way as resolveStoreFont.
 */
export function getFontCssVar(fontFamily: string | null | undefined): string {
  const name = resolveStoreFont(fontFamily)
  const font = STORE_FONTS.find((f) => f.value === name) ?? STORE_FONTS[0]
  return font.cssVar
}

/**
 * Get a template by ID
 */
export function getTemplateById(id: string): StoreTemplate | undefined {
  return STORE_TEMPLATES.find((t) => t.id === id)
}

/**
 * Get the default template (Horizon)
 */
export function getDefaultTemplate(): StoreTemplate {
  return STORE_TEMPLATES.find((t) => t.id === 'horizon') || STORE_TEMPLATES[0]
}
