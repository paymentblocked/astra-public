import {
  Html,
  Head,
  Preview,
  Body,
  Container,
  Section,
  Text,
  Button,
  Hr,
} from '@react-email/components'

interface PurchaseConfirmationEmailProps {
  buyerName: string
  productTitle: string
  amountCents: number
  downloadUrl: string
  creatorName: string
  accentColor: string
}

export function PurchaseConfirmationEmail({
  buyerName,
  productTitle,
  amountCents,
  downloadUrl,
  creatorName,
  accentColor,
}: PurchaseConfirmationEmailProps) {
  const priceDisplay = `$${(amountCents / 100).toFixed(2)}`

  return (
    <Html>
      <Head />
      <Preview>Your download is ready: {productTitle}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={heading}>Thank you for your purchase!</Text>
          <Text style={paragraph}>
            Hi {buyerName}, your purchase of <strong>{productTitle}</strong> from {creatorName} is complete.
          </Text>
          <Section style={buttonContainer}>
            <Button
              href={downloadUrl}
              style={{ ...button, backgroundColor: accentColor }}
            >
              Download Now
            </Button>
          </Section>
          <Hr style={hr} />
          <Text style={footer}>Amount paid: {priceDisplay}</Text>
          <Text style={footer}>
            Bookmark this link to access your purchase anytime.
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

const main = {
  backgroundColor: '#f6f9fc',
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
}

const container = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  padding: '40px 20px',
  maxWidth: '560px',
}

const heading = {
  fontSize: '24px',
  fontWeight: 'bold' as const,
  textAlign: 'center' as const,
  margin: '0 0 20px',
}

const paragraph = {
  fontSize: '16px',
  lineHeight: '26px',
  color: '#404040',
}

const buttonContainer = {
  textAlign: 'center' as const,
  margin: '30px 0',
}

const button = {
  borderRadius: '8px',
  color: '#fff',
  fontSize: '16px',
  fontWeight: 'bold' as const,
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'inline-block',
  padding: '12px 24px',
}

const hr = {
  borderColor: '#e6ebf1',
  margin: '20px 0',
}

const footer = {
  color: '#8898aa',
  fontSize: '12px',
  lineHeight: '16px',
}
