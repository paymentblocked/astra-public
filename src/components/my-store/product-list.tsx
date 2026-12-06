'use client'

import { useState, useCallback } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Button } from '@/components/ui/button'
import { ProductActionsMenu } from '@/components/my-store/product-actions-menu'
import { reorderProducts } from '@/lib/actions/products'
import { Plus, Package, Link as LinkIcon } from 'lucide-react'
import type { Product, ProductStatus } from '@/types/products'

type Props = {
  products: Product[]
  onProductsChange?: (products: Product[]) => void
}

export function ProductList({ products: initialProducts, onProductsChange }: Props) {
  const [products, setProducts] = useState<Product[]>(initialProducts)
  const [activeId, setActiveId] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // 8px movement required before drag starts
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const activeProduct = activeId ? products.find((p) => p.id === activeId) : null

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(event.active.id as string)
  }, [])

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event
      setActiveId(null)

      if (!over || active.id === over.id) return

      const oldIndex = products.findIndex((p) => p.id === active.id)
      const newIndex = products.findIndex((p) => p.id === over.id)

      if (oldIndex === -1 || newIndex === -1) return

      // Optimistic update
      const reorderedProducts = arrayMove(products, oldIndex, newIndex)
      setProducts(reorderedProducts)
      onProductsChange?.(reorderedProducts)

      // Persist to server
      const orderUpdates = reorderedProducts.map((product, index) => ({
        id: product.id,
        order: index,
      }))

      const result = await reorderProducts(orderUpdates)

      if (result.error) {
        // Rollback on error
        setProducts(products)
        onProductsChange?.(products)
        console.error('[ProductList] Reorder failed:', result.error)
      }
    },
    [products, onProductsChange]
  )

  const handleStatusChange = useCallback(
    (id: string, newStatus: ProductStatus) => {
      const updated = products.map((p) => (p.id === id ? { ...p, status: newStatus } : p))
      setProducts(updated)
      onProductsChange?.(updated)
    },
    [products, onProductsChange]
  )

  const handleDelete = useCallback(
    (id: string) => {
      const updated = products.filter((p) => p.id !== id)
      setProducts(updated)
      onProductsChange?.(updated)
    },
    [products, onProductsChange]
  )

  const handleDuplicate = useCallback(
    (newProduct: Product) => {
      const updated = [...products, newProduct]
      setProducts(updated)
      onProductsChange?.(updated)
    },
    [products, onProductsChange]
  )

  return (
    <div className="space-y-3">
      {/* Product list or empty state */}
      {products.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
          <Package className="size-12 mx-auto text-gray-500" />
          <p className="mt-3 text-gray-500">
            No products yet. Create your first product to get started.
          </p>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={products.map((p) => p.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-1">
              {products.map((product) => (
                <SortableProductItem
                  key={product.id}
                  product={product}
                  onStatusChange={handleStatusChange}
                  onDelete={handleDelete}
                  onDuplicate={handleDuplicate}
                />
              ))}
            </div>
          </SortableContext>

          <DragOverlay>
            {activeProduct ? <ProductItemOverlay product={activeProduct} /> : null}
          </DragOverlay>
        </DndContext>
      )}

      {/* Add Product button - full width black */}
      <Button asChild className="w-full bg-black hover:bg-gray-800 text-white h-11">
        <Link href="/dashboard/products/new">
          <Plus className="size-4 mr-2" />
          Add Product
        </Link>
      </Button>

      {/* Add Section link */}
      <div className="text-center">
        <button
          type="button"
          className="text-sm font-medium text-black hover:text-gray-600 transition-colors"
        >
          Add Section
        </button>
      </div>
    </div>
  )
}

// ── Sortable Product Item ─────────────────────────────────────────────

type SortableProductItemProps = {
  product: Product
  onStatusChange: (id: string, status: ProductStatus) => void
  onDelete: (id: string) => void
  onDuplicate: (product: Product) => void
}

function SortableProductItem({
  product,
  onStatusChange,
  onDelete,
  onDuplicate,
}: SortableProductItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: product.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 py-4 border-b border-gray-200 last:border-b-0 group"
    >
      {/* Drag handle - 6 dot grid */}
      <button
        {...attributes}
        {...listeners}
        className="p-1 cursor-grab active:cursor-grabbing touch-none"
      >
        <div className="grid grid-cols-2 gap-0.5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="size-1 rounded-full bg-gray-400" />
          ))}
        </div>
      </button>

      {/* Clickable product row — navigates to edit page (Link enables prefetching) */}
      <Link
        href={`/dashboard/products/${product.slug}/edit`}
        className="flex-1 min-w-0 flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
      >
        {/* Product icon/thumbnail */}
        <div className="relative size-10 shrink-0 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
          {product.cover_image_url ? (
            <Image
              src={product.cover_image_url}
              alt={product.title}
              fill
              className="object-cover"
            />
          ) : (
            <LinkIcon className="size-5 text-gray-500" />
          )}
        </div>

        {/* Product info */}
        <div className="flex-1 min-w-0 flex items-center gap-2">
          <p className="font-semibold text-black truncate">{product.title}</p>
          <LinkIcon className="size-4 text-gray-500 shrink-0" />
        </div>
      </Link>

      {/* Actions menu */}
      <ProductActionsMenu
        product={product}
        onStatusChange={onStatusChange}
        onDelete={onDelete}
        onDuplicate={onDuplicate}
      />
    </div>
  )
}

// ── Drag Overlay ──────────────────────────────────────────────────────

function ProductItemOverlay({ product }: { product: Product }) {
  return (
    <div className="flex items-center gap-3 bg-white py-4 px-3 shadow-lg rotate-1 rounded-lg border border-gray-200">
      {/* Drag handle placeholder */}
      <div className="p-1">
        <div className="grid grid-cols-2 gap-0.5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="size-1 rounded-full bg-gray-400" />
          ))}
        </div>
      </div>

      {/* Product icon/thumbnail */}
      <div className="relative size-10 shrink-0 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
        {product.cover_image_url ? (
          <Image
            src={product.cover_image_url}
            alt={product.title}
            fill
            className="object-cover"
          />
        ) : (
          <LinkIcon className="size-5 text-gray-500" />
        )}
      </div>

      {/* Product info */}
      <div className="flex-1 min-w-0 flex items-center gap-2">
        <p className="font-semibold text-black truncate">{product.title}</p>
        <LinkIcon className="size-4 text-gray-500 shrink-0" />
      </div>
    </div>
  )
}
