/**
 * IP Geolocation Service
 * Uses Vercel's built-in geolocation headers (free, unlimited, no API key required)
 * Falls back gracefully when headers aren't available (local dev, non-Vercel hosting)
 */

import { ReadonlyHeaders } from 'next/dist/server/web/spec-extension/adapters/headers'

export interface GeoLocation {
  city: string | null
  state: string | null
  country: string | null
}

/**
 * Get geographic location from Vercel's geolocation headers
 * These headers are automatically populated by Vercel on every request
 *
 * Available headers:
 * - x-vercel-ip-city: City name (URL-encoded)
 * - x-vercel-ip-country-region: State/province code
 * - x-vercel-ip-country: Country code (ISO 3166-1 alpha-2)
 */
export function getLocationFromHeaders(headersList: ReadonlyHeaders): GeoLocation {
  // Vercel URL-encodes city names with special characters
  const cityEncoded = headersList.get('x-vercel-ip-city')
  const city = cityEncoded ? decodeURIComponent(cityEncoded) : null

  // Region is the state/province code (e.g., "CA" for California)
  const state = headersList.get('x-vercel-ip-country-region')

  // Country is ISO code (e.g., "US"), but we want the full name
  const countryCode = headersList.get('x-vercel-ip-country')
  const country = countryCode ? getCountryName(countryCode) : null

  return { city, state, country }
}

/**
 * Format location for display
 * Returns formatted string or falls back to IP address
 */
export function formatLocation(
  city: string | null,
  state: string | null,
  country: string | null,
  ipAddress: string | null
): string {
  const parts: string[] = []

  if (city) parts.push(city)
  if (state) parts.push(state)
  if (country) parts.push(country)

  if (parts.length > 0) {
    return parts.join(', ')
  }

  // Fallback to IP if no location data
  return `Session from ${ipAddress || 'unknown'}`
}

/**
 * Convert ISO 3166-1 alpha-2 country code to full country name
 * Common countries for faster lookup, falls back to code for rare ones
 */
function getCountryName(code: string): string {
  const countries: Record<string, string> = {
    'US': 'United States',
    'CA': 'Canada',
    'GB': 'United Kingdom',
    'UK': 'United Kingdom',
    'AU': 'Australia',
    'DE': 'Germany',
    'FR': 'France',
    'ES': 'Spain',
    'IT': 'Italy',
    'NL': 'Netherlands',
    'BE': 'Belgium',
    'CH': 'Switzerland',
    'AT': 'Austria',
    'SE': 'Sweden',
    'NO': 'Norway',
    'DK': 'Denmark',
    'FI': 'Finland',
    'IE': 'Ireland',
    'PT': 'Portugal',
    'PL': 'Poland',
    'CZ': 'Czech Republic',
    'RO': 'Romania',
    'HU': 'Hungary',
    'GR': 'Greece',
    'JP': 'Japan',
    'KR': 'South Korea',
    'CN': 'China',
    'IN': 'India',
    'BR': 'Brazil',
    'MX': 'Mexico',
    'AR': 'Argentina',
    'CL': 'Chile',
    'CO': 'Colombia',
    'NZ': 'New Zealand',
    'SG': 'Singapore',
    'HK': 'Hong Kong',
    'TW': 'Taiwan',
    'TH': 'Thailand',
    'MY': 'Malaysia',
    'PH': 'Philippines',
    'ID': 'Indonesia',
    'VN': 'Vietnam',
    'AE': 'United Arab Emirates',
    'SA': 'Saudi Arabia',
    'IL': 'Israel',
    'ZA': 'South Africa',
    'EG': 'Egypt',
    'NG': 'Nigeria',
    'KE': 'Kenya',
    'RU': 'Russia',
    'UA': 'Ukraine',
    'TR': 'Turkey',
  }

  return countries[code.toUpperCase()] || code
}
