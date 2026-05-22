<template>
  <div class="dual-timer-countdown">
    <!-- Controls -->
    <div class="controls">
      <button
        @click="startCountdown"
        :disabled="isRunning"
        class="btn-primary"
      >
        {{ isRunning ? 'Running...' : 'Start Processing' }}
      </button>

      <button
        v-if="isRunning && !workerCrashed"
        @click="sendHeartbeat"
        :disabled="!canSendHeartbeat"
        class="btn-heartbeat"
      >
        Send Heartbeat (+7s)
      </button>

      <button
        v-if="isRunning && !workerCrashed"
        @click="crashWorker"
        class="btn-crash"
      >
        Crash Worker
      </button>

      <SpeedControl id="timer-speed" :disabled="isRunning" />
    </div>

    <!-- Timer Rings -->
    <div class="timer-container">
      <!-- Left Ring: Claim Lock -->
      <div class="timer-ring">
        <svg :width="ringSize" :height="ringSize" class="ring-svg">
          <!-- Background circle -->
          <circle
            :cx="ringSize / 2"
            :cy="ringSize / 2"
            :r="normalizedRadius"
            stroke="#e5e7eb"
            :stroke-width="strokeWidth"
            fill="none"
          />

          <!-- Progress circle -->
          <circle
            :cx="ringSize / 2"
            :cy="ringSize / 2"
            :r="normalizedRadius"
            :stroke="claimRingColor"
            :stroke-width="strokeWidth"
            fill="none"
            :stroke-dasharray="circumference"
            :stroke-dashoffset="claimDashOffset"
            :class="{ 'ring-pulse': claimTimeRemaining === 0 && isRunning }"
            class="progress-ring"
          />

          <!-- Renewal indicator arc -->
          <g v-if="showRenewalIndicator">
            <circle
              :cx="ringSize / 2"
              :cy="ringSize / 2"
              :r="normalizedRadius"
              stroke="#22c55e"
              :stroke-width="strokeWidth + 4"
              fill="none"
              :stroke-dasharray="circumference"
              :stroke-dashoffset="renewalDashOffset"
              opacity="0.6"
              class="renewal-arc"
            />
          </g>

          <!-- Center text -->
          <text
            :x="ringSize / 2"
            :y="ringSize / 2 - 10"
            class="timer-value"
            :fill="claimRingColor"
          >
            {{ formatTime(claimTimeRemaining) }}
          </text>
          <text
            :x="ringSize / 2"
            :y="ringSize / 2 + 20"
            class="timer-label"
          >
            remaining
          </text>
        </svg>

        <div class="ring-title">
          <div class="title-main">Claim Lock</div>
          <div class="title-sub">claimed_until</div>
          <div class="title-meta">7s default • Renewable</div>
        </div>

        <div v-if="claimTimeRemaining === 0 && isRunning" class="status-badge reclaimable">
          🔓 Reclaimable
        </div>
      </div>

      <!-- Heartbeat Pulse Indicator -->
      <div class="heartbeat-connector">
        <div v-if="!workerCrashed && isRunning" class="heartbeat-pulse">
          💓
        </div>
        <div v-if="workerCrashed" class="heartbeat-flatline">
          ⚠️
        </div>
        <svg width="100" height="60" v-if="!workerCrashed && isRunning">
          <path
            d="M 10,30 L 25,30 L 30,15 L 35,45 L 40,30 L 90,30"
            stroke="#ef4444"
            stroke-width="2"
            fill="none"
            class="ecg-waveform"
          />
        </svg>
        <svg width="100" height="60" v-if="workerCrashed">
          <line x1="10" y1="30" x2="90" y2="30" stroke="#94a3b8" stroke-width="2" />
        </svg>
      </div>

      <!-- Right Ring: Operation Lifetime -->
      <div class="timer-ring">
        <svg :width="ringSize" :height="ringSize" class="ring-svg">
          <!-- Background circle -->
          <circle
            :cx="ringSize / 2"
            :cy="ringSize / 2"
            :r="normalizedRadius"
            stroke="#e5e7eb"
            :stroke-width="strokeWidth"
            fill="none"
          />

          <!-- Progress circle -->
          <circle
            :cx="ringSize / 2"
            :cy="ringSize / 2"
            :r="normalizedRadius"
            :stroke="operationRingColor"
            :stroke-width="strokeWidth"
            fill="none"
            :stroke-dasharray="circumference"
            :stroke-dashoffset="operationDashOffset"
            :class="{ 'ring-pulse': operationTimeRemaining === 0 && isRunning }"
            class="progress-ring"
          />

          <!-- Center text -->
          <text
            :x="ringSize / 2"
            :y="ringSize / 2 - 10"
            class="timer-value"
            :fill="operationRingColor"
          >
            {{ formatOperationTime(operationTimeRemaining) }}
          </text>
          <text
            :x="ringSize / 2"
            :y="ringSize / 2 + 20"
            class="timer-label"
          >
            remaining
          </text>
        </svg>

        <div class="ring-title">
          <div class="title-main">Operation Lifetime</div>
          <div class="title-sub">expires_at</div>
          <div class="title-meta">240h (10d) • Non-renewable</div>
        </div>

        <div v-if="operationTimeRemaining === 0 && isRunning" class="status-badge expired">
          ⏰ Expired
        </div>
      </div>
    </div>

    <!-- Info Panel -->
    <div class="info-panel">
      <div class="info-item">
        <span class="info-label">Worker Status:</span>
        <span :class="['info-value', workerCrashed ? 'crashed' : 'healthy']">
          {{ workerCrashed ? '💥 Crashed' : '✅ Healthy' }}
        </span>
      </div>
      <div class="info-item">
        <span class="info-label">Heartbeats Sent:</span>
        <span class="info-value">{{ heartbeatCount }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">Key Insight:</span>
        <span class="info-value insight">
          Claim timer extends indefinitely (while processing), but operation timer is absolute limit
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onUnmounted } from 'vue'
import { useAnimationSpeed } from '../utils/useAnimationSpeed'
import SpeedControl from './SpeedControl.vue'

