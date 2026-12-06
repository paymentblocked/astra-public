import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Helper to escape CSV values (handle commas, quotes, newlines)
function escapeCSV(value: string): string {
  if (!value) return ''
  // Prefix dangerous characters that could be interpreted as formulas
  if (/^[=+\-@]/.test(value)) {
    value = "'" + value
  }
  // Escape quotes and wrap in quotes if contains special chars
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

  // Build query - filter by product if specified
  let query = supabase
    .from('email_subscribers')
    .select(`
      email,
      subscribed_at,
      products!inner(title, user_id)
    `)

  if (productId && productId !== 'all') {
    query = query.eq('product_id', productId)
  }

  // Filter to only user's products
  query = query.eq('products.user_id', user.id)

  const { data: subscribers, error } = await query.order('subscribed_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  if (!subscribers?.length) {
    return NextResponse.json({ error: 'No subscribers to export' }, { status: 404 })
  }

  // Build CSV
  const header = 'email,timestamp,product\n'
  const rows = subscribers
    .map((s) => {
      // products is a single object when using !inner join (not an array)
      const product = s.products as unknown as { title: string } | null
      return `${escapeCSV(s.email)},${s.subscribed_at},${escapeCSV(product?.title || '')}`
    })
    .join('\n')

  return new NextResponse(header + rows, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': 'attachment; filename="subscribers.csv"',
    },
  })
}
