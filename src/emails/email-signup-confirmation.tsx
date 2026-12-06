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

interface EmailSignupConfirmationEmailProps {
  buyerName: string
  productTitle: string
  downloadUrl: string
  creatorName: string
  accentColor: string
  hasFiles: boolean
}

export function EmailSignupConfirmationEmail({
  buyerName,
  productTitle,
  downloadUrl,
  creatorName,
  accentColor,
  hasFiles,
}: EmailSignupConfirmationEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>
        {hasFiles ? `Your download is ready: ${productTitle}` : `Thanks for signing up: ${productTitle}`}
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={heading}>
            {hasFiles ? 'Your download is ready!' : 'Thanks for signing up!'}
          </Text>
          <Text style={paragraph}>
            Hi {buyerName}, thanks for signing up for <strong>{productTitle}</strong> from {creatorName}.
          </Text>
          {hasFiles && (
            <Section style={buttonContainer}>
              <Button
                href={downloadUrl}
                style={{ ...button, backgroundColor: accentColor }}
              >
                Download Now
              </Button>
            </Section>
          )}
          <Hr style={hr} />
          <Text style={footer}>
            {hasFiles
              ? 'Bookmark this link to access your download anytime.'
              : 'You have been added to the list.'}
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