const { speed, watchRestart } = useAnimationSpeed()

// Timer configuration (in seconds)
const CLAIM_DURATION = 7
const CLAIM_RENEWAL = 5
const OPERATION_LIFETIME = 240 * 3600 // 240 hours in seconds
const DEMO_OPERATION_LIFETIME = 30 // For demo, use 30s instead of 240h

// Ring sizing
const ringSize = 160
const strokeWidth = 16
const normalizedRadius = (ringSize / 2) - (strokeWidth / 2)
const circumference = 2 * Math.PI * normalizedRadius

// State
const isRunning = ref(false)
const workerCrashed = ref(false)
const heartbeatCount = ref(0)
const canSendHeartbeat = ref(true)

// Time remaining (in seconds)
const claimTimeRemaining = ref(CLAIM_DURATION)
const operationTimeRemaining = ref(DEMO_OPERATION_LIFETIME)

// Renewal animation
const showRenewalIndicator = ref(false)
const renewalDashOffset = ref(circumference)

// Timers
let countdownInterval: NodeJS.Timeout | null = null
let heartbeatCooldown: NodeJS.Timeout | null = null

// Computed: Claim ring progress
const claimDashOffset = computed(() => {
  const percent = (claimTimeRemaining.value / CLAIM_DURATION) * 100
  return circumference - (percent / 100) * circumference
})

// Computed: Operation ring progress
const operationDashOffset = computed(() => {
  const percent = (operationTimeRemaining.value / DEMO_OPERATION_LIFETIME) * 100
  return circumference - (percent / 100) * circumference
})

// Computed: Claim ring color
const claimRingColor = computed(() => {
  if (claimTimeRemaining.value === 0) return '#ef4444' // Red when expired
  if (claimTimeRemaining.value < 2) return '#f97316' // Orange when low
  return '#3b82f6' // Blue when healthy
})

// Computed: Operation ring color
const operationRingColor = computed(() => {
  if (operationTimeRemaining.value === 0) return '#f97316' // Orange when expired
  if (operationTimeRemaining.value < 5) return '#fbbf24' // Yellow when low
  return '#22c55e' // Green when healthy
})

// Format claim time (seconds)
function formatTime(seconds: number): string {
  if (seconds <= 0) return '0s'
  return `${seconds.toFixed(1)}s`
}

