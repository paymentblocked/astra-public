import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPurchaseByToken, getSubscriberByToken, getDownloadableFiles } from '@/lib/queries/purchases'
import { PurchaseReceipt } from '@/components/purchase/purchase-receipt'
import { FileDownloadList } from '@/components/purchase/file-download-list'

export const metadata: Metadata = {
  title: 'Your Purchase',
  robots: { index: false, follow: false }, // Don't index purchase pages
}

export default async function PurchasePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params

  // Try to find as purchase first
  const purchase = await getPurchaseByToken(token)

  // If not a purchase, try as email subscriber
  const subscriber = !purchase ? await getSubscriberByToken(token) : null

  // Neither found - 404
  if (!purchase && !subscriber) {
    notFound()
  }

  // Determine record type and extract common fields
  const isPurchase = !!purchase
  const record = purchase || subscriber!
  const product = record.product
  const creator = record.creator

  // Fetch downloadable files
  const files = await getDownloadableFiles(
    product.id,
    record.id,
    isPurchase
  )

  const hasFiles = files.length > 0
  const accentColor = creator.accent_color || '#6366f1'

  return (
    <div
      className="min-h-screen py-8 px-4"
      style={{ '--store-accent': accentColor } as React.CSSProperties}
    >
      <div className="max-w-lg mx-auto space-y-8">
        <PurchaseReceipt
          productTitle={product.title}
          productDescription={product.description}
          coverImageUrl={product.cover_image_url}
          creatorName={creator.display_name || creator.username}
          buyerName={isPurchase ? purchase.buyer_name || 'Customer' : subscriber!.name}
          buyerEmail={isPurchase ? purchase.buyer_email : subscriber!.email}
          amountCents={isPurchase ? purchase.amount_cents : 0}
          purchaseDate={isPurchase ? purchase.created_at : subscriber!.subscribed_at}
          isPaid={isPurchase && purchase.amount_cents > 0}
        />

        {hasFiles && (
          <FileDownloadList
            files={files}
            accessToken={token}
            purchaseId={record.id}
            accentColor={accentColor}
          />
        )}

        {!hasFiles && (
          <div className="text-center text-sm text-muted-foreground p-6 rounded-lg border bg-muted/50">
            No files attached to this product.
          </div>
        )}

        {/* Back to store link */}
        <div className="text-center pt-4">
          <a
            href={`/${creator.username}`}
            className="text-sm text-muted-foreground hover:underline"
          >
            Visit {creator.display_name || creator.username}&apos;s store
          </a>
        </div>
      </div>
    </div>
  )
}
