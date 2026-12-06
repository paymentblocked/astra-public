import { Button } from '@/components/ui/button'
import { Clock, Download } from 'lucide-react'
import type { Invoice } from '@/lib/actions/billing'

type Props = {
  invoices: Invoice[]
}

function formatDate(timestamp: number): string {
  return new Date(timestamp * 1000).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatAmount(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(cents / 100)
}

export function InvoiceHistory({ invoices }: Props) {
  if (invoices.length === 0) {
    return (
      <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="size-5 text-gray-400" />
          <h2 className="text-base font-bold text-black">Invoices</h2>
        </div>
        <p className="text-sm text-gray-500">No invoices yet.</p>
      </div>
    )
  }

  return (
    <div className="rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.08)] bg-white p-6">
      <div className="flex items-center gap-2 mb-4">
        <Clock className="size-5 text-gray-400" />
        <h2 className="text-base font-bold text-black">Invoices</h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left py-3 pr-4 font-medium text-gray-500">Date</th>
              <th className="text-left py-3 pr-4 font-medium text-gray-500">Amount</th>
              <th className="text-left py-3 pr-4 font-medium text-gray-500">Status</th>
              <th className="text-right py-3 font-medium text-gray-500"></th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((invoice) => (
              <tr key={invoice.id} className="border-b border-gray-100 last:border-0">
                <td className="py-3 pr-4 text-black">{formatDate(invoice.created)}</td>
                <td className="py-3 pr-4 text-black">{formatAmount(invoice.amount_paid)}</td>
                <td className="py-3 pr-4">
                  <span className="text-sm font-medium text-green-600">Paid</span>
                </td>
                <td className="py-3 text-right">
                  {invoice.invoice_pdf && (
                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                      className="border-gray-300 text-black hover:bg-gray-50 rounded-lg"
                    >
                      <a href={invoice.invoice_pdf} target="_blank" rel="noopener noreferrer">
                        <Download className="h-4 w-4 mr-1" />
                        Download
                      </a>
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
