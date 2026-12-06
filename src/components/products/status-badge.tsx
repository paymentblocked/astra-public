import { Badge } from '@/components/ui/badge'
import type { ProductStatus } from '@/types/products'
import { cn } from '@/lib/utils'

const statusConfig: Record<ProductStatus, { label: string; variant: 'default' | 'secondary' | 'outline' }> = {
  DRAFT: { label: 'Draft', variant: 'secondary' },
  PUBLISHED: { label: 'Published', variant: 'default' },
  UNPUBLISHED: { label: 'Unpublished', variant: 'outline' },
}

type Props = {
  status: ProductStatus
  className?: string
}

export function StatusBadge({ status, className }: Props) {
  const config = statusConfig[status]
  return (
    <Badge
      variant={config.variant}
      className={cn(
        status === 'PUBLISHED' && 'bg-green-100 text-green-800 hover:bg-green-100',
        status === 'DRAFT' && 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100',
        status === 'UNPUBLISHED' && 'bg-gray-100 text-gray-600 hover:bg-gray-100',
        className
      )}
    >
      {config.label}
    </Badge>
  )
}
