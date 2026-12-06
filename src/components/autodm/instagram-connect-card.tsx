'use client'

import { Instagram, MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'

/**
 * InstagramConnectCard - Shows when Instagram is not connected.
 * Two-column layout: heading and connect button on the left, a simple graphic on the right.
 */
export function InstagramConnectCard() {
  return (
    <div className="flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-16 py-8 lg:py-16 px-4 lg:px-8 max-w-5xl mx-auto">
      {/* Left side - Content */}
      <div className="flex-1 space-y-6 text-center lg:text-left">
        <h1 className="text-4xl lg:text-5xl font-bold text-black leading-tight">
          Keyword replies for Instagram
        </h1>
        
        <p className="text-gray-500 text-base lg:text-lg max-w-md mx-auto lg:mx-0">
          Connect an Instagram account and choose the words that should trigger a reply with one of your product links. Sending replies is not implemented yet.
        </p>

        {/* Connect button */}
        <Button 
          asChild 
          size="lg" 
          className="bg-black hover:bg-gray-800 text-white px-8 py-6 text-base rounded-lg transition-all active:scale-95"
        >
          <a href="/api/oauth/instagram" className="flex items-center gap-2">
            <Instagram className="h-5 w-5" />
            Connect Instagram
          </a>
        </Button>
      </div>

      {/* Right side - graphic */}
      <div className="flex-1 flex items-center justify-center">
        <div className="relative w-64 h-64 lg:w-80 lg:h-80">
          {/* Background shapes */}
          <div className="absolute top-0 right-0 w-32 h-24 bg-gray-200 rounded-3xl opacity-60" />
          <div className="absolute bottom-0 left-0 w-28 h-20 bg-gray-200 rounded-3xl opacity-60" />
          <div className="absolute top-8 right-8 w-24 h-16 bg-gray-100 rounded-2xl flex items-center justify-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-gray-400" />
            <div className="w-2 h-2 rounded-full bg-gray-400" />
            <div className="w-2 h-2 rounded-full bg-gray-400" />
          </div>
          <div className="absolute bottom-12 right-4 w-28 h-20 bg-gray-100 rounded-2xl flex items-center justify-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-gray-400" />
            <div className="w-2 h-2 rounded-full bg-gray-400" />
            <div className="w-2 h-2 rounded-full bg-gray-400" />
          </div>
          
          {/* Message icon in the centre */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 lg:w-24 lg:h-24 rounded-2xl bg-black flex items-center justify-center shadow-lg">
            <MessageCircle className="h-10 w-10 lg:h-12 lg:w-12 text-white" />
          </div>
        </div>
      </div>
    </div>
  )
}
