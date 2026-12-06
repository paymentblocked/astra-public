'use client'

import { useRef, useCallback, useEffect } from 'react'
import {
  Heading,
  Bold,
  Strikethrough,
  Italic,
  List,
  Image,
  Video,
  Link,
} from 'lucide-react'
import { cn } from '@/lib/utils'

type RichTextEditorProps = {
  value: string
  onChange: (html: string) => void
  placeholder?: string
  maxLength?: number
  className?: string
  id?: string
}

type ToolbarButton = {
  icon: React.ElementType
  command: string
  arg?: string
  label: string
}

const TOOLBAR_BUTTONS: ToolbarButton[] = [
  { icon: Heading, command: 'formatBlock', arg: 'H2', label: 'Heading' },
  { icon: Bold, command: 'bold', label: 'Bold' },
  { icon: Strikethrough, command: 'strikeThrough', label: 'Strikethrough' },
  { icon: Italic, command: 'italic', label: 'Italic' },
  { icon: List, command: 'insertUnorderedList', label: 'Bullet List' },
  { icon: Image, command: 'insertImage', label: 'Image' },
  { icon: Video, command: 'insertVideo', label: 'Video' },
  { icon: Link, command: 'createLink', label: 'Link' },
]

/**
 * Rich text editor with a formatting toolbar.
 * Uses contentEditable + document.execCommand for formatting.
 * Toolbar has a neutral gray tint; icons are dark/black.
 */
export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Start writing...',
  maxLength,
  className,
  id,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null)
  const isInternalChange = useRef(false)

  // Sync external value changes into the editor
  useEffect(() => {
    if (editorRef.current && !isInternalChange.current) {
      if (editorRef.current.innerHTML !== value) {
        editorRef.current.innerHTML = value || ''
      }
    }
    isInternalChange.current = false
  }, [value])

  const handleInput = useCallback(() => {
    if (editorRef.current) {
      isInternalChange.current = true
      const html = editorRef.current.innerHTML
      // Treat <br> only or empty content as empty
      const stripped = html.replace(/<br\s*\/?>/gi, '').replace(/&nbsp;/g, ' ').trim()
      onChange(stripped ? html : '')
    }
  }, [onChange])

  const execCommand = useCallback((command: string, arg?: string) => {
    // Focus the editor before executing commands
    editorRef.current?.focus()

    if (command === 'insertImage') {
      const url = prompt('Enter image URL:')
      if (url) {
        document.execCommand('insertImage', false, url)
      }
      return
    }

    if (command === 'insertVideo') {
      const url = prompt('Enter video URL (YouTube or Vimeo):')
      if (url) {
        // Insert as a styled link placeholder
        const videoHtml = `<a href="${url}" target="_blank" rel="noopener noreferrer" style="color: #000000; text-decoration: underline;">[Video: ${url}]</a>`
        document.execCommand('insertHTML', false, videoHtml)
      }
      return
    }

    if (command === 'createLink') {
      const url = prompt('Enter link URL:')
      if (url) {
        document.execCommand('createLink', false, url)
      }
      return
    }

    if (command === 'formatBlock') {
      // Toggle heading: if already in a heading, revert to paragraph
      const selection = window.getSelection()
      const parentBlock = selection?.anchorNode?.parentElement?.closest('h1, h2, h3, h4, h5, h6')
      if (parentBlock) {
        document.execCommand('formatBlock', false, 'P')
      } else {
        document.execCommand('formatBlock', false, arg || 'H2')
      }
      return
    }

    document.execCommand(command, false, arg)
  }, [])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      // Handle max length
      if (maxLength && editorRef.current) {
        const textContent = editorRef.current.textContent || ''
        if (
          textContent.length >= maxLength &&
          !['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) &&
          !e.metaKey &&
          !e.ctrlKey
        ) {
          e.preventDefault()
        }
      }

      // Keyboard shortcuts
      if (e.metaKey || e.ctrlKey) {
        switch (e.key) {
          case 'b':
            e.preventDefault()
            execCommand('bold')
            break
          case 'i':
            e.preventDefault()
            execCommand('italic')
            break
        }
      }
    },
    [maxLength, execCommand]
  )

  // Strip text content length for counter
  const textLength = (() => {
    if (typeof document === 'undefined') return 0
    const temp = document.createElement('div')
    temp.innerHTML = value || ''
    return temp.textContent?.length ?? 0
  })()

  const isEmpty = !value || value === '<br>' || value.replace(/<[^>]*>/g, '').trim() === ''

  return (
    <div className={cn('rounded-md border border-input overflow-hidden', className)}>
      {/* Toolbar */}
      <div className="flex items-center gap-0.5 px-2 py-1.5 bg-gray-100 border-b border-input">
        {TOOLBAR_BUTTONS.map((btn) => (
          <button
            key={btn.command + (btn.arg || '')}
            type="button"
            onClick={() => execCommand(btn.command, btn.arg)}
            className="p-1.5 rounded hover:bg-gray-200 transition-colors cursor-pointer"
            title={btn.label}
          >
            <btn.icon className="size-4 text-gray-900" />
          </button>
        ))}
      </div>

      {/* Editor area */}
      <div className="relative">
        <div
          ref={editorRef}
          id={id}
          contentEditable
          suppressContentEditableWarning
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          className={cn(
            'min-h-[120px] max-h-[300px] overflow-y-auto px-3 py-2 text-sm focus:outline-none',
            'prose prose-sm max-w-none',
            '[&_h2]:text-base [&_h2]:font-bold [&_h2]:mb-1',
            '[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-1',
            '[&_a]:text-black [&_a]:underline',
            '[&_img]:max-w-full [&_img]:rounded [&_img]:my-2',
          )}
          role="textbox"
          aria-multiline="true"
          aria-placeholder={placeholder}
        />
        {/* Placeholder */}
        {isEmpty && (
          <div className="absolute top-2 left-3 text-sm text-muted-foreground pointer-events-none">
            {placeholder}
          </div>
        )}
      </div>

      {/* Character count */}
      {maxLength && (
        <div className="flex justify-end px-3 py-1 border-t border-input bg-gray-50/50">
          <span className="text-xs text-muted-foreground">
            {textLength}/{maxLength}
          </span>
        </div>
      )}
    </div>
  )
}
