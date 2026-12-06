import {
  Twitter,
  Instagram,
  Youtube,
  Music2,
  Linkedin,
  Github,
  Globe,
} from 'lucide-react'

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  twitter: Twitter,
  instagram: Instagram,
  youtube: Youtube,
  tiktok: Music2,
  linkedin: Linkedin,
  github: Github,
  website: Globe,
}

/**
 * Renders the appropriate icon for a social platform.
 * Falls back to Globe icon for unknown platforms.
 */
export function SocialLinkIcon({
  platform,
  className = 'w-5 h-5',
}: {
  platform: string
  className?: string
}) {
  const Icon = iconMap[platform] ?? Globe
  return <Icon className={className} />
}
