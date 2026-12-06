'use client'

import { useState, useEffect } from 'react'
import { TemplateCarousel } from '@/components/my-store/template-carousel'
import { TemplateCustomizer } from '@/components/my-store/template-customizer'
import { Button } from '@/components/ui/button'
import { updateStoreDesign } from '@/lib/actions/store-settings'
import { getTemplateById } from '@/lib/store-templates'
import { toast } from 'sonner'

type EditDesignTabProps = {
  initialTemplateId: string
  initialPrimaryColor: string
  initialSecondaryColor: string
  initialFontFamily: string
  onPreviewChange: (settings: {
    templateId: string
    primaryColor: string
    secondaryColor: string
    fontFamily: string
  }) => void
}

/**
 * Design tab content.
 * Allows users to select a template and customize colors/fonts.
 * Changes are previewed live and saved on button click.
 */
export function EditDesignTab({
  initialTemplateId,
  initialPrimaryColor,
  initialSecondaryColor,
  initialFontFamily,
  onPreviewChange,
}: EditDesignTabProps) {
  const [templateId, setTemplateId] = useState(initialTemplateId)
  const [primaryColor, setPrimaryColor] = useState(initialPrimaryColor)
  const [secondaryColor, setSecondaryColor] = useState(initialSecondaryColor)
  const [fontFamily, setFontFamily] = useState(initialFontFamily)
  const [isSaving, setIsSaving] = useState(false)
  const [hasChanges, setHasChanges] = useState(false)

  // Track if there are unsaved changes
  useEffect(() => {
    const changed =
      templateId !== initialTemplateId ||
      primaryColor !== initialPrimaryColor ||
      secondaryColor !== initialSecondaryColor ||
      fontFamily !== initialFontFamily
    setHasChanges(changed)
  }, [templateId, primaryColor, secondaryColor, fontFamily, initialTemplateId, initialPrimaryColor, initialSecondaryColor, initialFontFamily])

  // Notify parent of preview changes
  useEffect(() => {
    onPreviewChange({ templateId, primaryColor, secondaryColor, fontFamily })
  }, [templateId, primaryColor, secondaryColor, fontFamily, onPreviewChange])

  // Handle template selection
  // Changing templates discards the previous customizations
  function handleTemplateSelect(newTemplateId: string) {
    setTemplateId(newTemplateId)

    // Reset to template defaults when switching templates
    const template = getTemplateById(newTemplateId)
    if (template) {
      setPrimaryColor(template.styles.defaultAccent)
      setSecondaryColor(template.styles.defaultCardBg)
      setFontFamily(template.styles.defaultFont)
    }
  }

  // Save design settings
  async function handleSave() {
    setIsSaving(true)
    const result = await updateStoreDesign({
      template_id: templateId,
      accent_color: primaryColor,
      card_bg_color: secondaryColor,
      font_family: fontFamily,
    })
    setIsSaving(false)

    if (result.success) {
      toast.success('Design settings saved')
      setHasChanges(false)
    } else {
      toast.error(result.error || 'Failed to save settings')
    }
  }

  // Cancel changes
  function handleCancel() {
    setTemplateId(initialTemplateId)
    setPrimaryColor(initialPrimaryColor)
    setSecondaryColor(initialSecondaryColor)
    setFontFamily(initialFontFamily)
  }

  return (
    <div className="space-y-8">
      {/* Template Selection */}
      <div className="space-y-4">
        <TemplateCarousel
          selectedId={templateId}
          onSelect={handleTemplateSelect}
        />
      </div>

      {/* Customization */}
      <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6">
        <TemplateCustomizer
          primaryColor={primaryColor}
          secondaryColor={secondaryColor}
          fontFamily={fontFamily}
          onPrimaryColorChange={setPrimaryColor}
          onSecondaryColorChange={setSecondaryColor}
          onFontChange={setFontFamily}
        />
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-3">
        <Button
          variant="outline"
          onClick={handleCancel}
          disabled={isSaving || !hasChanges}
          className="border-gray-200 text-black hover:bg-gray-50 px-8"
        >
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          disabled={isSaving || !hasChanges}
          className="bg-black hover:bg-gray-800 text-white px-8"
        >
          {isSaving ? 'Saving...' : 'Save'}
        </Button>
      </div>
    </div>
  )
}
