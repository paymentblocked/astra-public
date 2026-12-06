import Image from 'next/image'
import { CheckCircle2 } from 'lucide-react'

interface PurchaseReceiptProps {
  productTitle: string
  productDescription: string | null
  coverImageUrl: string | null
  creatorName: string
  buyerName: string
  buyerEmail: string
  amountCents: number
  purchaseDate: string
  isPaid: boolean
}

export function PurchaseReceipt({
  productTitle,
  productDescription,
  coverImageUrl,
  creatorName,
  buyerName,
  buyerEmail,
  amountCents,
  purchaseDate,
  isPaid,
}: PurchaseReceiptProps) {
  const formattedDate = new Date(purchaseDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  const priceDisplay = isPaid
    ? `$${(amountCents / 100).toFixed(2)}`
    : 'Free'

  return (
    <div className="space-y-6">
      {/* Success header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100">
          <CheckCircle2 className="h-5 w-5 text-green-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold">
            {isPaid ? 'Purchase Complete!' : "You're In!"}
          </h1>
          <p className="text-sm text-muted-foreground">
            Thank you for your {isPaid ? 'purchase' : 'signup'}, {buyerName}
          </p>
        </div>
      </div>

      {/* Product card */}
      <div className="flex gap-4 p-4 rounded-lg border bg-card">
        {coverImageUrl && (
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-md">
            <Image
              src={coverImageUrl}
              alt={productTitle}
              fill
              sizes="80px"
              className="object-cover"
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold truncate">{productTitle}</h2>
          <p className="text-sm text-muted-foreground">by {creatorName}</p>
          {productDescription && (
            <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
              {productDescription}
            </p>
          )}
        </div>
      </div>

      {/* Order details */}
      <div className="text-sm space-y-2">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Email</span>
          <span>{buyerEmail}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Date</span>
          <span>{formattedDate}</span>
        </div>
        {isPaid && (
          <div className="flex justify-between font-medium">
            <span>Total</span>
            <span>{priceDisplay}</span>
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground text-center">
        A confirmation email has been sent to {buyerEmail}
      </p>
    </div>
  )
}
