'use client'

import { useState } from 'react'
import { Download, Loader2, AlertCircle, Package } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getSignedDownloadUrl } from '@/lib/actions/downloads'
import type { DownloadableFile } from '@/types/purchases'

interface FileDownloadListProps {
  files: DownloadableFile[]
  accessToken: string
  purchaseId: string
  accentColor: string
}

function formatFileSize(bytes: number | null): string {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function FileDownloadList({
  files,
  accessToken,
  purchaseId,
  accentColor,
}: FileDownloadListProps) {
  const [loadingFile, setLoadingFile] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [downloadCounts, setDownloadCounts] = useState<Record<string, number>>(
    Object.fromEntries(files.map((f) => [f.id, f.remaining_downloads]))
  )

  async function handleDownload(fileId: string) {
    setError(null)
    setLoadingFile(fileId)

    try {
      const result = await getSignedDownloadUrl(fileId, accessToken)

      if (!result.success) {
        setError(result.error)
        return
      }

      // Update local count
      setDownloadCounts((prev) => ({
        ...prev,
        [fileId]: Math.max(0, (prev[fileId] ?? 0) - 1),
      }))

      // Trigger download
      window.location.href = result.url
    } catch {
      setError('Failed to start download. Please try again.')
    } finally {
      setLoadingFile(null)
    }
  }

  return (
    <div className="space-y-4">
      <h3 className="font-semibold">Your Downloads</h3>

      {error && (
        <div className="flex items-center gap-2 p-3 text-sm bg-destructive/10 text-destructive rounded-lg">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
          <button
            onClick={() => setError(null)}
            className="ml-auto text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="divide-y rounded-lg border">
        {files.map((file) => {
          const remaining = downloadCounts[file.id] ?? 0
          const isExhausted = remaining <= 0

          return (
            <div
              key={file.id}
              className="flex items-center justify-between p-4"
            >
              <div className="min-w-0 flex-1">
                <p className="font-medium truncate">{file.file_name}</p>
                <p className="text-sm text-muted-foreground">
                  {formatFileSize(file.file_size)}
                  {' '}
                  <span className={isExhausted ? 'text-destructive' : ''}>
                    ({remaining} download{remaining !== 1 ? 's' : ''} remaining)
                  </span>
                </p>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDownload(file.id)}
                disabled={loadingFile === file.id || isExhausted}
                className="ml-4 shrink-0"
              >
                {loadingFile === file.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isExhausted ? (
                  'Limit reached'
                ) : (
                  <>
                    <Download className="h-4 w-4 mr-1.5" />
                    Download
                  </>
                )}
              </Button>
            </div>
          )
        })}
      </div>

      {files.length > 1 && (
        <a
          href={`/api/download/zip/${purchaseId}?token=${accessToken}`}
          className="flex items-center justify-center gap-2 w-full py-3 rounded-lg text-white font-medium transition-colors"
          style={{ backgroundColor: accentColor }}
        >
          <Package className="h-4 w-4" />
          Download All (ZIP)
        </a>
      )}
    </div>
  )
}
