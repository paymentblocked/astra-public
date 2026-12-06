'use client'

import { useState, useCallback, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'
import { StoreTabs, TabsContent, StoreTabValue } from '@/components/my-store/store-tabs'
import { HeaderCard } from '@/components/my-store/header-card'
import { IPhonePreview } from '@/components/my-store/iphone-preview'
import { StorePreviewContent } from '@/components/my-store/store-preview-content'
import { ProductPreviewContent } from '@/components/my-store/product-preview-content'
import { HeaderPreviewContent } from '@/components/my-store/header-preview-content'
import { ProductList } from '@/components/my-store/product-list'
import { LandingPagesTab } from '@/components/my-store/landing-pages-tab'
import { EditDesignTab } from '@/components/my-store/edit-design-tab'
import { HeaderEditForm } from '@/components/my-store/header-edit-form'
import { useDebounce } from '@/hooks/use-debounce'
import { getTemplateById, getDefaultTemplate } from '@/lib/store-templates'
import type { Product } from '@/types/products'
import type { LandingPageWithProduct } from '@/lib/actions/landing-pages'

type SocialLink = {
  id: string
  platform: string
  url: string
  display_order: number
}

type ProfileData = {
  username: string
  display_name: string | null
  avatar_url: string | null
  bio: string | null
  accent_color: string
  card_bg_color: string | null
  store_layout: 'grid' | 'list'
  template_id: string
  font_family: string
}

// Simplified product type for landing pages tab
type SimpleProduct = {
  id: string
  title: string
  description: string | null
  slug: string
  type: string
  price_cents: number | null
  cover_image_url: string | null
}

type HeaderPreviewData = {
  avatarUrl: string | null
  displayName: string | null
  bio: string | null
  accentColor: string
  socialLinks: Array<{ id: string; platform: string; url: string }>
}

type MyStoreClientProps = {
  profile: ProfileData
  socialLinks: SocialLink[]
  products: Product[]
  landingPages: LandingPageWithProduct[]
}

const VALID_TABS: StoreTabValue[] = ['store', 'landing-pages', 'edit-design', 'edit-header']

/**
 * Client component for My Store page state management.
 * Manages active tab state with URL sync and renders tab content with preview.
 * Uses debounced profile data for smooth preview updates.
 */
export function MyStoreClient({
  profile,
  socialLinks,
  products: initialProducts,
  landingPages,
}: MyStoreClientProps) {
  const searchParams = useSearchParams()

  // Initialize from URL or default to 'store'
  const initialTab = searchParams.get('tab') as StoreTabValue | null
  const [activeTab, setActiveTab] = useState<StoreTabValue>(
    initialTab && VALID_TABS.includes(initialTab) ? initialTab : 'store'
  )

  // Local product state for optimistic updates
  const [products, setProducts] = useState<Product[]>(initialProducts)

  // Selected product for the Unlisted links preview
  const [selectedLandingPageProduct, setSelectedLandingPageProduct] = useState<SimpleProduct | null>(null)

  // Design preview state (managed locally for instant preview updates)
  const currentTemplate = getTemplateById(profile.template_id) || getDefaultTemplate()
  const [designPreview, setDesignPreview] = useState({
    templateId: profile.template_id,
    primaryColor: profile.accent_color,
    secondaryColor: profile.card_bg_color || currentTemplate.styles.defaultCardBg,
    fontFamily: profile.font_family,
  })

  // Header edit preview state
  const [headerPreview, setHeaderPreview] = useState<HeaderPreviewData>({
    avatarUrl: profile.avatar_url,
    displayName: profile.display_name,
    bio: profile.bio,
    accentColor: profile.accent_color,
    socialLinks: socialLinks.map((link) => ({
      id: link.id,
      platform: link.platform,
      url: link.url,
    })),
  })

  // Debounce profile data for preview updates (400ms)
  const debouncedProfile = useDebounce(profile, 400)
  const debouncedSocialLinks = useDebounce(socialLinks, 400)
  const debouncedProducts = useDebounce(products, 400)
  const debouncedDesignPreview = useDebounce(designPreview, 400)
  const debouncedHeaderPreview = useDebounce(headerPreview, 400)

  // Handle tab change with URL sync (replaceState avoids Next.js soft navigation overhead)
  const handleTabChange = useCallback((tab: StoreTabValue) => {
    setActiveTab(tab)
    if (tab === 'store') {
      window.history.replaceState(null, '', '/dashboard/my-store')
    } else {
      window.history.replaceState(null, '', `/dashboard/my-store?tab=${tab}`)
    }
  }, [])

  // Sync back/forward navigation
  useEffect(() => {
    const tab = searchParams.get('tab') as StoreTabValue | null
    if (tab && VALID_TABS.includes(tab) && tab !== activeTab) {
      setActiveTab(tab)
    } else if (!tab && activeTab !== 'store') {
      setActiveTab('store')
    }
  }, [searchParams, activeTab])

  // Handle product changes from ProductList (status, delete, reorder, duplicate)
  const handleProductsChange = useCallback((updatedProducts: Product[]) => {
    setProducts(updatedProducts)
  }, [])

  // Handle product selection from the Unlisted links tab for preview
  const handleLandingPageProductSelect = useCallback((product: SimpleProduct | null) => {
    setSelectedLandingPageProduct(product)
  }, [])

  // Handle design preview changes (debounced for smooth updates)
  const handleDesignPreviewChange = useCallback((settings: {
    templateId: string
    primaryColor: string
    secondaryColor: string
    fontFamily: string
  }) => {
    setDesignPreview(settings)
  }, [])

  // Handle header preview changes
  const handleHeaderPreviewChange = useCallback((data: HeaderPreviewData) => {
    setHeaderPreview(data)
  }, [])

  // Handle edit header click from HeaderCard
  const handleEditHeaderClick = useCallback(() => {
    handleTabChange('edit-header')
  }, [handleTabChange])

  // Handle back to store
  const handleBackToStore = useCallback(() => {
    handleTabChange('store')
  }, [handleTabChange])

  // Convert full products to simple products for landing pages tab
  const simpleProducts: SimpleProduct[] = products.map((p) => ({
    id: p.id,
    title: p.title,
    description: p.description,
    slug: p.slug,
    type: p.type,
    price_cents: p.price_cents,
    cover_image_url: p.cover_image_url,
  }))

  const isEditHeader = activeTab === 'edit-header'

  return (
    <div className="flex gap-8 p-6">
      {/* Left side: tabs/back button and content */}
      <div className="flex-1 min-w-0">
        {isEditHeader ? (
          // Edit Header view with back button
          <>
            <button
              type="button"
              onClick={handleBackToStore}
              className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-black transition-all cursor-pointer active:scale-95 mb-6"
            >
              <ChevronLeft className="size-4" />
              Back to My Store
            </button>
            <HeaderEditForm
              initialData={{
                avatarUrl: profile.avatar_url,
                displayName: profile.display_name,
                bio: profile.bio,
                accentColor: profile.accent_color,
                socialLinks: socialLinks,
              }}
              onPreviewChange={handleHeaderPreviewChange}
              onNavigateBack={handleBackToStore}
            />
          </>
        ) : (
          // Normal tabs view
          <StoreTabs activeTab={activeTab} onTabChange={handleTabChange}>
            <TabsContent value="store" className="mt-8">
              <HeaderCard
                avatarUrl={profile.avatar_url}
                displayName={profile.display_name}
                username={profile.username}
                bio={profile.bio}
                socialLinks={socialLinks}
                onEditClick={handleEditHeaderClick}
              />
              {/* Products section - separated by divider */}
              <div className="mt-6 pt-6 border-t border-gray-200">
                <ProductList
                  products={products}
                  onProductsChange={handleProductsChange}
                />
              </div>
            </TabsContent>

            <TabsContent value="landing-pages" className="mt-8">
              <LandingPagesTab
                products={simpleProducts}
                username={profile.username}
                initialLandingPages={landingPages}
                onProductSelect={handleLandingPageProductSelect}
              />
            </TabsContent>

            <TabsContent value="edit-design" className="mt-8">
              <EditDesignTab
                initialTemplateId={profile.template_id}
                initialPrimaryColor={profile.accent_color}
                initialSecondaryColor={profile.card_bg_color || currentTemplate.styles.defaultCardBg}
                initialFontFamily={profile.font_family}
                onPreviewChange={handleDesignPreviewChange}
              />
            </TabsContent>
          </StoreTabs>
        )}
      </div>

      {/* Right side: iPhone preview (desktop only) */}
      <div className="hidden lg:block w-80 shrink-0">
        <IPhonePreview>
          {activeTab === 'landing-pages' && selectedLandingPageProduct ? (
            <ProductPreviewContent
              product={selectedLandingPageProduct}
              username={debouncedProfile.username}
              displayName={debouncedProfile.display_name}
              avatarUrl={debouncedProfile.avatar_url}
              accentColor={debouncedProfile.accent_color}
            />
          ) : activeTab === 'edit-header' ? (
            <HeaderPreviewContent
              avatarUrl={debouncedHeaderPreview.avatarUrl}
              displayName={debouncedHeaderPreview.displayName}
              bio={debouncedHeaderPreview.bio}
              accentColor={debouncedHeaderPreview.accentColor}
              socialLinks={debouncedHeaderPreview.socialLinks}
              templateId={debouncedProfile.template_id}
              fontFamily={debouncedProfile.font_family}
            />
          ) : (
            <StorePreviewContent
              displayName={debouncedProfile.display_name}
              avatarUrl={debouncedProfile.avatar_url}
              bio={debouncedProfile.bio}
              username={debouncedProfile.username}
              accentColor={activeTab === 'edit-design' ? debouncedDesignPreview.primaryColor : debouncedProfile.accent_color}
              cardBgColor={activeTab === 'edit-design' ? debouncedDesignPreview.secondaryColor : undefined}
              fontFamily={activeTab === 'edit-design' ? debouncedDesignPreview.fontFamily : debouncedProfile.font_family}
              templateId={activeTab === 'edit-design' ? debouncedDesignPreview.templateId : debouncedProfile.template_id}
              socialLinks={debouncedSocialLinks}
              products={debouncedProducts.filter((p) => p.status === 'PUBLISHED')}
            />
          )}
        </IPhonePreview>
      </div>
    </div>
  )
}
