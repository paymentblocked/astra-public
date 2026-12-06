'use client'

import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { LayoutList, ArrowUpRight, Palette } from 'lucide-react'

// edit-header is a valid tab value but not shown in the tab bar
export type StoreTabValue = 'store' | 'landing-pages' | 'edit-design' | 'edit-header'

type StoreTabsProps = {
  activeTab: StoreTabValue
  onTabChange: (tab: StoreTabValue) => void
  children: React.ReactNode
}

/**
 * Pill-style tab navigation for the store editor page.
 * 3 visible tabs: Store, Unlisted links, Design.
 * edit-header is a hidden tab accessed via HeaderCard pencil icon.
 * Tabs switch instantly, with no transition animation.
 */
export function StoreTabs({ activeTab, onTabChange, children }: StoreTabsProps) {
  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => onTabChange(value as StoreTabValue)}
    >
      <TabsList className="bg-transparent h-auto p-0 gap-2 w-full justify-start">
        <TabsTrigger
          value="store"
          className="rounded-full border border-gray-200 bg-transparent px-4 py-2 text-sm font-medium text-black data-[state=active]:border-black data-[state=active]:bg-gray-100 data-[state=active]:text-black data-[state=active]:shadow-none gap-2 transition-transform active:scale-95 cursor-pointer"
        >
          <LayoutList className="size-4" />
          Store
        </TabsTrigger>
        <TabsTrigger
          value="landing-pages"
          className="rounded-full border border-gray-200 bg-transparent px-4 py-2 text-sm font-medium text-black data-[state=active]:border-black data-[state=active]:bg-gray-100 data-[state=active]:text-black data-[state=active]:shadow-none gap-2 transition-transform active:scale-95 cursor-pointer"
        >
          <ArrowUpRight className="size-4" />
          Unlisted links
        </TabsTrigger>
        <TabsTrigger
          value="edit-design"
          className="rounded-full border border-gray-200 bg-transparent px-4 py-2 text-sm font-medium text-black data-[state=active]:border-black data-[state=active]:bg-gray-100 data-[state=active]:text-black data-[state=active]:shadow-none gap-2 transition-transform active:scale-95 cursor-pointer"
        >
          <Palette className="size-4" />
          Design
        </TabsTrigger>
      </TabsList>
      {children}
    </Tabs>
  )
}

export { TabsContent }
