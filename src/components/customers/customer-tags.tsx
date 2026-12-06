'use client'

import { type CustomerTag } from '@/lib/queries/customers'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

type Props = {
  tags: CustomerTag[]
}

export function CustomerTags({ tags }: Props) {
  if (tags.length === 0) {
    return <span className="text-muted-foreground">-</span>
  }

  const visibleTags = tags.slice(0, 2)
  const hiddenTags = tags.slice(2)
  const hasMore = hiddenTags.length > 0

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {visibleTags.map((tag) => (
        <span
          key={tag}
          className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground"
        >
          {tag}
        </span>
      ))}
      {hasMore && (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground cursor-default">
                +{hiddenTags.length} more
              </span>
            </TooltipTrigger>
            <TooltipContent>
              <div className="flex flex-col gap-1">
                {hiddenTags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
    </div>
  )
}