// Format operation time (human-readable)
function formatOperationTime(seconds: number): string {
  if (seconds <= 0) return '0s'

  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)

  if (days > 0) {
    return hours > 0 ? `${days}d ${hours}h` : `${days}d`
  }
  if (hours > 0) {
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`
  }
  if (minutes > 0) {
    return seconds > 60 ? `${minutes}m ${secs}s` : `${minutes}m`
  }
  return `${secs}s`
}

// Start countdown
function startCountdown() {
  if (isRunning.value) return

  isRunning.value = true
  workerCrashed.value = false
  heartbeatCount.value = 0
  claimTimeRemaining.value = CLAIM_DURATION
  operationTimeRemaining.value = DEMO_OPERATION_LIFETIME

  const tickRate = 100 // Fixed 100ms for smooth animation
  const decrementPerTick = speed.value / 10 // Adjusted by speed

  countdownInterval = setInterval(() => {
    // Countdown claim timer (only if not crashed)
    if (!workerCrashed.value && claimTimeRemaining.value > 0) {
      claimTimeRemaining.value = Math.max(0, claimTimeRemaining.value - decrementPerTick)
    }

    // Countdown operation timer (always)
    if (operationTimeRemaining.value > 0) {
      operationTimeRemaining.value = Math.max(0, operationTimeRemaining.value - decrementPerTick)
    }

    // Stop when both timers expire
    if (claimTimeRemaining.value === 0 && operationTimeRemaining.value === 0) {
      stopCountdown()
    }
  }, tickRate)
}

// Stop countdown
function stopCountdown() {
  if (countdownInterval) {
    clearInterval(countdownInterval)
    countdownInterval = null
  }
  isRunning.value = false
}

// Send heartbeat (extends claim timer)
function sendHeartbeat() {
  if (!canSendHeartbeat.value || workerCrashed.value) return

  // Extend claim by 7 seconds
  claimTimeRemaining.value = Math.min(claimTimeRemaining.value + CLAIM_DURATION, CLAIM_DURATION)
  heartbeatCount.value++

  // Show renewal indicator
  showRenewalIndicator.value = true
  renewalDashOffset.value = 0

  setTimeout(() => {
    showRenewalIndicator.value = false
    renewalDashOffset.value = circumference
  }, 800)

  // Cooldown (prevent spam)
  canSendHeartbeat.value = false
  heartbeatCooldown = setTimeout(() => {
    canSendHeartbeat.value = true
  }, 1000)
}

// Crash worker (stops heartbeat)
function crashWorker() {
  workerCrashed.value = true
  // Claim timer continues to count down, but can't renew
}

// Cleanup on unmount
onUnmounted(() => {
  if (countdownInterval) clearInterval(countdownInterval)
  if (heartbeatCooldown) clearTimeout(heartbeatCooldown)
})

// Watch for speed changes and restart animation
watchRestart(isRunning, () => {
  stopCountdown()
  workerCrashed.value = false
  heartbeatCount.value = 0
  claimTimeRemaining.value = CLAIM_DURATION
  operationTimeRemaining.value = DEMO_OPERATION_LIFETIME

  setTimeout(() => {
    startCountdown()
  }, 100)
})
</script>

<style scoped>
.dual-timer-countdown {
  width: 100%;
  padding: 12px;
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
  border-radius: 16px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
}

.controls {
  display: flex;
  gap: 6px;
  margin-bottom: 16px;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
}

.btn-primary {
  background: linear-gradient(135deg, #0066FF 0%, #004BB5 100%);
  color: white;
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 12px rgba(0, 102, 255, 0.3);
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 102, 255, 0.4);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-heartbeat {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  color: white;
  padding: 12px 20px;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 12px rgba(34, 197, 94, 0.3);
}

.btn-heartbeat:hover:not(:disabled) {
  transform: translateY(-2px) scale(1.05);
  box-shadow: 0 6px 20px rgba(34, 197, 94, 0.4);
}

.btn-heartbeat:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-crash {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  padding: 12px 20px;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
}

.btn-crash:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(239, 68, 68, 0.4);
}

.timer-container {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 40px;
  margin-bottom: 16px;
}

.timer-ring {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.ring-svg {
  filter: drop-shadow(0 4px 12px rgba(0, 0, 0, 0.1));
}

.progress-ring {
  transform: rotate(-90deg);
  transform-origin: 50% 50%;
  transition: stroke-dashoffset 0.1s linear, stroke 0.3s ease;
}

.ring-pulse {
  animation: ring-pulse 1s ease-in-out infinite;
}

@keyframes ring-pulse {
  0%, 100% {
    stroke-width: 16;
    opacity: 1;
  }
  50% {
    stroke-width: 20;
    opacity: 0.8;
  }
}

.renewal-arc {
  transform: rotate(-90deg);
  transform-origin: 50% 50%;
  animation: renewal-sweep 0.8s ease-out forwards;
}

@keyframes renewal-sweep {
  0% {
    stroke-dashoffset: 0;
  }
  100% {
    stroke-dashoffset: var(--circumference);
  }
}

.timer-value {
  font-size: 24px;
  font-weight: 800;
  text-anchor: middle;
  transition: fill 0.3s ease;
}

.timer-label {
  font-size: 11px;
  font-weight: 600;
  fill: #64748b;
  text-anchor: middle;
}

.ring-title {
  text-align: center;
}

.title-main {
  font-size: 14px;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 4px;
}

.title-sub {
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
  font-family: 'Monaco', 'Courier New', monospace;
  margin-bottom: 4px;
}

.title-meta {
  font-size: 12px;
  color: #94a3b8;
}

.status-badge {
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 10px;
  font-weight: 700;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.status-badge.reclaimable {
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
  color: #92400e;
  border: 2px solid #f59e0b;
}

.status-badge.expired {
  background: linear-gradient(135deg, #fed7aa 0%, #fdba74 100%);
  color: #9a3412;
  border: 2px solid #f97316;
}

.heartbeat-connector {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.heartbeat-pulse {
  font-size: 24px;
  animation: heartbeat 1s ease-in-out infinite;
}

@keyframes heartbeat {
  0%, 100% {
    transform: scale(1);
  }
  25% {
    transform: scale(1.2);
  }
  50% {
    transform: scale(1);
  }
}

.heartbeat-flatline {
  font-size: 24px;
  opacity: 0.5;
}

.ecg-waveform {
  animation: ecg-pulse 1s ease-in-out infinite;
}

@keyframes ecg-pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.6;
  }
}

.info-panel {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  border-left: 4px solid #0066FF;
}

.info-item {
  display: flex;
  gap: 6px;
  align-items: center;
}

.info-label {
  font-weight: 700;
  color: #64748b;
  min-width: 140px;
}

.info-value {
  font-weight: 600;
  color: #1e293b;
}

.info-value.crashed {
  color: #ef4444;
}

.info-value.healthy {
  color: #22c55e;
}

.info-value.insight {
  font-style: italic;
  color: #0066FF;
}
</style>
