/**
 * Shared composable for animation speed controls
 * Used across multiple animation components for consistent speed control UI
 */
import { ref, watch, onUnmounted, type Ref } from 'vue'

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

// Global shared refs for all instances
const globalSpeed = ref(1.0)
const globalRestartKey = ref(0)

/**
 * Hook for managing animation playback speed
 * @param defaultSpeed - Initial speed value (default: 1.0)
 * @returns Reactive speed ref and helper functions
 */
export function useAnimationSpeed(defaultSpeed: number = 1.0) {
  // Initialize global speed if needed
  if (globalSpeed.value === 1.0 && defaultSpeed !== 1.0) {
    globalSpeed.value = defaultSpeed
  }

  // Watch for speed changes and trigger restart
  watch(globalSpeed, () => {
    globalRestartKey.value++
  })

  /**
   * Calculate adjusted duration based on current speed
   * @param baseDuration - Base duration in milliseconds
   * @returns Adjusted duration
   */
  const adjustDuration = (baseDuration: number): number => {
    return baseDuration / globalSpeed.value
  }

  /**
   * Calculate adjusted delay based on current speed
   * @param baseDelay - Base delay in milliseconds
   * @returns Adjusted delay
   */
  const adjustDelay = (baseDelay: number): number => {
    return baseDelay / globalSpeed.value
  }

  /**
   * Sleep with speed adjustment
   * @param ms - Base milliseconds to wait
   */
  const sleep = (ms: number): Promise<void> => {
    return new Promise(resolve => setTimeout(resolve, adjustDuration(ms)))
  }

  /**
   * Watch for speed changes and restart animation if running
   * @param isRunningRef - Ref to track if animation is running
   * @param restartFn - Function to call to restart the animation
   */
  const watchRestart = (isRunningRef: Ref<boolean>, restartFn: () => void) => {
    const stopWatch = watch(globalRestartKey, () => {
      if (isRunningRef.value) {
        restartFn()
      }
    })

    // Auto-cleanup when component unmounts
    onUnmounted(stopWatch)
  }

  return {
    speed: globalSpeed,
    restartKey: globalRestartKey,
    speedOptions,
    adjustDuration,
    adjustDelay,
    sleep,
    watchRestart,
  }
}
