import { createClient } from '@/lib/supabase/client'
import * as tus from 'tus-js-client'

// ── File validation constants ───────────────────────────────────────

export const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB

export const ALLOWED_FILE_TYPES = [
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
  'image/jpeg',
  'image/png',
  'image/gif',
  'video/mp4',
  'audio/mpeg',
  'audio/mp3',
  'application/epub+zip',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]

/**
 * Validate a product file before upload.
 * Checks file size (max 50MB) and MIME type against allowed list.
 */
export function validateProductFile(
  file: File
): { valid: boolean; error?: string } {
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: 'File must be under 50MB' }
  }
  if (!ALLOWED_FILE_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: `File type "${file.type || 'unknown'}" is not allowed`,
    }
  }
  return { valid: true }
}

/**
 * Upload a product file using TUS resumable upload protocol.
 * Supports progress tracking via onProgress callback and automatic retry.
 * Files are stored under {userId}/{timestamp}-{filename} in the product-files bucket.
 */
export async function uploadProductFileResumable(
  userId: string,
  file: File,
  onProgress: (percentage: number) => void
): Promise<{
  path: string
  fileName: string
  fileSize: number
  mimeType: string
}> {
  const supabase = createClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) throw new Error('Not authenticated')

  // Validate file first
  const validation = validateProductFile(file)
  if (!validation.valid) throw new Error(validation.error)

  const fileName = `${userId}/${Date.now()}-${file.name}`

  return new Promise((resolve, reject) => {
    const upload = new tus.Upload(file, {
      endpoint: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/upload/resumable`,
      retryDelays: [0, 3000, 5000, 10000, 20000],
      headers: {
        authorization: `Bearer ${session.access_token}`,
        'x-upsert': 'false',
      },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      metadata: {
        bucketName: 'product-files',
        objectName: fileName,
        contentType: file.type,
        cacheControl: '3600',
      },
      chunkSize: 6 * 1024 * 1024, // 6MB chunks
      onError: (error) => reject(error),
      onProgress: (bytesUploaded, bytesTotal) => {
        const percentage = Math.round((bytesUploaded / bytesTotal) * 100)
        onProgress(percentage)
      },
      onSuccess: () =>
        resolve({
          path: fileName,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type,
        }),
    })

    upload.start()
  })
}

/**
 * Upload a cropped avatar image to the 'avatars' public bucket.
 * Files are stored under {userId}/avatar-{timestamp}.jpg.
 * Uses upsert so re-uploads overwrite the previous avatar.
 */
export async function uploadAvatar(
  userId: string,
  blob: Blob
): Promise<string> {
  const supabase = createClient()
  const fileName = `${userId}/avatar-${Date.now()}.jpg`

  const { data, error } = await supabase.storage
    .from('avatars')
    .upload(fileName, blob, {
      cacheControl: '3600',
      upsert: true,
      contentType: 'image/jpeg',
    })

  if (error) throw new Error('Avatar upload failed')

  const {
    data: { publicUrl },
  } = supabase.storage.from('avatars').getPublicUrl(data.path)

  return publicUrl
}

/**
 * Upload a cover image to the 'covers' public bucket.
 * Files are stored under {userId}/cover-{timestamp}.jpg.
 * Uses upsert so re-uploads overwrite the previous cover.
 */
export async function uploadCoverImage(
  userId: string,
  blob: Blob
): Promise<string> {
  const supabase = createClient()
  const fileName = `${userId}/cover-${Date.now()}.jpg`

  const { data, error } = await supabase.storage
    .from('covers')
    .upload(fileName, blob, {
      cacheControl: '3600',
      upsert: true,
      contentType: 'image/jpeg',
    })

  if (error) throw new Error('Cover image upload failed')

  const {
    data: { publicUrl },
  } = supabase.storage.from('covers').getPublicUrl(data.path)

  return publicUrl
}

/**
 * Upload a product file to the 'product-files' private bucket.
 * Files are stored under {userId}/{originalFilename}.
 * Returns both the storage path and a signed URL for download.
 */
export async function uploadProductFile(
  userId: string,
  file: File
): Promise<{ path: string; url: string }> {
  const supabase = createClient()
  const fileName = `${userId}/${Date.now()}-${file.name}`

  const { data, error } = await supabase.storage
    .from('product-files')
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    })

  if (error) throw new Error('Product file upload failed')

  // Create a signed URL valid for 1 hour (3600 seconds)
  const { data: signedData, error: signedError } = await supabase.storage
    .from('product-files')
    .createSignedUrl(data.path, 3600)

  if (signedError || !signedData?.signedUrl) {
    throw new Error('Failed to create signed URL for product file')
  }

  return { path: data.path, url: signedData.signedUrl }
}
