import { PlanSelectionModal } from '@/components/billing/plan-selection-modal'

export default async function SelectPlanPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>
}) {
  const params = await searchParams

  return (
    <div className="flex min-h-screen flex-col items-center justify-center py-12">
      {params.checkout === 'canceled' && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
          Checkout was canceled. Select a plan to continue.
        </div>
      )}
      <PlanSelectionModal />
    </div>
  )
}
