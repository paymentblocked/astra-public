'use client'

import { ProductForm } from '@/components/products/product-form'

type Props = {
  onComplete: (productTitle: string) => void
  userId: string
}

export function StepProduct({ onComplete, userId }: Props) {
  function handleProductCreated(_productId: string, title: string) {
    onComplete(title)
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 sm:p-8">
      {/* Step header */}
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold mb-1">Create your first product</h2>
        <p className="text-muted-foreground">
          Choose what you&apos;d like to offer your audience
        </p>
      </div>

      <ProductForm
        userId={userId}
        onSuccess={handleProductCreated}
        submitLabel="Create Product"
        autoPublish={true}
      />
    </div>
  )
}
