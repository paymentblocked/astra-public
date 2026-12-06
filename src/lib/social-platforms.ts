export const SOCIAL_PLATFORMS = [
  // Social media
  {
    id: 'twitter',
    label: 'X (Twitter)',
    icon: 'Twitter',
    placeholder: 'https://x.com/username',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    icon: 'Instagram',
    placeholder: 'https://instagram.com/username',
  },
  {
    id: 'threads',
    label: 'Threads',
    icon: 'AtSign',
    placeholder: 'https://threads.net/@username',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    icon: 'Facebook',
    placeholder: 'https://facebook.com/username',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    icon: 'Music2',
    placeholder: 'https://tiktok.com/@username',
  },
  {
    id: 'snapchat',
    label: 'Snapchat',
    icon: 'Ghost',
    placeholder: 'https://snapchat.com/add/username',
  },
  // Video
  {
    id: 'youtube',
    label: 'YouTube',
    icon: 'Youtube',
    placeholder: 'https://youtube.com/@channel',
  },
  {
    id: 'twitch',
    label: 'Twitch',
    icon: 'Twitch',
    placeholder: 'https://twitch.tv/username',
  },
  // Professional
  {
    id: 'linkedin',
    label: 'LinkedIn',
    icon: 'Linkedin',
    placeholder: 'https://linkedin.com/in/username',
  },
  // Creative
  {
    id: 'pinterest',
    label: 'Pinterest',
    icon: 'Pin',
    placeholder: 'https://pinterest.com/username',
  },
  {
    id: 'spotify',
    label: 'Spotify',
    icon: 'Music',
    placeholder: 'https://open.spotify.com/artist/id',
  },
  {
    id: 'patreon',
    label: 'Patreon',
    icon: 'Heart',
    placeholder: 'https://patreon.com/username',
  },
  {
    id: 'substack',
    label: 'Substack',
    icon: 'FileText',
    placeholder: 'https://username.substack.com',
  },
  // Tech
  {
    id: 'github',
    label: 'GitHub',
    icon: 'Github',
    placeholder: 'https://github.com/username',
  },
  {
    id: 'discord',
    label: 'Discord',
    icon: 'MessageCircle',
    placeholder: 'https://discord.gg/invite-code',
  },
  // General
  {
    id: 'website',
    label: 'Website',
    icon: 'Globe',
    placeholder: 'https://example.com',
  },
]

export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number]['id']
