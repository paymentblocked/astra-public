import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe/client'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { createPendingPurchase } from '@/lib/actions/checkout'

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

export async function POST(request: Request) {
  try {
    const { productId, buyerEmail, buyerName } = await request.json()

    // Validate input
    if (!productId || !buyerEmail || !buyerName) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Fetch product
    const { data: product, error: productError } = await supabaseAdmin
      .from('products')
      .select('id, title, price_cents, user_id, type')
      .eq('id', productId)
      .eq('status', 'PUBLISHED')
      .is('deleted_at', null)
      .single()

    if (productError || !product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      )
    }

    // Validate price (Stripe minimum is $0.50)
    if (product.price_cents < 50) {
      return NextResponse.json(
        { error: 'Use email collection for free products' },
        { status: 400 }
      )
    }

    // Check if Stripe is configured
    if (!stripe) {
      return NextResponse.json(
        { error: 'Payment processing not configured' },
        { status: 503 }
      )
    }

    // Create pending purchase record (handles race condition with webhook)
    const pendingResult = await createPendingPurchase({
      productId,
      buyerEmail,
      buyerName,
      amountCents: product.price_cents,
    })

    if ('error' in pendingResult) {
      return NextResponse.json(
        { error: pendingResult.error },
        { status: 500 }
      )
    }

    // Create Stripe Checkout Session with embedded UI mode
    const session = await stripe.checkout.sessions.create({
      ui_mode: 'embedded',
      mode: 'payment',
      customer_email: buyerEmail,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            unit_amount: product.price_cents,
            product_data: {
              name: product.title,
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        product_id: productId,
        buyer_name: buyerName,
        purchase_token: pendingResult.purchaseToken,
      },
      return_url: `${APP_URL}/purchase/${pendingResult.purchaseToken}`,
    })

    return NextResponse.json({ clientSecret: session.client_secret })
  } catch (error) {
    console.error('Checkout error:', error)
    return NextResponse.json(
      { error: 'Failed to create checkout session' },
      { status: 500 }
    )
  }
}
