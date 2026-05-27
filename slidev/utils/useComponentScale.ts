import { computed } from 'vue'

/**
 * Reusable scaling logic for Slidev components
 *
 * Usage:
 * ```vue
 * <script setup>
 * import { useComponentScale } from '../utils/useComponentScale'
 *
 * interface Props {
 *   scale?: number
 * }
 *
 * const props = withDefaults(defineProps<Props>(), {
 *   scale: 1.2
 * })
 *
 * const { scaleStyle } = useComponentScale(props, 'top center')
 * </script>
 *
 * <template>
 *   <div :style="scaleStyle">
 *     <!-- Your component content -->
 *   </div>
 * </template>
 * ```
 *
 * @param props - Component props containing the scale property
 * @param transformOrigin - The transform origin (default: 'top center')
 *   Common values:
 *   - 'top center' (default) - Scale from top center
 *   - 'center' - Scale from center
 *   - 'top left' - Scale from top left corner
 *   - 'bottom center' - Scale from bottom center
 * @returns Object with scaleStyle computed property
 */
export function useComponentScale(
  props: { scale?: number },
  transformOrigin: string = 'top center'
) {
  const scaleStyle = computed(() => ({
    transform: `scale(${props.scale ?? 1})`,
    transformOrigin
  }))

  return {
    scaleStyle
  }
}
