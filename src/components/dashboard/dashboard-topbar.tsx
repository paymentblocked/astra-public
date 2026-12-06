'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Copy, Check, ChevronLeft } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { APP_HOST, APP_URL } from '@/lib/site-url'

type BreadcrumbItem = {
  label: string
  href?: string
}

type DashboardTopbarProps = {
  pageTitle: string
  username: string
  breadcrumbs?: BreadcrumbItem[]
  backHref?: string
}

export function DashboardTopbar({ pageTitle, username, breadcrumbs, backHref }: DashboardTopbarProps) {
  const [copied, setCopied] = useState(false)
  const storefrontUrl = `${APP_URL}/${username}`
  const storefrontLabel = `${APP_HOST}/${username}`

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(storefrontUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback for browsers that don't support clipboard API
      const textArea = document.createElement('textarea')
      textArea.value = storefrontUrl
      document.body.appendChild(textArea)
      textArea.select()
      document.execCommand('copy')
      document.body.removeChild(textArea)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-gray-200 bg-white pl-16 pr-6 lg:px-6">
      {/* Title with optional breadcrumbs */}
      <div className="flex items-center gap-3">
        {backHref && (
          <Link
            href={backHref}
            className="p-1.5 -ml-1.5 text-gray-500 hover:text-black transition-all active:scale-95 rounded-md hover:bg-gray-50"
            aria-label="Go back"
          >
            <ChevronLeft className="size-5" />
          </Link>
        )}
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <nav className="flex items-center gap-1.5 text-sm">
            {breadcrumbs.map((crumb, index) => (
              <span key={index} className="flex items-center gap-1.5">
                {crumb.href ? (
                  <Link
                    href={crumb.href}
                    className="text-gray-500 hover:text-black transition-colors"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="font-semibold text-black">{crumb.label}</span>
                )}
                {index < breadcrumbs.length - 1 && (
                  <span className="text-gray-500">/</span>
                )}
              </span>
            ))}
          </nav>
        ) : (
          <h1 className="text-lg font-semibold text-black">{pageTitle}</h1>
        )}
      </div>

      <div className="flex items-center gap-2">
        <a
          href={storefrontUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-normal text-black hover:text-gray-700 hover:underline transition-colors"
        >
          {storefrontLabel}
        </a>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={handleCopy}
          className={cn(
            'transition-colors text-gray-500 hover:text-black hover:bg-gray-50',
            copied && 'text-black hover:text-black'
          )}
        >
          {copied ? (
            <Check className="size-4" />
          ) : (
            <Copy className="size-4" />
          )}
          <span className="sr-only">
            {copied ? 'Copied' : 'Copy storefront URL'}
          </span>
        </Button>
      </div>
    </header>
  )
}
