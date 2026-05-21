<template>
  <div class="speed-control">
    <label :for="id" class="speed-label">Speed:</label>
    <input
      :id="id"
      type="range"
      v-model.number="speed"
      min="0.25"
      max="2"
      step="0.25"
      class="speed-slider"
      :disabled="disabled"
    />
    <span class="speed-value">{{ speed }}x</span>
  </div>
</template>

<script setup lang="ts">
import { useAnimationSpeed } from '../utils/useAnimationSpeed'

interface Props {
  id?: string
  disabled?: boolean
}

withDefaults(defineProps<Props>(), {
  id: 'speed-control',
  disabled: false,
})

const { speed } = useAnimationSpeed()
</script>

<style scoped>
.speed-control {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.speed-label {
  font-size: 0.85rem;
  font-weight: 600;
  color: #64748b;
  white-space: nowrap;
}

.speed-slider {
  -webkit-appearance: none;
  appearance: none;
  width: 120px;
  height: 6px;
  border-radius: 3px;
  background: linear-gradient(to right, #e2e8f0 0%, #0066FF 100%);
  outline: none;
  cursor: pointer;
  transition: opacity 0.2s;
}

.speed-slider:hover:not(:disabled) {
  opacity: 0.8;
}

.speed-slider:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Webkit browsers (Chrome, Safari) */
.speed-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #0066FF;
  border: 2px solid white;
  box-shadow: 0 2px 6px rgba(0, 102, 255, 0.4);
  cursor: pointer;
  transition: all 0.2s;
}

.speed-slider::-webkit-slider-thumb:hover {
  transform: scale(1.15);
  box-shadow: 0 3px 8px rgba(0, 102, 255, 0.6);
}

/* Firefox */
.speed-slider::-moz-range-thumb {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #0066FF;
  border: 2px solid white;
  box-shadow: 0 2px 6px rgba(0, 102, 255, 0.4);
  cursor: pointer;
  transition: all 0.2s;
}

.speed-slider::-moz-range-thumb:hover {
  transform: scale(1.15);
  box-shadow: 0 3px 8px rgba(0, 102, 255, 0.6);
}

/* Firefox track */
.speed-slider::-moz-range-track {
  height: 6px;
  border-radius: 3px;
  background: linear-gradient(to right, #e2e8f0 0%, #0066FF 100%);
}

.speed-value {
  font-size: 0.85rem;
  font-weight: 700;
  color: #0066FF;
  min-width: 40px;
  text-align: right;
  font-family: 'Fira Code', monospace;
}
</style>
