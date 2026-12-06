import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

function escapeCSV(value: string): string {
  if (!value) return ''
  if (/^[=+\-@]/.test(value)) {
    value = "'" + value
  }
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return '"' + value.replace(/"/g, '""') + '"'
  }
  return value
}

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const productId = searchParams.get('productId')

  // Build query - only completed purchases
  let query = supabase
    .from('purchases')
    .select(`
      buyer_email,
      created_at,
      amount_cents,
      products!inner(title, user_id)
    `)
    .eq('status', 'completed')

  if (productId && productId !== 'all') {
    query = query.eq('product_id', productId)
  }

  // Filter to only user's products
  query = query.eq('products.user_id', user.id)

  const { data: sales, error } = await query.order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  if (!sales?.length) {
    return NextResponse.json({ error: 'No sales to export' }, { status: 404 })
  }

  // Build CSV - columns: product, email, date, amount
  const header = 'product,email,date,amount\n'
  const rows = sales
    .map((s) => {
      // products is a single object when using !inner join (not an array)
      const product = s.products as unknown as { title: string } | null
      const amount = (s.amount_cents / 100).toFixed(2)
      const date = new Date(s.created_at).toISOString().split('T')[0]
      return `${escapeCSV(product?.title || '')},${escapeCSV(s.buyer_email)},${date},${amount}`
    })
    .join('\n')

  return new NextResponse(header + rows, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': 'attachment; filename="sales.csv"',
    },
  })
}
