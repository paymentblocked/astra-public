/**
 * Email notification preferences for the account owner.
 * Stored as JSON in users.notification_preferences.
 */
export type NotificationPreferences = {
  purchase_confirmations: boolean
  lead_captured: boolean
}

/**
 * Values used when nothing is stored for a key. Both start switched on.
 */
export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  purchase_confirmations: true,
  lead_captured: true,
}

/**
 * Notification preference keys for type-safe access
 */
export type NotificationKey = keyof NotificationPreferences

/**
 * Text shown beside each switch
 */
export const NOTIFICATION_LABELS: Record<
  NotificationKey,
  { label: string; description: string }
> = {
  purchase_confirmations: {
    label: 'New sale',
    description: 'Email me when someone buys a product',
  },
  lead_captured: {
    label: 'New subscriber',
    description: 'Email me when someone joins my list',
  },
}

/**
 * Keys in the order the settings screen lists them
 */
export const TO_ME_KEYS: NotificationKey[] = [
  'purchase_confirmations',
  'lead_captured',
]

/**
 * Copy the known boolean keys out of a stored or submitted value.
 * Anything else is dropped: keys from earlier versions, non-boolean values,
 * or a value that is not an object at all.
 */
export function pickNotificationPreferences(
  value: unknown
): Partial<NotificationPreferences> {
  const picked: Partial<NotificationPreferences> = {}
  if (typeof value !== 'object' || value === null) return picked

  const record = value as Record<string, unknown>
  for (const key of TO_ME_KEYS) {
    const entry = record[key]
    if (typeof entry === 'boolean') picked[key] = entry
  }
  return picked
}
