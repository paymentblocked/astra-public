import { cn } from '@/lib/utils'

type IPhonePreviewProps = {
  children: React.ReactNode
  className?: string
}

/**
 * iPhone-framed preview wrapper for the store preview.
 * Sticky position when scrolling, hidden on mobile.
 */
/**
 * Scale factor: frame inner is 268×558 (280-12 border, 570-12 border).
 * Content renders at 375×812 (iPhone viewport) and is scaled to fit.
 * 268/375 ≈ 0.7147 → use 0.715
 */
const SCALE = 268 / 375

export function IPhonePreview({ children, className }: IPhonePreviewProps) {
  return (
    <div className={cn('sticky top-6', className)}>
      {/* iPhone frame with thick black border */}
      <div className="rounded-[2.5rem] border-[6px] border-black overflow-hidden bg-white w-[280px] h-[570px] shadow-xl">
        {/* Content area - scales children from 375×812 to fit frame */}
        <div className="h-full overflow-hidden rounded-[2rem]">
          <div
            className="origin-top-left"
            style={{
              width: 375,
              height: 812,
              transform: `scale(${SCALE})`,
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
