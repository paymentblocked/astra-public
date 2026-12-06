'use client'

import { cn } from '@/lib/utils'
import type { StoreTemplate } from '@/lib/store-templates'

type TemplatePreviewCardProps = {
  template: StoreTemplate
  isSelected: boolean
  onClick: () => void
}

/**
 * Miniature phone-frame preview of each template.
 * Each renders a tiny representation of the actual storefront layout.
 */
export function TemplatePreviewCard({
  template,
  isSelected,
  onClick,
}: TemplatePreviewCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex-shrink-0 group cursor-pointer',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 rounded-2xl'
      )}
    >
      <div
        className={cn(
          'relative w-40 h-[280px] rounded-2xl overflow-hidden transition-all',
          isSelected
            ? 'ring-2 ring-black ring-offset-2 shadow-lg'
            : 'shadow-[0_1px_4px_rgba(0,0,0,0.08)] group-hover:shadow-md'
        )}
      >
        {template.id === 'horizon' && <HorizonPreview />}
        {template.id === 'linen' && <LinenPreview />}
        {template.id === 'blush' && <BlushPreview />}
        {template.id === 'midnight' && <MidnightPreview />}
        {template.id === 'vivid' && <VividPreview />}
      </div>
    </button>
  )
}

/**
 * Horizon: Full-bleed hero image (gray placeholder), name centered,
 * #f5f5f5 bg below with floating cards + indigo CTA, cards overlap hero
 */
