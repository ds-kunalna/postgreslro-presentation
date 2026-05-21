/**
 * Shared animation utilities for postgres-lro Slidev animations
 *
 * These utilities are used across multiple animation components to ensure
 * consistent visual behavior and performance.
 */

/**
 * Generate a cubic Bezier curve path string for SVG
 * @param x1 - First control point X (0-1)
 * @param y1 - First control point Y (0-1)
 * @param x2 - Second control point X (0-1)
 * @param y2 - Second control point Y (0-1)
 * @returns CSS cubic-bezier string
 */
export function bezierCurve(x1: number, y1: number, x2: number, y2: number): string {
  return `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`
}

/**
 * Common easing curves for animations
 */
export const easingCurves = {
  // Smooth acceleration and deceleration
  easeInOutCubic: bezierCurve(0.645, 0.045, 0.355, 1),
  // Sharp start, smooth end (good for data packets)
  easeOutQuart: bezierCurve(0.165, 0.84, 0.44, 1),
  // Smooth start, sharp end (good for claim expiration)
  easeInQuart: bezierCurve(0.895, 0.03, 0.685, 0.22),
  // Elastic bounce (good for heartbeat)
  easeOutElastic: bezierCurve(0.68, -0.55, 0.265, 1.55),
}

/**
 * Generate SVG path data for a circular progress ring
 * @param percent - Progress percentage (0-100)
 * @param radius - Ring radius in pixels
 * @param stroke - Stroke width in pixels
 * @returns SVG path commands
 */
export function progressRing(percent: number, radius: number, stroke: number): {
  path: string
  circumference: number
  dashOffset: number
} {
  const normalizedRadius = radius - stroke / 2
  const circumference = 2 * Math.PI * normalizedRadius
  const dashOffset = circumference - (percent / 100) * circumference

  // Generate circle path (starts at top, goes clockwise)
  const path = `
    M ${radius},${stroke / 2}
    a ${normalizedRadius},${normalizedRadius} 0 1,1 0,${2 * normalizedRadius}
    a ${normalizedRadius},${normalizedRadius} 0 1,1 0,${-2 * normalizedRadius}
  `.trim().replace(/\s+/g, ' ')

  return {
    path,
    circumference,
    dashOffset,
  }
}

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
  const dy = y2 - y1

  // Control points for smooth curve
  const cx1 = x1 + dx * curve
  const cy1 = y1
  const cx2 = x2 - dx * curve
  const cy2 = y2

  return `M ${x1},${y1} C ${cx1},${cy1} ${cx2},${cy2} ${x2},${y2}`
}

/**
 * Format duration in milliseconds to human-readable string
 * @param ms - Duration in milliseconds
 * @returns Formatted string (e.g., "5s", "2m 30s", "1h 15m")
 */
export function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (days > 0) {
    const remainingHours = hours % 24
    return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`
  }
  if (hours > 0) {
    const remainingMinutes = minutes % 60
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`
  }
  if (minutes > 0) {
    const remainingSeconds = seconds % 60
    return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`
  }
  return `${seconds}s`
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

/**
 * Get status color
 * @param status - Operation status
 * @returns CSS color string
 */
export function getStatusColor(status: OperationStatus): string {
  return statusColors[status]
}

/**
 * Animation timing constants (in milliseconds)
 */
export const timing = {
  // Fast animations (< 500ms)
  instant: 150,
  quick: 300,
  fast: 500,

  // Medium animations (500ms - 1s)
  medium: 800,
  normal: 1000,

  // Slow animations (> 1s)
  slow: 1500,
  verySlow: 2000,

  // Delays
  shortDelay: 100,
  mediumDelay: 300,
  longDelay: 500,
} as const

/**
 * Stagger animation delays for sequential elements
 * @param index - Element index
 * @param baseDelay - Base delay in ms
 * @param stagger - Stagger increment in ms
 * @returns Delay in ms
 */
export function staggerDelay(index: number, baseDelay: number = 0, stagger: number = 100): number {
  return baseDelay + index * stagger
}
