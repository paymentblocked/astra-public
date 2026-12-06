'use client'

import { useState, useRef, useCallback } from 'react'
import { AvatarCropDialog } from '@/components/onboarding/avatar-crop-dialog'
import { uploadAvatar } from '@/lib/storage'
import { updateAvatarUrl } from '@/lib/actions/checklist'
import { User, Loader2, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB

type StepProfilePictureProps = {
  userId: string
  currentAvatarUrl?: string | null
  onComplete: () => void
}

export function StepProfilePicture({
  userId,
  currentAvatarUrl,
  onComplete,
}: StepProfilePictureProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [rawImageSrc, setRawImageSrc] = useState<string | null>(null)
  const [cropDialogOpen, setCropDialogOpen] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentAvatarUrl || null)
  const [croppedBlob, setCroppedBlob] = useState<Blob | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Click handler for upload area
  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  // File selection handler
  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Reset error
    setError(null)

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      setError('Image must be under 5MB')
      return
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file')
      return
    }

    // Create object URL and open crop dialog
    const objectUrl = URL.createObjectURL(file)
    setRawImageSrc(objectUrl)
    setCropDialogOpen(true)

    // Reset input so same file can be selected again
    e.target.value = ''
  }, [])

  // Crop complete handler
  const handleCropComplete = useCallback((blob: Blob) => {
    // Clean up previous preview URL
    if (previewUrl && previewUrl !== currentAvatarUrl) {
      URL.revokeObjectURL(previewUrl)
    }

    // Clean up raw image URL
    if (rawImageSrc) {
      URL.revokeObjectURL(rawImageSrc)
      setRawImageSrc(null)
    }

    // Create new preview URL and store blob
    const newPreviewUrl = URL.createObjectURL(blob)
    setPreviewUrl(newPreviewUrl)
    setCroppedBlob(blob)
    setCropDialogOpen(false)
  }, [previewUrl, currentAvatarUrl, rawImageSrc])

  // Close crop dialog
  const handleCropClose = useCallback(() => {
    if (rawImageSrc) {
      URL.revokeObjectURL(rawImageSrc)
      setRawImageSrc(null)
    }
    setCropDialogOpen(false)
  }, [rawImageSrc])

  // Confirm handler - upload and save
  const handleConfirm = useCallback(async () => {
    if (!croppedBlob) return

    setIsUploading(true)
    setError(null)

    try {
      // Upload avatar to storage
      const avatarUrl = await uploadAvatar(userId, croppedBlob)

      // Update avatar URL in database
      const result = await updateAvatarUrl(avatarUrl)
      if (result.error) {
        setError(result.error)
        return
      }

      // Clean up preview URL
      if (previewUrl && previewUrl !== currentAvatarUrl) {
        URL.revokeObjectURL(previewUrl)
      }

      // Signal completion
      onComplete()
    } catch (err) {
      console.error('[StepProfilePicture] Upload error:', err)
      setError('Failed to upload image. Please try again.')
    } finally {
      setIsUploading(false)
    }
  }, [croppedBlob, userId, previewUrl, currentAvatarUrl, onComplete])

  const hasNewImage = croppedBlob !== null
  const showPreview = previewUrl !== null

  return (
    <div className="flex flex-col md:flex-row md:items-start gap-6">
      {/* Left: Upload area and button */}
      <div className="flex-1 space-y-4">
        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* Primary action button */}
        <Button
          onClick={hasNewImage ? handleConfirm : handleUploadClick}
          disabled={isUploading}
          className="w-full bg-[#000000] hover:bg-[#1a1a1a] text-white py-6 text-base font-medium rounded-lg cursor-pointer active:scale-[0.98] transition-all"
        >
          {isUploading ? (
            <>
              <Loader2 className="size-4 animate-spin mr-2" />
              Uploading...
            </>
          ) : hasNewImage ? (
            'Save photo'
          ) : (
            'Choose a photo'
          )}
        </Button>

        {/* Lets the user pick another file once one is shown */}
        {showPreview && !isUploading && (
          <button
            onClick={handleUploadClick}
            className="text-sm text-[#000000] hover:underline font-medium w-full text-center cursor-pointer transition-all active:scale-[0.97]"
          >
            Pick a different photo
          </button>
        )}

        {/* Secondary save link */}
        {hasNewImage && (
          <button
            onClick={handleConfirm}
            disabled={isUploading}
            className="flex items-center gap-1 text-sm text-[#000000] hover:underline font-medium cursor-pointer transition-all active:scale-[0.97]"
          >
            Save and continue <ArrowRight className="w-4 h-4" />
          </button>
        )}

        {/* Error message */}
        {error && (
          <p className="text-sm text-red-500">{error}</p>
        )}
      </div>

      {/* Right: Preview illustration */}
      <div className="hidden md:flex items-center justify-center w-48 h-32">
        <div className="relative">
          {/* Profile card illustration */}
          <div className="w-36 h-24 bg-[#f8fafc] rounded-xl border border-[#e2e8f0] flex items-center gap-3 px-4">
            {/* Avatar */}
            <div className="w-14 h-14 rounded-full bg-[#f1f5f9] border-2 border-[#000000] flex items-center justify-center overflow-hidden shrink-0">
              {showPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="Profile preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-6 h-6 text-[#000000]" />
              )}
            </div>
            {/* Lines */}
            <div className="flex-1 space-y-2">
              <div className="h-2 w-16 bg-[#e2e8f0] rounded-full" />
              <div className="h-2 w-12 bg-[#e2e8f0] rounded-full" />
            </div>
          </div>
        </div>
      </div>

      {/* Crop dialog */}
      {rawImageSrc && (
        <AvatarCropDialog
          imageSrc={rawImageSrc}
          open={cropDialogOpen}
          onClose={handleCropClose}
          onCropComplete={handleCropComplete}
        />
      )}
    </div>
  )
}
