/**
 * Shared composable for animation speed controls
 * Used across multiple animation components for consistent speed control UI
 */
import { ref } from 'vue'

export interface SpeedOption {
  label: string
  value: number
}

/**
 * Standard speed options for animations (0.25x to 2x in 0.25 increments)
 */
export const speedOptions: SpeedOption[] = [
  { label: '0.25x', value: 0.25 },
  { label: '0.5x', value: 0.5 },
  { label: '0.75x', value: 0.75 },
  { label: '1x', value: 1.0 },
  { label: '1.25x', value: 1.25 },
  { label: '1.5x', value: 1.5 },
  { label: '1.75x', value: 1.75 },
  { label: '2x', value: 2.0 },
]

/**
 * Hook for managing animation playback speed
 * @param defaultSpeed - Initial speed value (default: 1.0)
 * @returns Reactive speed ref and helper functions
 */
export function useAnimationSpeed(defaultSpeed: number = 1.0) {
  const speed = ref(defaultSpeed)

  /**
   * Calculate adjusted duration based on current speed
   * @param baseDuration - Base duration in milliseconds
   * @returns Adjusted duration
   */
  const adjustDuration = (baseDuration: number): number => {
    return baseDuration / speed.value
  }

  /**
   * Calculate adjusted delay based on current speed
   * @param baseDelay - Base delay in milliseconds
   * @returns Adjusted delay
   */
  const adjustDelay = (baseDelay: number): number => {
    return baseDelay / speed.value
  }

  /**
   * Sleep with speed adjustment
   * @param ms - Base milliseconds to wait
   */
  const sleep = (ms: number): Promise<void> => {
    return new Promise(resolve => setTimeout(resolve, adjustDuration(ms)))
  }

  return {
    speed,
    speedOptions,
    adjustDuration,
    adjustDelay,
    sleep,
  }
}
