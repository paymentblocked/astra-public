'use client'

import { useState, useTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Loader2 } from 'lucide-react'
import { signOutAllDevices, getUserSessions, type UserSession } from '@/lib/actions/security'
import { formatLocation } from '@/lib/geolocation'

// Parse device type from user-agent string
function parseDevice(ua: string | null): string {
  if (!ua) return 'Unknown'
  if (ua.includes('iPhone')) return 'iPhone'
  if (ua.includes('iPad')) return 'iPad'
  if (ua.includes('Android')) return 'Android'
  if (ua.includes('Macintosh')) return 'Mac'
  if (ua.includes('Windows')) return 'Windows PC'
  if (ua.includes('Linux')) return 'Linux'
  return 'Unknown'
}

// Parse browser from user-agent string
function parseBrowser(ua: string | null): string {
  if (!ua) return 'Unknown'
  if (ua.includes('Edge') || ua.includes('Edg/')) return 'Edge'
  if (ua.includes('Chrome') && !ua.includes('Edge') && !ua.includes('Edg/')) return 'Chrome'
  if (ua.includes('Firefox')) return 'Firefox'
  if (ua.includes('Safari') && !ua.includes('Chrome') && !ua.includes('Edg/')) return 'Safari'
  return 'Unknown'
}

// Combined device and browser parser
function parseUserAgent(ua: string | null): string {
  const device = parseDevice(ua)
  const browser = parseBrowser(ua)
  if (device === 'Unknown' && browser === 'Unknown') return 'Unknown'
  if (device === 'Unknown') return browser
  if (browser === 'Unknown') return device
  return `${device} \u00B7 ${browser}`
}

// Format relative time
function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString()
}

export function LoginSessions() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [sessions, setSessions] = useState<UserSession[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Fetch sessions on mount
  useEffect(() => {
    async function loadSessions() {
      setIsLoading(true)
      const result = await getUserSessions()
      if (result.sessions) {
        setSessions(result.sessions)
      } else if (result.error) {
        toast.error(result.error)
      }
      setIsLoading(false)
    }
    loadSessions()
  }, [])

  const handleSignOutAll = () => {
    setIsSigningOut(true)
    startTransition(async () => {
      const result = await signOutAllDevices()

      if (result.error) {
        toast.error(result.error)
        setIsSigningOut(false)
      } else {
        toast.success('All devices signed out')
        router.push('/login')
      }
    })
  }

  return (
    <div>
      <h3 className="text-base font-bold text-black">Active sessions</h3>
      <p className="text-sm text-gray-500 mb-4">
        Devices currently signed in to your account.
      </p>

      {/* Sessions Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left py-3 pr-4 font-medium text-gray-500">Location</th>
              <th className="text-left py-3 pr-4 font-medium text-gray-500">Device</th>
              <th className="text-left py-3 pr-4 font-medium text-gray-500">IP Address</th>
              <th className="text-left py-3 pr-4 font-medium text-gray-500">Signed in</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-gray-500">
                  <Loader2 className="size-5 animate-spin mx-auto" />
                </td>
              </tr>
            ) : sessions.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-gray-500">
                  No sessions recorded
                </td>
              </tr>
            ) : (
              sessions.map((session) => (
                <tr key={session.id} className="border-b border-gray-100">
                  <td className="py-3 pr-4 text-black">
                    {formatLocation(session.city, session.state, session.country, session.ip_address)}
                  </td>
                  <td className="py-3 pr-4 text-black">
                    {parseUserAgent(session.user_agent)}
                  </td>
                  <td className="py-3 pr-4 text-black">
                    {session.ip_address || '--'}
                  </td>
                  <td className="py-3 pr-4 text-black">
                    <span className="inline-flex items-center gap-2">
                      {formatRelativeTime(session.created_at)}
                      {session.is_current && (
                        <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 rounded-full">
                          Current
                        </span>
                      )}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4">
        <Button
          variant="outline"
          onClick={handleSignOutAll}
          disabled={isPending || isSigningOut}
          className="border-gray-300 text-black hover:bg-gray-50 rounded-lg"
        >
          {isSigningOut ? (
            <>
              <Loader2 className="size-4 animate-spin mr-2" />
              Signing out...
            </>
          ) : (
            'Sign out everywhere'
          )}
        </Button>
      </div>
    </div>
  )
}
