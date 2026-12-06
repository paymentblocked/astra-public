import Link from 'next/link'
import { Logo } from '@/components/ui/logo'

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white px-4 py-8">
      {/* Logo + Name aligned center */}
      <Link href="/" className="mb-10 flex flex-col items-center gap-3">
        <Logo size="xl" showText={false} />
        <span className="text-2xl font-semibold tracking-tight text-black">Astra</span>
      </Link>

      {/* Form content - no card wrapper */}
      <div className="w-full max-w-[400px]">
        {children}
      </div>

      {/* Footer */}
      <footer className="mt-10 text-center text-sm text-gray-400">
        <Link href="/terms" className="hover:text-black transition-colors">
          Terms
        </Link>
        <span className="mx-2">|</span>
        <Link href="/privacy" className="hover:text-black transition-colors">
          Privacy
        </Link>
      </footer>
    </div>
  )
}
