/**
 * Shared animation utilities for postgres-lro Slidev animations
 *
 * These utilities are used across multiple animation components to ensure
 * consistent visual behavior and performance.
 */

/**
 * Get color based on age in days for garbage collection visualization
 * @param days - Age in days
 * @returns CSS color string
 *
 * Color mapping:
 * - < 7 days: green (fresh)
 * - 7-14 days: light green
 * - 14-21 days: yellow
 * - 21-28 days: orange
 * - > 28 days: red (eligible for deletion)
 */
export function ageGradient(days: number): string {
  if (days < 7) return '#22c55e' // green-500
  if (days < 14) return '#84cc16' // lime-500
  if (days < 21) return '#eab308' // yellow-500
  if (days < 28) return '#f97316' // orange-500
  return '#ef4444' // red-500
}

/**
 * Generate a Bezier curve SVG path between two points
 * @param x1 - Start X coordinate
 * @param y1 - Start Y coordinate
 * @param x2 - End X coordinate
 * @param y2 - End Y coordinate
 * @param curve - Curve intensity (0-1, default 0.5)
 * @returns SVG path commands
 */
export function bezierPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  curve: number = 0.5
): string {
  const dx = x2 - x1

  // Control points for smooth curve
  const cx1 = x1 + dx * curve
  const cy1 = y1
  const cx2 = x2 - dx * curve
  const cy2 = y2

  return `M ${x1},${y1} C ${cx1},${cy1} ${cx2},${cy2} ${x2},${y2}`
}

/**
 * Truncate SHA1 hash for display
 * @param hash - Full 40-character SHA1 hex string
 * @param length - Number of characters to show (default 8)
 * @returns Truncated hash with ellipsis
 */
export function truncateHash(hash: string, length: number = 8): string {
  if (hash.length <= length) return hash
  return `${hash.slice(0, length)}...`
}

/**
 * Status color mapping for postgres-lro operation states
 */
export const statusColors = {
  queued: '#fbbf24', // amber-400
  running: '#3b82f6', // blue-500
  done: '#22c55e', // green-500
  failed: '#ef4444', // red-500
  canceled: '#94a3b8', // slate-400
  expired: '#f97316', // orange-500
  deleted: '#64748b', // slate-500
} as const

export type OperationStatus = keyof typeof statusColors
