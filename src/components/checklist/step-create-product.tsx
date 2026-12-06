'use client'

import Link from 'next/link'
import { Check, Package, ShoppingBag } from 'lucide-react'

import { Button } from '@/components/ui/button'

type StepCreateProductProps = {
  hasProduct: boolean
}

export function StepCreateProduct({ hasProduct }: StepCreateProductProps) {
  // If user already has a product, this step shouldn't be rendered as incomplete
  // The checklist won't expand this step if hasProduct is already true
  if (hasProduct) {
    return (
      <div className="flex flex-col md:flex-row md:items-start gap-6">
        <div className="flex-1 space-y-3">
          <div className="flex items-center gap-2 text-[#22c55e]">
            <Check className="w-5 h-5" />
            <span className="font-semibold">Product added</span>
          </div>
          <p className="text-sm text-[#64748b]">
            Your page has at least one product.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col md:flex-row md:items-start gap-6">
      {/* Left: Button and action area */}
      <div className="flex-1 space-y-4">
        {/* Primary action button */}
        <Button
          asChild
          className="w-full bg-[#000000] hover:bg-[#1a1a1a] text-white py-6 text-base font-medium rounded-lg cursor-pointer active:scale-[0.98] transition-all"
        >
          <Link href="/dashboard/products/new">
            Add a product
          </Link>
        </Button>

        {/* Help text */}
        <p className="text-xs text-[#94a3b8]">
          Opens the product form, where you pick a product type.
        </p>
      </div>

      {/* Right: Illustration */}
      <div className="hidden md:flex items-center justify-center w-48 h-32">
        <div className="relative">
          {/* Product cards stacked */}
          <div className="absolute -left-2 -top-1 w-28 h-20 bg-[#f8fafc] rounded-xl border border-[#e2e8f0] rotate-[-5deg]" />
          <div className="relative w-28 h-20 bg-white rounded-xl border border-[#e2e8f0] shadow-sm flex flex-col items-center justify-center gap-1">
            <div className="w-10 h-10 rounded-lg bg-[#f1f5f9] flex items-center justify-center">
              <Package className="w-5 h-5 text-[#000000]" />
            </div>
            <div className="h-1.5 w-12 bg-[#e2e8f0] rounded-full" />
          </div>
          {/* Shopping bag overlay */}
          <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-[#000000] flex items-center justify-center shadow-md">
            <ShoppingBag className="w-4 h-4 text-white" />
          </div>
        </div>
      </div>
    </div>
  )
}
