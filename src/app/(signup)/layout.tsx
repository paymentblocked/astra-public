import Link from 'next/link'
import { Logo } from '@/components/ui/logo'

export default function SignupLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Logo header */}
      <header className="w-full py-4 px-4">
        <div className="max-w-2xl mx-auto">
          <Link href="/" className="inline-block">
            <Logo size="lg" />
          </Link>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 flex items-center justify-center px-4 py-4">
        <div className="w-full max-w-2xl">
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full py-3 px-4">
        <div className="max-w-2xl mx-auto flex justify-center gap-6 text-sm text-muted-foreground">
          <Link href="/terms" className="hover:text-foreground transition-colors">
            Terms
          </Link>
          <Link href="/privacy" className="hover:text-foreground transition-colors">
            Privacy
          </Link>
        </div>
      </footer>
    </div>
  )
}
