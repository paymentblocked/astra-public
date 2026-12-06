import { Resend } from 'resend'
import { PurchaseConfirmationEmail } from '@/emails/purchase-confirmation'
import { EmailSignupConfirmationEmail } from '@/emails/email-signup-confirmation'

// Resend client - null in development if API key not set
export const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null

// Sender address. Set EMAIL_FROM to an address on a domain verified in Resend.
// The default is Resend's test sender, which only delivers to your own account email.
const FROM_EMAIL = process.env.EMAIL_FROM || 'Astra <onboarding@resend.dev>'

export async function sendPurchaseConfirmation({
  to,
  buyerName,
  productTitle,
  amountCents,
  downloadUrl,
  creatorName,
  accentColor,
}: {
  to: string
  buyerName: string
  productTitle: string
  amountCents: number
  downloadUrl: string
  creatorName: string
  accentColor: string
}) {
  if (!resend) {
    console.log('[Email] RESEND_API_KEY not set; skipping purchase confirmation email')
    return { data: null, error: null }
  }

  return resend.emails.send({
    from: FROM_EMAIL,
    to: [to],
    subject: `Your purchase: ${productTitle}`,
    react: PurchaseConfirmationEmail({
      buyerName,
      productTitle,
      amountCents,
      downloadUrl,
      creatorName,
      accentColor,
    }),
  })
}

export async function sendEmailSignupConfirmation({
  to,
  buyerName,
  productTitle,
  downloadUrl,
  creatorName,
  accentColor,
  hasFiles,
}: {
  to: string
  buyerName: string
  productTitle: string
  downloadUrl: string
  creatorName: string
  accentColor: string
  hasFiles: boolean
}) {
  if (!resend) {
    console.log('[Email] RESEND_API_KEY not set; skipping signup confirmation email')
    return { data: null, error: null }
  }

  return resend.emails.send({
    from: FROM_EMAIL,
    to: [to],
    subject: hasFiles ? `Your download: ${productTitle}` : `Thanks for signing up: ${productTitle}`,
    react: EmailSignupConfirmationEmail({
      buyerName,
      productTitle,
      downloadUrl,
      creatorName,
      accentColor,
      hasFiles,
    }),
  })
}
