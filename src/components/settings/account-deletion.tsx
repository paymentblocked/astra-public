'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Loader2 } from 'lucide-react'
import { requestAccountDeletion } from '@/lib/actions/security'

export function AccountDeletion() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const handleDelete = () => {
    startTransition(async () => {
      const result = await requestAccountDeletion()

      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success('Account marked as deleted')
        router.push('/')
      }
    })
  }

  return (
    <div>
      <h3 className="text-base font-bold text-black">Delete account</h3>
      <p className="text-sm text-gray-500 mt-1">
        This marks your account as deleted and signs you out everywhere. It does not yet cancel your
        Stripe subscription or erase stored data.
      </p>
      <div className="mt-4">
        <Button
          variant="outline"
          onClick={handleDelete}
          disabled={isPending}
          className="border-destructive text-destructive hover:bg-destructive/5 rounded-lg"
        >
          {isPending ? (
            <>
              <Loader2 className="size-4 animate-spin mr-2" />
              Deleting...
            </>
          ) : (
            'Delete account'
          )}
        </Button>
      </div>
    </div>
  )
}
