import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { canAccessApp } from '@/lib/stripe/config'

// Cookie options for persistent sessions (1 year)
// Users stay logged in unless they explicitly sign out
const COOKIE_OPTIONS = {
  maxAge: 60 * 60 * 24 * 365, // 1 year in seconds
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
}

/**
 * Add security headers to the response.
 * - HSTS: Enforce HTTPS for 1 year with subdomains
 * - X-Frame-Options: Prevent clickjacking by disallowing iframe embedding from other origins
 */
function addSecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  res.headers.set('X-Frame-Options', 'SAMEORIGIN')
  return res
}

// Routes accessible without authentication
const publicRoutes = [
  '/',
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/pricing',
  '/terms',
  '/privacy',
  '/robots.txt',
  '/sitemap.xml',
  '/manifest.webmanifest',
]

// Public paths that are longer than the one- or two-segment storefront pattern.
// Each handler does its own access check where one is needed.
const publicPatterns = [
  // Buyer ZIP download, authorised by the access token in the query string
  /^\/api\/download\/zip\/[a-zA-Z0-9_-]+$/,
  // Unlisted product link: /<username>/p/<token>
  /^\/[a-zA-Z0-9_-]+\/p\/[a-zA-Z0-9_-]+$/,
  // Generated Open Graph images for storefront and product pages
  /^\/[a-zA-Z0-9_-]+(\/[a-zA-Z0-9_-]+)?\/opengraph-image[a-zA-Z0-9_-]*$/,
]

// Auth routes that logged-in users should be redirected away from
const authRoutes = ['/login', '/signup', '/forgot-password']

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request })
  const pathname = request.nextUrl.pathname

  // Webhook routes must be excluded from auth BEFORE the Supabase client is used.
  // Stripe sends POST requests without auth cookies — these must pass through.
  if (pathname.startsWith('/api/webhooks/')) {
    return addSecurityHeaders(response)
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, { ...options, ...COOKIE_OPTIONS })
          )
        },
      },
    }
  )

  // IMPORTANT: Use getUser() not getSession() - getUser validates the JWT
  const { data: { user } } = await supabase.auth.getUser()

  // Redirect authenticated users away from auth pages
  if (user && authRoutes.includes(pathname)) {
    return addSecurityHeaders(NextResponse.redirect(new URL('/dashboard', request.url)))
  }

  // Allow public routes and auth callback routes
  const isPublicRoute =
    publicRoutes.includes(pathname) ||
    publicPatterns.some((pattern) => pattern.test(pathname))
  const isAuthCallback = pathname.startsWith('/auth/')
  const isStorefrontRoute = pathname.match(/^\/[a-zA-Z0-9_-]+(\/[a-zA-Z0-9_-]+)?$/) && !publicRoutes.includes(pathname)

  // Redirect unauthenticated users from protected routes to login
  if (!user && !isPublicRoute && !isAuthCallback && !isStorefrontRoute) {
    const redirectUrl = new URL('/login', request.url)
    redirectUrl.searchParams.set('redirect', pathname)
    return addSecurityHeaders(NextResponse.redirect(redirectUrl))
  }

  // Onboarding route handling for authenticated users
  if (user && pathname.startsWith('/onboarding')) {
    const { data: profile } = await supabase
      .from('users')
      .select('subscription_status, onboarding_completed_at')
      .eq('id', user.id)
      .single()

    const status = profile?.subscription_status || 'PENDING'

    // If onboarding already completed, redirect to dashboard
    if (profile?.onboarding_completed_at) {
      return addSecurityHeaders(NextResponse.redirect(new URL('/dashboard', request.url)))
    }

    // If subscription is not active, redirect to appropriate billing page
    if (!canAccessApp(status)) {
      if (status === 'PENDING') {
        return addSecurityHeaders(NextResponse.redirect(new URL('/dashboard/select-plan', request.url)))
      }
      if (status === 'CANCELED') {
        return addSecurityHeaders(NextResponse.redirect(new URL('/dashboard/reactivate', request.url)))
      }
    }

    // Allow access to onboarding
    return addSecurityHeaders(response)
  }

  // Redirect legacy settings URLs to SPA-style query params
  if (pathname.startsWith('/dashboard/settings/')) {
    const tab = pathname.split('/dashboard/settings/')[1]?.split('/')[0]
    const validTabs = ['profile', 'integrations', 'billing', 'payments', 'notifications', 'security']
    if (validTabs.includes(tab)) {
      const newUrl = new URL('/dashboard/settings', request.url)
      newUrl.searchParams.set('tab', tab)
      return addSecurityHeaders(NextResponse.redirect(newUrl, 308))
    }
  }

  // Redirect legacy my-store/edit-header URL to SPA-style query param
  if (pathname === '/dashboard/my-store/edit-header') {
    const newUrl = new URL('/dashboard/my-store', request.url)
    newUrl.searchParams.set('tab', 'edit-header')
    return addSecurityHeaders(NextResponse.redirect(newUrl, 308))
  }

  // Subscription gating for authenticated users on dashboard routes
  if (user && pathname.startsWith('/dashboard')) {
    const { data: profile } = await supabase
      .from('users')
      .select('subscription_status, onboarding_completed_at')
      .eq('id', user.id)
      .single()

    const status = profile?.subscription_status || 'PENDING'

    if (!canAccessApp(status)) {
      // PENDING users can only access the plan selection page
      if (status === 'PENDING' && !pathname.startsWith('/dashboard/select-plan')) {
        return addSecurityHeaders(NextResponse.redirect(new URL('/dashboard/select-plan', request.url)))
      }

      // CANCELED users are redirected to the reactivation page
      if (status === 'CANCELED' && !pathname.startsWith('/dashboard/reactivate')) {
        return addSecurityHeaders(NextResponse.redirect(new URL('/dashboard/reactivate', request.url)))
      }
    }

    // Onboarding is now embedded on the Home page.
    // Users with incomplete onboarding can access all dashboard routes.
    // The Home page conditionally renders the checklist when onboarding_completed_at is null.

    // ACTIVE_TRIAL, ACTIVE_PAID, PAST_DUE users can access all dashboard routes
  }

  return addSecurityHeaders(response)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
