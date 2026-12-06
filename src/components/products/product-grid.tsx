'use client'

import { useState, useCallback } from 'react'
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
  rectSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import { ProductCard, ProductCardOverlay } from '@/components/products/product-card'
import { reorderProducts } from '@/lib/actions/products'
import type { Product, ProductStatus } from '@/types/products'

type Props = {
  initialProducts: Product[]
}

export function ProductGrid({ initialProducts }: Props) {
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

  const activeProduct = activeId ? products.find(p => p.id === activeId) : null

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(event.active.id as string)
  }, [])

  const handleDragEnd = useCallback(async (event: DragEndEvent) => {
    const { active, over } = event
    setActiveId(null)

    if (!over || active.id === over.id) return

    const oldIndex = products.findIndex(p => p.id === active.id)
    const newIndex = products.findIndex(p => p.id === over.id)

    if (oldIndex === -1 || newIndex === -1) return

    // Optimistic update
    const reorderedProducts = arrayMove(products, oldIndex, newIndex)
    setProducts(reorderedProducts)

    // Persist to server
    const orderUpdates = reorderedProducts.map((product, index) => ({
      id: product.id,
      order: index,
    }))

    const result = await reorderProducts(orderUpdates)

    if (result.error) {
      // Rollback on error
      setProducts(products)
      console.error('[ProductGrid] Reorder failed:', result.error)
    }
  }, [products])

  const handleStatusChange = useCallback((id: string, newStatus: ProductStatus) => {
    setProducts(prev => prev.map(p =>
      p.id === id ? { ...p, status: newStatus } : p
    ))
  }, [])

  const handleDelete = useCallback((id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id))
  }, [])

  if (products.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No products yet.</p>
      </div>
    )
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={products.map(p => p.id)} strategy={rectSortingStrategy}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {products.map(product => (
            <ProductCard
              key={product.id}
              product={product}
              onStatusChange={handleStatusChange}
              onDelete={handleDelete}
            />
          ))}
        </div>
      </SortableContext>

      <DragOverlay>
        {activeProduct ? <ProductCardOverlay product={activeProduct} /> : null}
      </DragOverlay>
    </DndContext>
  )
}
