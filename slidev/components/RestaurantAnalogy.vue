<template>
  <div class="restaurant-analogy">
    <div class="controls-header">
      <SpeedControl id="restaurant-analogy" />
      <div class="animation-controls">
        <button
          @click="startAnimation"
          class="start-button"
          :disabled="isPlaying"
        >
          ▶ Start Animation
        </button>
        <button
          v-if="isPlaying"
          @click="pauseAnimation"
          class="pause-button"
        >
          ⏸ Pause
        </button>
      </div>
    </div>

    <div class="main-container">
      <div class="flow-container">
        <!-- Customer -->
        <div class="station customer-station" :class="{ active: currentStage >= 0 }">
          <div class="icon">👤</div>
          <div class="label">Customer</div>
          <div v-if="currentStage === 1" class="speech-bubble">
            One burger please! 🍔
          </div>
        </div>

        <!-- Arrow 1 -->
        <div class="arrow" :class="{ active: currentStage >= 1 }">→</div>

        <!-- Counter -->
        <div class="station counter-station" :class="{ active: currentStage >= 1 }">
          <div class="icon">🧑‍🍳</div>
          <div class="label">Counter</div>
          <div v-if="currentStage === 1" class="receipt">
            <div class="receipt-number">#42</div>
            <div class="receipt-label">Operation ID</div>
          </div>
          <div v-if="currentStage === 3" class="speech-bubble">
            {{ pollingMessage }}
          </div>
        </div>

        <!-- Arrow 2 -->
        <div class="arrow" :class="{ active: currentStage >= 2 }">→</div>

        <!-- Table/Waiting Area -->
        <div class="station table-station" :class="{ active: currentStage >= 2, pulsing: currentStage === 2 }">
          <div class="icon">☕</div>
          <div class="label">Waiting...</div>
          <div v-if="currentStage === 2" class="activities">
            <span class="activity">📱</span>
            <span class="activity">📖</span>
            <span class="activity">💬</span>
          </div>
          <div v-if="currentStage === 2" class="kitchen-status">
            <div class="cooking">
              🍳 Cooking...
            </div>
          </div>
        </div>

        <!-- Arrow 3 -->
        <div class="arrow" :class="{ active: currentStage >= 3 }">→</div>

        <!-- Result -->
        <div class="station result-station" :class="{ active: currentStage >= 4, success: currentStage === 4 }">
          <div class="icon">{{ currentStage === 4 ? '🍔' : '⏳' }}</div>
          <div class="label">{{ currentStage === 4 ? 'Ready!' : 'Polling...' }}</div>
          <div v-if="currentStage === 4" class="success-indicator">
            ✨ Success! ✨
          </div>
        </div>
      </div>

      <!-- Stage Indicator -->
      <div class="stage-indicator">
        <div class="stage-progress">
          <div
            v-for="i in 5"
            :key="i"
            class="progress-dot"
            :class="{
              completed: currentStage > i - 1,
              active: currentStage === i - 1,
              pending: currentStage < i - 1
            }"
          >
            <span v-if="currentStage > i - 1" class="dot-check">✓</span>
            <span v-else class="dot-number">{{ i }}</span>
          </div>
        </div>
        <div class="stage-label">{{ stageLabel }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import { useAnimationSpeed } from '../utils/useAnimationSpeed'
import SpeedControl from './SpeedControl.vue'

const { speed, sleep } = useAnimationSpeed()

const currentStage = ref(0)
const isPlaying = ref(false)
const pollCount = ref(0)
const shouldStop = ref(false)

const stageLabel = computed(() => {
  switch (currentStage.value) {
    case 0: return '1. Ready to Order'
    case 1: return '2. Placing Order & Receiving Receipt'
    case 2: return '3. Customer Waits (Async Processing)'
    case 3: return '4. Polling for Status'
    case 4: return '5. Order Ready - Success!'
    default: return ''
  }
})

const pollingMessage = computed(() => {
  return pollCount.value === 0 ? 'Still cooking... ⏳' : 'Ready! 🍔'
})

async function startAnimation() {
  // Stop any currently running animation
  if (isPlaying.value) {
    shouldStop.value = true
    await sleep(200)
  }

  isPlaying.value = true
  shouldStop.value = false
  currentStage.value = 0
  pollCount.value = 0

  // Stage 0: Initial state
  await sleep(500)
  if (shouldStop.value) { isPlaying.value = false; return }

  // Stage 1: Order & Receipt
  currentStage.value = 1
  await sleep(1500)
  if (shouldStop.value) { isPlaying.value = false; return }

  // Stage 2: Customer waits
  currentStage.value = 2
  await sleep(3000)
  if (shouldStop.value) { isPlaying.value = false; return }

  // Stage 3: Polling (first check - not ready)
  currentStage.value = 3
  pollCount.value = 0
  await sleep(1500)
  if (shouldStop.value) { isPlaying.value = false; return }

  // Polling (second check - ready!)
  pollCount.value = 1
  await sleep(1500)
  if (shouldStop.value) { isPlaying.value = false; return }

  // Stage 4: Success!
  currentStage.value = 4
  await sleep(2000)

  isPlaying.value = false
}

function pauseAnimation() {
  shouldStop.value = true
  isPlaying.value = false
}

// Restart animation when speed changes
watch(speed, () => {
  if (isPlaying.value) {
    shouldStop.value = true
    setTimeout(() => {
      currentStage.value = 0
      pollCount.value = 0
      startAnimation()
    }, 100)
  }
})

onUnmounted(() => {
  shouldStop.value = true
  isPlaying.value = false
})
</script>

<style scoped>
.restaurant-analogy {
  width: 100%;
  padding: 20px;
}

.controls-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  gap: 20px;
}