function HorizonPreview() {
  return (
    <div className="h-full flex flex-col">
      {/* Hero image area - taller */}
      <div className="relative h-[55%] bg-gradient-to-b from-gray-500 to-gray-600 overflow-hidden">
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-black/20" />
        {/* Name centered */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="w-16 h-2 bg-white/90 mx-auto rounded-full" />
          <div className="mt-1.5 flex justify-center gap-1">
            <div className="w-3.5 h-3.5 rounded-full bg-white/25" />
            <div className="w-3.5 h-3.5 rounded-full bg-white/25" />
            <div className="w-3.5 h-3.5 rounded-full bg-white/25" />
          </div>
        </div>
        {/* Bottom gradient fade */}
        <div className="absolute bottom-0 inset-x-0 h-8 bg-gradient-to-t from-[#f5f5f5] to-transparent" />
      </div>
      {/* Gray body with floating cards - overlap */}
      <div className="flex-1 bg-[#f5f5f5] p-2 -mt-2 relative z-10 space-y-1.5">
        {/* Card 1 */}
        <div className="rounded p-1.5 shadow-sm bg-white">
          <div className="flex gap-1.5">
            <div className="w-7 h-7 rounded bg-gray-200 shrink-0" />
            <div className="flex-1">
              <div className="w-14 h-1.5 bg-gray-300 rounded-full" />
              <div className="w-10 h-1 bg-gray-200 mt-0.5 rounded-full" />
              <div className="w-6 h-1 bg-gray-300 mt-0.5 rounded-full" />
            </div>
          </div>
          <div className="mt-1.5 h-4 rounded bg-[#4f46e5] flex items-center justify-center">
            <div className="w-8 h-1 bg-white/80 rounded-full" />
          </div>
        </div>
        {/* Card 2 */}
        <div className="rounded p-1.5 shadow-sm bg-white">
          <div className="flex gap-1.5">
            <div className="w-7 h-7 rounded bg-gray-200 shrink-0" />
            <div className="flex-1">
              <div className="w-12 h-1.5 bg-gray-300 rounded-full" />
              <div className="w-8 h-1 bg-gray-200 mt-0.5 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Linen: Cream bg, large hero image,
 * italic name centered, socials in circles, warm card + dark CTA
 */
function LinenPreview() {
  return (
    <div className="h-full flex flex-col" style={{ background: '#f5f0ea' }}>
      {/* Hero image */}
      <div className="mx-2 mt-2 h-[35%] rounded-xl bg-gradient-to-br from-gray-400 to-gray-500 overflow-hidden shadow-sm" />
      {/* Italic name centered */}
      <div className="py-2 text-center">
        <div className="w-20 h-2.5 bg-gray-800/25 mx-auto rounded-full" />
        <div className="w-14 h-1 bg-gray-800/15 mx-auto mt-1 rounded-full" />
        <div className="mt-1.5 flex justify-center gap-1">
          <div className="w-3.5 h-3.5 rounded-full border-2 border-gray-800/30" />
          <div className="w-3.5 h-3.5 rounded-full border-2 border-gray-800/30" />
          <div className="w-3.5 h-3.5 rounded-full border-2 border-gray-800/30" />
        </div>
      </div>
      {/* Warm card */}
      <div className="mx-2 mb-2 rounded-lg p-1.5" style={{ background: '#ede4d7' }}>
        <div className="flex gap-1.5">
          <div className="w-8 h-8 rounded bg-gray-400/30 shrink-0" />
          <div className="flex-1">
            <div className="w-12 h-1.5 bg-gray-800/20 rounded-full" />
            <div className="w-16 h-1 bg-gray-800/10 mt-0.5 rounded-full" />
          </div>
        </div>
        <div className="mt-1.5 h-4 rounded bg-[#1a1a1a] flex items-center justify-center">
          <div className="w-8 h-1 bg-white/80 rounded-full" />
        </div>
      </div>
    </div>
  )
}

/**
 * Blush: Soft pink bg, large hero image,
 * name left + socials right, white cards with arrow
 */
function BlushPreview() {
  return (
    <div className="h-full flex flex-col" style={{ background: '#f5e6f0' }}>
      {/* Hero image */}
      <div className="mx-2 mt-2 h-[30%] rounded-xl bg-gradient-to-br from-gray-400 to-gray-500 overflow-hidden shadow-sm" />
      {/* Name left-aligned (large) */}
      <div className="px-2 pt-2">
        <div className="w-16 h-2.5 bg-gray-800/25 rounded-full" />
      </div>
      {/* Bio left-aligned */}
      <div className="px-2 mt-1">
        <div className="w-24 h-1 bg-gray-800/10 rounded-full" />
      </div>
      {/* Outlined socials in separate row */}
      <div className="px-2 mt-1.5 flex gap-1">
        <div className="w-3.5 h-3.5 rounded-full border-2 border-gray-800/20" />
        <div className="w-3.5 h-3.5 rounded-full border-2 border-gray-800/20" />
        <div className="w-3.5 h-3.5 rounded-full border-2 border-gray-800/20" />
        <div className="w-3.5 h-3.5 rounded-full border-2 border-gray-800/20" />
      </div>
      {/* Two card variants */}
      <div className="flex-1 px-2 pt-2 pb-2 space-y-1.5">
        {/* Compact horizontal card */}
        <div className="rounded p-1.5 bg-white flex items-center gap-1.5">
          <div className="w-6 h-6 rounded bg-gray-200 shrink-0" />
          <div className="flex-1">
            <div className="w-12 h-1.5 bg-gray-300 rounded-full" />
            <div className="w-8 h-1 bg-gray-200 mt-0.5 rounded-full" />
          </div>
          <div className="w-3 h-3 rounded-full bg-gray-300" />
        </div>
        {/* Vertical card with image */}
        <div className="rounded bg-white overflow-hidden">
          <div className="h-8 bg-gray-200" />
          <div className="p-1.5">
            <div className="w-14 h-1.5 bg-gray-300 rounded-full" />
            <div className="w-10 h-1 bg-gray-200 mt-0.5 rounded-full" />
            <div className="mt-1 h-3.5 rounded flex items-center justify-center" style={{ background: '#ec4899' }}>
              <div className="w-8 h-1 bg-white/80 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Midnight: Full-bleed dark hero, name at bottom,
 * dark cards with white CTA
 */
function MidnightPreview() {
  return (
    <div className="h-full flex flex-col" style={{ background: '#0a0a0a' }}>
      {/* Hero area with gradient - taller, name centered */}
      <div className="relative h-[55%] bg-gradient-to-b from-gray-600 to-gray-700 overflow-hidden">
        <div className="absolute inset-0 bg-black/20" />
        {/* Name + socials centered in hero */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="w-16 h-2 bg-white/90 mx-auto rounded-full" />
          <div className="mt-1.5 flex justify-center gap-1">
            <div className="w-3.5 h-3.5 rounded-full bg-white/25" />
            <div className="w-3.5 h-3.5 rounded-full bg-white/25" />
            <div className="w-3.5 h-3.5 rounded-full bg-white/25" />
            <div className="w-3.5 h-3.5 rounded-full bg-white/25" />
          </div>
        </div>
        {/* Heavy bottom gradient */}
        <div className="absolute bottom-0 inset-x-0 h-12 bg-gradient-to-t from-[#1a1a1a] to-transparent" />
      </div>
      {/* Dark cards */}
      <div className="flex-1 p-2 -mt-4 relative z-10 space-y-1.5">
        <div className="rounded p-1.5" style={{ background: '#2a2a2a' }}>
          <div className="flex gap-1.5">
            <div className="w-7 h-7 rounded bg-gray-600 shrink-0" />
            <div className="flex-1">
              <div className="w-14 h-1.5 bg-white/40 rounded-full" />
              <div className="w-10 h-1 bg-white/20 mt-0.5 rounded-full" />
            </div>
          </div>
          <div className="mt-1.5 h-4 rounded bg-white flex items-center justify-center">
            <div className="w-8 h-1 bg-gray-800/60 rounded-full" />
          </div>
        </div>
        <div className="rounded p-1.5" style={{ background: '#2a2a2a' }}>
          <div className="flex gap-1.5">
            <div className="w-7 h-7 rounded bg-gray-600 shrink-0" />
            <div className="flex-1">
              <div className="w-12 h-1.5 bg-white/40 rounded-full" />
              <div className="w-8 h-1 bg-white/20 mt-0.5 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Vivid: Solid pink bg, circular avatar centered,
 * centered name, socials in circles, pink card + pink CTA
 */
function VividPreview() {
  return (
    <div className="h-full flex flex-col" style={{ background: '#fbc8d4' }}>
      {/* Larger circular avatar with white border */}
      <div className="pt-4 flex justify-center">
        <div className="w-14 h-14 rounded-full bg-gray-400/60 border-2 border-white shadow-sm" />
      </div>
      {/* Centered name - larger */}
      <div className="py-2 text-center">
        <div className="w-20 h-3 bg-gray-800/25 mx-auto rounded-full" />
        <div className="w-24 h-1 bg-gray-800/12 mx-auto mt-1 rounded-full" />
        {/* Dark filled social circles */}
        <div className="mt-1.5 flex justify-center gap-1">
          <div className="w-3.5 h-3.5 rounded-full bg-gray-800/70" />
          <div className="w-3.5 h-3.5 rounded-full bg-gray-800/70" />
          <div className="w-3.5 h-3.5 rounded-full bg-gray-800/70" />
          <div className="w-3.5 h-3.5 rounded-full bg-gray-800/70" />
        </div>
      </div>
      {/* White card */}
      <div className="mx-2 mb-2 rounded-lg p-1.5 bg-white shadow-sm">
        <div className="flex gap-1.5">
          <div className="w-8 h-8 rounded bg-gray-200 shrink-0" />
          <div className="flex-1">
            <div className="w-14 h-1.5 bg-gray-800/20 rounded-full" />
            <div className="w-20 h-1 bg-gray-800/10 mt-0.5 rounded-full" />
            <div className="w-6 h-1 bg-gray-800/15 mt-0.5 rounded-full" />
          </div>
        </div>
        <div className="mt-1.5 h-4 rounded flex items-center justify-center" style={{ background: '#ec4899' }}>
          <div className="w-10 h-1 bg-white/80 rounded-full" />
        </div>
      </div>
    </div>
  )
}
