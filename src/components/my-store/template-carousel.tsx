'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { STORE_TEMPLATES } from '@/lib/store-templates'
import { TemplatePreviewCard } from '@/components/my-store/template-preview-card'

type TemplateCarouselProps = {
  selectedId: string
  onSelect: (templateId: string) => void
}

/**
 * 5-card perspective carousel.
 * The selected template is centered and full-size.
 * Two templates on each side are progressively shrunk and faded.
 */
export function TemplateCarousel({ selectedId, onSelect }: TemplateCarouselProps) {
  // Handle legacy template IDs that no longer exist (classic, minimal, bold, creator)
  // If template not found, default to first template (Horizon)
  const currentIndex = STORE_TEMPLATES.findIndex((t) => t.id === selectedId)
  const safeIndex = currentIndex === -1 ? 0 : currentIndex
  const selectedTemplate = STORE_TEMPLATES[safeIndex]

  const navigate = (direction: 'left' | 'right') => {
    const newIndex =
      direction === 'left'
        ? Math.max(0, safeIndex - 1)
        : Math.min(STORE_TEMPLATES.length - 1, safeIndex + 1)
    onSelect(STORE_TEMPLATES[newIndex].id)
  }

  // Build visible slots: up to 2 left, center, up to 2 right
  const slots: { template: (typeof STORE_TEMPLATES)[number]; offset: number }[] = []
  for (let i = 0; i < STORE_TEMPLATES.length; i++) {
    const offset = i - safeIndex
    if (offset >= -2 && offset <= 2) {
      slots.push({ template: STORE_TEMPLATES[i], offset })
    }
  }

  return (
    <div className="w-full space-y-5">
      {/* Carousel track */}
      <div className="relative flex items-center justify-center h-[340px] overflow-hidden">
        {slots.map(({ template, offset }) => {
          const isCenter = offset === 0
          const absOffset = Math.abs(offset)

          // Scale: center=1, 1 away=0.75, 2 away=0.6
          const scale = isCenter ? 1 : absOffset === 1 ? 0.75 : 0.6
          // Horizontal shift
          const translateX = offset * 160
          // Z-index: center on top
          const zIndex = 10 - absOffset
          // Opacity: further items more faded
          const opacity = isCenter ? 1 : absOffset === 1 ? 0.7 : 0.45

          return (
            <div
              key={template.id}
              className="absolute transition-all duration-300 ease-out cursor-pointer"
              style={{
                transform: `translateX(${translateX}px) scale(${scale})`,
                zIndex,
                opacity,
              }}
              onClick={() => onSelect(template.id)}
            >
              <TemplatePreviewCard
                template={template}
                isSelected={isCenter}
                onClick={() => onSelect(template.id)}
              />
            </div>
          )
        })}
      </div>

      {/* Navigation controls with template name */}
      <div className="flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => navigate('left')}
          disabled={safeIndex <= 0}
          className="p-2 text-gray-500 hover:text-black transition-all active:scale-90 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          aria-label="Previous template"
        >
          <ChevronLeft className="size-5" />
        </button>
        <span className="text-sm font-medium text-black min-w-28 text-center">
          {selectedTemplate.name}
        </span>
        <button
          type="button"
          onClick={() => navigate('right')}
          disabled={safeIndex >= STORE_TEMPLATES.length - 1}
          className="p-2 text-gray-500 hover:text-black transition-all active:scale-90 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          aria-label="Next template"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
    </div>
  )
}