.animation-controls {
  display: flex;
  gap: 10px;
  align-items: center;
}

.start-button,
.pause-button {
  padding: 10px 20px;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  white-space: nowrap;
}

.start-button {
  background: #0066FF;
  border: 2px solid #0066FF;
  box-shadow: 0 4px 12px rgba(0, 102, 255, 0.4);
}

.start-button:hover:not(:disabled) {
  background: #0052CC;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 102, 255, 0.5);
}

.start-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.pause-button {
  background: #FFB84D;
  border: 2px solid #FFB84D;
  box-shadow: 0 4px 12px rgba(255, 184, 77, 0.4);
}

.pause-button:hover {
  background: #FF9800;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(255, 184, 77, 0.5);
}

.main-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
  align-items: center;
}

.flow-container {
  display: flex;
  align-items: center;
  gap: 20px;
  justify-content: center;
  flex-wrap: wrap;
  padding: 20px;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  border-radius: 12px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.station {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 20px;
  background: white;
  border-radius: 12px;
  min-width: 120px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  opacity: 0.4;
  transition: all 0.5s ease-out;
  transform: scale(0.95);
}

.station.active {
  opacity: 1;
  transform: scale(1);
}

.station.success {
  background: linear-gradient(135deg, var(--ds-green) 0%, #00D89E 100%);
  animation: successPulse 0.6s ease-in-out;
}

@keyframes successPulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.1); }
}

.station.pulsing {
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1); }
  50% { box-shadow: 0 4px 16px rgba(255, 184, 77, 0.4); }
}

.icon {
  font-size: 48px;
  line-height: 1;
}

.label {
  font-size: 14px;
  font-weight: 600;
  color: var(--ds-dark-gray);
  text-align: center;
}

.customer-station.active {
  border: 2px solid var(--ds-purple);
}

.counter-station.active {
  border: 2px solid var(--ds-blue);
}

.table-station.active {
  border: 2px solid var(--ds-orange);
}

.result-station.active {
  border: 2px solid var(--ds-green);
}

.arrow {
  font-size: 32px;
  color: #ccc;
  transition: color 0.3s;
}

