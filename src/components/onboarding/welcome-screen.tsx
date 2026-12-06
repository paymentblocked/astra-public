'use client'

import { Sparkles, User, Link2, Package } from 'lucide-react'
import { Button } from '@/components/ui/button'

type Props = {
  onContinue: () => void
}

export function WelcomeScreen({ onContinue }: Props) {
  return (
    <div className="flex flex-col items-center text-center py-8 px-4">
      {/* Icon */}
      <div className="mb-6 flex items-center justify-center w-16 h-16 rounded-full bg-gray-100">
        <Sparkles className="size-8 text-black" />
      </div>

      {/* Heading */}
      <h1 className="text-3xl sm:text-4xl font-bold mb-3">
        <span className="bg-gradient-to-r from-black to-gray-700 bg-clip-text text-transparent">
          Welcome to Astra!
        </span>
      </h1>

      {/* Subheading */}
      <p className="text-lg text-muted-foreground max-w-md mb-8">
        Let&apos;s build your storefront in just a few steps. It only takes a couple of minutes.
      </p>

      {/* What you'll set up */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10 w-full max-w-lg">
        <div className="flex flex-col items-center gap-2 p-4 rounded-lg bg-white shadow-sm border">
          <User className="size-5 text-black" />
          <span className="text-sm font-medium">Your Profile</span>
        </div>
        <div className="flex flex-col items-center gap-2 p-4 rounded-lg bg-white shadow-sm border">
          <Link2 className="size-5 text-black" />
          <span className="text-sm font-medium">Social Links</span>
        </div>
        <div className="flex flex-col items-center gap-2 p-4 rounded-lg bg-white shadow-sm border">
          <Package className="size-5 text-black" />
          <span className="text-sm font-medium">First Product</span>
        </div>
      </div>

      {/* CTA */}
      <Button
        size="lg"
        className="px-10 text-base bg-black hover:bg-gray-800"
        onClick={onContinue}
      >
        Get Started
      </Button>
    </div>
  )
}
