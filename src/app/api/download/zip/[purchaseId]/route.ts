import archiver from 'archiver'
import { supabaseAdmin } from '@/lib/supabase/admin'

const MAX_DOWNLOADS = 5

export async function GET(
  request: Request,
  { params }: { params: Promise<{ purchaseId: string }> }
) {
  const { purchaseId } = await params
  const url = new URL(request.url)
  const token = url.searchParams.get('token')

  if (!token) {
    return new Response('Missing token', { status: 400 })
  }

  // Verify access - check purchases table
  const { data: purchase } = await supabaseAdmin
    .from('purchases')
    .select('id, product_id')
    .eq('id', purchaseId)
    .eq('access_token', token)
    .eq('status', 'completed')
    .single()

  // If not a purchase, check email_subscribers
  const { data: subscriber } = !purchase
    ? await supabaseAdmin
        .from('email_subscribers')
        .select('id, product_id')
        .eq('id', purchaseId)
        .eq('access_token', token)
        .single()
    : { data: null }

  const record = purchase || subscriber

  if (!record) {
    return new Response('Unauthorized', { status: 401 })
  }

  // Get all files for product
  const { data: files } = await supabaseAdmin
    .from('product_files')
    .select('id, file_path, file_name')
    .eq('product_id', record.product_id)

  if (!files?.length) {
    return new Response('No files found', { status: 404 })
  }

  // Check download limits for all files
  const { data: downloads } = await supabaseAdmin
    .from('purchase_downloads')
    .select('file_id, download_count')
    .eq('purchase_id', record.id)

  const downloadMap = new Map(
    downloads?.map((d) => [d.file_id, d.download_count]) ?? []
  )

  // Check if any file has reached limit
  for (const file of files) {
    const count = downloadMap.get(file.id) ?? 0
    if (count >= MAX_DOWNLOADS) {
      return new Response(
        `Download limit reached for ${file.file_name}`,
        { status: 403 }
      )
    }
  }

  // Create archive
  const archive = archiver('zip', { zlib: { level: 5 } })

  // Fetch and add each file
  for (const file of files) {
    const { data } = await supabaseAdmin.storage
      .from('product-files')
      .download(file.file_path)

    if (data) {
      const buffer = Buffer.from(await data.arrayBuffer())
      archive.append(buffer, { name: file.file_name })
    }
  }

  archive.finalize()

  // Convert Node stream to Web stream
  const webStream = new ReadableStream({
    start(controller) {
      archive.on('data', (chunk: Buffer) => controller.enqueue(chunk))
      archive.on('end', () => controller.close())
      archive.on('error', (err: Error) => controller.error(err))
    },
  })

  // Increment download counts for all files (fire and forget)
  for (const file of files) {
    const currentCount = downloadMap.get(file.id) ?? 0
    void supabaseAdmin
      .from('purchase_downloads')
      .upsert({
        purchase_id: record.id,
        file_id: file.id,
        download_count: currentCount + 1,
        last_downloaded_at: new Date().toISOString(),
      }, {
        onConflict: 'purchase_id,file_id',
      })
      .then(({ error }) => {
        if (error) console.error('Failed to increment download count:', error)
      })
  }

  // Get product title for filename
  const { data: product } = await supabaseAdmin
    .from('products')
    .select('title')
    .eq('id', record.product_id)
    .single()

  const filename = product?.title
    ? `${product.title.replace(/[^a-zA-Z0-9]/g, '_')}.zip`
    : 'download.zip'

  return new Response(webStream, {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}
