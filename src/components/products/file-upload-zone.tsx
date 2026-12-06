'use client'

import { useState, useCallback, useRef } from 'react'
import {
  uploadProductFileResumable,
  validateProductFile,
} from '@/lib/storage'
import { addProductFile, removeProductFile } from '@/lib/actions/products'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { FileUp, X, File, Loader2 } from 'lucide-react'
import type { ProductFile } from '@/types/products'

type Props = {
  productId: string
  userId: string
  initialFiles?: ProductFile[]
  onFilesChange?: (files: ProductFile[]) => void
}

export function FileUploadZone({
  productId,
  userId,
  initialFiles = [],
  onFilesChange,
}: Props) {
  const [files, setFiles] = useState<ProductFile[]>(initialFiles)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      setError(null)

      // Client-side validation
      const validation = validateProductFile(file)
      if (!validation.valid) {
        setError(validation.error || 'Invalid file')
        e.target.value = ''
        return
      }

      setUploading(true)
      setProgress(0)

      try {
        // Upload file with progress
        const uploadResult = await uploadProductFileResumable(
          userId,
          file,
          setProgress
        )

        // Attach to product in database
        const attachResult = await addProductFile(productId, uploadResult)

        if (attachResult.error) {
          setError(attachResult.error)
        } else if (attachResult.fileId) {
          const newFile: ProductFile = {
            id: attachResult.fileId,
            product_id: productId,
            file_name: uploadResult.fileName,
            file_path: uploadResult.path,
            file_size: uploadResult.fileSize,
            mime_type: uploadResult.mimeType,
            created_at: new Date().toISOString(),
          }
          const updatedFiles = [...files, newFile]
          setFiles(updatedFiles)
          onFilesChange?.(updatedFiles)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Upload failed')
      } finally {
        setUploading(false)
        setProgress(0)
        e.target.value = ''
      }
    },
    [userId, productId, files, onFilesChange]
  )

  const handleRemove = useCallback(
    async (fileId: string) => {
      setDeletingId(fileId)
      setError(null)

      const result = await removeProductFile(fileId)

      if (result.error) {
        setError(result.error)
      } else {
        const updatedFiles = files.filter((f) => f.id !== fileId)
        setFiles(updatedFiles)
        onFilesChange?.(updatedFiles)
      }

      setDeletingId(null)
    },
    [files, onFilesChange]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      const file = e.dataTransfer.files[0]
      if (file && inputRef.current) {
        const dt = new DataTransfer()
        dt.items.add(file)
        inputRef.current.files = dt.files
        inputRef.current.dispatchEvent(new Event('change', { bubbles: true }))
      }
    },
    []
  )

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return 'Unknown size'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div className="space-y-3">
      {/* Upload zone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className="shadow-md rounded-lg p-6 text-center cursor-pointer hover:shadow-lg hover:bg-gray-50 transition-colors"
        onClick={() => inputRef.current?.click()}
      >
        {uploading ? (
          <div className="space-y-3">
            <Loader2 className="size-8 mx-auto animate-spin text-black" />
            <Progress value={progress} className="w-full max-w-xs mx-auto" />
            <p className="text-sm text-muted-foreground">
              {progress}% uploaded
            </p>
          </div>
        ) : (
          <>
            <FileUp className="size-8 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">
              Drag and drop or click to upload
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Max 50MB. PDF, ZIP, images, video, audio supported.
            </p>
          </>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        className="hidden"
        onChange={handleFileSelect}
        disabled={uploading}
      />

      {/* Error message */}
      {error && <p className="text-sm text-destructive">{error}</p>}

      {/* File list */}
      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((file) => (
            <div
              key={file.id}
              className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg"
            >
              <File className="size-5 text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {file.file_name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(file.file_size)}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0"
                onClick={() => handleRemove(file.id)}
                disabled={deletingId === file.id}
              >
                {deletingId === file.id ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <X className="size-4" />
                )}
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
