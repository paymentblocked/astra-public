import Image from 'next/image'
import { cn } from '@/lib/utils'

type LogoProps = {
  size?: 'sm' | 'md' | 'lg' | 'xl'
  variant?: 'default' | 'white'
  showText?: boolean
  className?: string
}

const sizes = {
  sm: { icon: 28, text: 'text-lg' },
  md: { icon: 36, text: 'text-xl' },
  lg: { icon: 48, text: 'text-2xl' },
  xl: { icon: 64, text: 'text-3xl' },
}

/**
 * Astra logo component with optional text.
 * Uses /logo.png for default (black) and /logo-white.png for white variant
 */
export function Logo({ size = 'md', variant = 'default', showText = true, className }: LogoProps) {
  const { icon, text } = sizes[size]
  const logoSrc = variant === 'white' ? '/logo-white.png' : '/logo.png'

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <Image
        src={logoSrc}
        alt="Astra"
        width={icon}
        height={icon}
        className="translate-y-[1px]"
      />
      {showText && (
        <span className={cn(
          'font-semibold tracking-tight',
          text,
          variant === 'white' ? 'text-white' : 'text-black'
        )}>
          Astra
        </span>
      )}
    </div>
  )
}
