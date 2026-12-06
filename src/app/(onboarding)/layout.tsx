import Link from 'next/link'
import { Logo } from '@/components/ui/logo'

export const metadata = {
  title: 'Get Started - Astra',
  description: 'Set up your Astra storefront',
}

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-50 via-white to-gray-50">
      {/* Logo header */}
      <header className="flex justify-center pt-8 pb-4">
        <Link href="/">
          <Logo size="lg" />
        </Link>
      </header>

      {/* Centered content area */}
      <main className="flex-1 flex items-start justify-center px-4 pb-12">
        <div className="w-full max-w-2xl">{children}</div>
      </main>
    </div>
  )
}
