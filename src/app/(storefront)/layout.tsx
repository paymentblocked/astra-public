/**
 * Base layout for all public storefront pages.
 * No authentication required - these are public-facing pages.
 */
export default function StorefrontBaseLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <div className="min-h-screen">{children}</div>
}
