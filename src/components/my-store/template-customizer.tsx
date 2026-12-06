'use client'

import { useState, useEffect } from 'react'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { STORE_FONTS, getFontCssVar } from '@/lib/store-templates'

/**
 * Font options shown in the picker. The list and the name-to-CSS-variable
 * lookup live in lib/store-templates so server components can use them too;
 * both are re-exported here for existing imports.
 */
export const FONT_OPTIONS = STORE_FONTS
export { getFontCssVar }

// Validate hex color format
function isValidHex(color: string): boolean {
  return /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(color)
}

type ColorPickerSwatchProps = {
  color: string
  onColorChange: (color: string) => void
}

/**
 * Color swatch with popover color picker.
 * Click to open a hex color input to change the color.
 * Both swatches are identical in size and design.
 */
function ColorPickerSwatch({ color, onColorChange }: ColorPickerSwatchProps) {
  const [open, setOpen] = useState(false)
  const [hexInput, setHexInput] = useState(color)

  // Update local state when prop changes
  useEffect(() => {
    setHexInput(color)
  }, [color])

  // Handle hex input change
  const handleHexChange = (value: string) => {
    // Auto-add # if missing
    const formatted = value.startsWith('#') ? value : `#${value}`
    setHexInput(formatted)
    
    if (isValidHex(formatted)) {
      onColorChange(formatted)
    }
  }

  // Handle native color picker change
  const handleNativeColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newColor = e.target.value
    setHexInput(newColor)
    onColorChange(newColor)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'size-10 rounded-lg border-2 transition-all active:scale-95',
            open
              ? 'border-black ring-2 ring-black ring-offset-2'
              : 'border-gray-200 hover:border-gray-400',
            color === '#ffffff' && 'border-gray-200'
          )}
          style={{ backgroundColor: color }}
          aria-label={`Edit color ${color}`}
        />
      </PopoverTrigger>
      <PopoverContent className="w-56 p-3" align="start">
        <div className="space-y-3">
          <Label className="text-xs font-medium text-gray-500">Hex Color</Label>
          <div className="flex gap-2">
            {/* Native color picker */}
            <div className="relative">
              <input
                type="color"
                value={isValidHex(hexInput) ? hexInput : color}
                onChange={handleNativeColorChange}
                className="absolute inset-0 opacity-0 cursor-pointer size-9"
              />
              <div 
                className="size-9 rounded-md border border-gray-200 cursor-pointer"
                style={{ backgroundColor: isValidHex(hexInput) ? hexInput : color }}
              />
            </div>
            {/* Hex input */}
            <Input
              type="text"
              value={hexInput}
              onChange={(e) => handleHexChange(e.target.value)}
              placeholder="#000000"
              className={cn(
                'flex-1 font-mono text-sm uppercase',
                !isValidHex(hexInput) && hexInput !== color && 'border-red-400'
              )}
              maxLength={7}
            />
          </div>
          {/* Quick preset colors - grayscale focused */}
          <div className="flex gap-1.5 pt-1">
            {['#000000', '#374151', '#6b7280', '#9ca3af', '#d1d5db', '#e5e7eb', '#f3f4f6', '#ffffff'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setHexInput(preset)
                  onColorChange(preset)
                }}
                className={cn(
                  'size-6 rounded border transition-all',
                  preset === '#ffffff' ? 'border-gray-200' : 'border-transparent',
                  hexInput.toLowerCase() === preset.toLowerCase() && 'ring-1 ring-black ring-offset-1'
                )}
                style={{ backgroundColor: preset }}
                aria-label={`Select ${preset}`}
              />
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

type TemplateCustomizerProps = {
  primaryColor: string
  secondaryColor: string
  fontFamily: string
  onPrimaryColorChange: (color: string) => void
  onSecondaryColorChange: (color: string) => void
  onFontChange: (font: string) => void
}

/**
 * Customization controls for template styling.
 * Allows users to override the template's default colors and font.
 * Both color swatches open a color picker on click.
 */
export function TemplateCustomizer({
  primaryColor,
  secondaryColor,
  fontFamily,
  onPrimaryColorChange,
  onSecondaryColorChange,
  onFontChange,
}: TemplateCustomizerProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-8 sm:gap-16">
      {/* Colors Section - Two editable swatches */}
      <div className="space-y-3">
        <Label className="text-sm font-medium text-gray-500">Colors</Label>
        <div className="flex gap-3">
          <ColorPickerSwatch
            color={primaryColor}
            onColorChange={onPrimaryColorChange}
          />
          <ColorPickerSwatch
            color={secondaryColor}
            onColorChange={onSecondaryColorChange}
          />
        </div>
      </div>

      {/* Font Section */}
      <div className="space-y-3">
        <Label className="text-sm font-medium text-gray-500">Font</Label>
        <Select value={fontFamily} onValueChange={onFontChange}>
          <SelectTrigger className="w-48 border-gray-200">
            <SelectValue placeholder="Select a font" />
          </SelectTrigger>
          <SelectContent>
            {FONT_OPTIONS.map((font) => (
              <SelectItem key={font.value} value={font.value}>
                <span style={{ fontFamily: font.cssVar }}>{font.label}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