.arrow.active {
  color: var(--ds-blue);
  animation: arrowPulse 1s ease-in-out infinite;
}

@keyframes arrowPulse {
  0%, 100% { transform: translateX(0); }
  50% { transform: translateX(5px); }
}

.speech-bubble {
  position: absolute;
  top: -50px;
  background: #FFE9B3;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  color: #333;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  white-space: nowrap;
  animation: fadeIn 0.3s ease-out;
  z-index: 10;
  border: 2px solid #FFB84D;
}

.speech-bubble::after {
  content: '';
  position: absolute;
  bottom: -8px;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 8px solid transparent;
  border-right: 8px solid transparent;
  border-top: 8px solid #FFB84D;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

.receipt {
  position: absolute;
  top: -60px;
  background: #FFE9B3;
  color: #333;
  padding: 12px;
  border-radius: 8px;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  animation: receiptDrop 0.5s ease-out;
  z-index: 10;
  border: 2px solid #FFB84D;
}

@keyframes receiptDrop {
  from {
    opacity: 0;
    transform: translateY(-20px) scale(0.8);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.receipt-number {
  font-size: 24px;
  font-weight: 700;
  text-align: center;
}

.receipt-label {
  font-size: 10px;
  text-align: center;
  margin-top: 4px;
  opacity: 0.9;
}

.activities {
  display: flex;
  gap: 8px;
  margin-top: 8px;
  animation: fadeIn 0.5s ease-out;
}

.activity {
  font-size: 20px;
  animation: float 2s ease-in-out infinite;
}

.activity:nth-child(2) {
  animation-delay: 0.3s;
}

.activity:nth-child(3) {
  animation-delay: 0.6s;
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
}

.kitchen-status {
  position: absolute;
  bottom: -40px;
  background: #FFE9B3;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  color: #333;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  animation: fadeIn 0.5s ease-out;
  border: 2px solid #FFB84D;
}

.cooking {
  animation: pulse 1.5s ease-in-out infinite;
}

.success-indicator {
  position: absolute;
  bottom: -40px;
  font-size: 14px;
  font-weight: 700;
  color: #333;
  background: #D4EDDA;
  padding: 6px 12px;
  border-radius: 6px;
  border: 2px solid var(--ds-green);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  animation: successBounce 0.6s ease-out;
  z-index: 10;
}

@keyframes successBounce {
  0% { transform: scale(0); }
  50% { transform: scale(1.2); }
  100% { transform: scale(1); }
}

.stage-indicator {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  min-width: 280px;
}

.stage-label {
  font-size: 12px;
  font-weight: 500;
  color: #666;
  text-align: center;
}

.stage-progress {
  display: flex;
  gap: 8px;
  flex-wrap: nowrap;
  justify-content: center;
  min-width: fit-content;
}

.progress-dot {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.progress-dot.pending {
  background: #d0d0d0;
  border: 2px solid #999;
}

.progress-dot.pending .dot-number {
  font-size: 11px;
  font-weight: 600;
  color: #666;
}

.progress-dot.active {
  background: var(--ds-blue);
  border: 2px solid var(--ds-blue);
  transform: scale(1.15);
}

.progress-dot.active .dot-number {
  font-size: 11px;
  font-weight: 600;
  color: white;
}

.progress-dot.completed {
  background: var(--ds-green);
  border: 2px solid var(--ds-green);
}

.dot-check {
  font-size: 14px;
  font-weight: 700;
  color: white;
}

@media (max-width: 768px) {
  .flow-container {
    flex-direction: column;
    gap: 30px;
  }

  .arrow {
    transform: rotate(90deg);
  }

  .arrow.active {
    animation: arrowPulseVertical 1s ease-in-out infinite;
  }

  @keyframes arrowPulseVertical {
    0%, 100% { transform: rotate(90deg) translateY(0); }
    50% { transform: rotate(90deg) translateY(5px); }
  }
}
</style>
