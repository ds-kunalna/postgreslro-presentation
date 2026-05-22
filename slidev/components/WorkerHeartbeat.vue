<template>
  <div class="worker-heartbeat">
    <!-- Controls -->
    <div class="controls">
      <button
        @click="startProcessing"
        :disabled="isProcessing"
        class="btn-primary"
      >
        {{ isProcessing ? 'Processing...' : 'Start Processing' }}
      </button>

      <button
        v-if="isProcessing && !crashed"
        @click="crashWorker"
        class="btn-crash"
      >
        💥 Crash Worker
      </button>

      <button
        v-if="!isProcessing && crashed"
        @click="reset"
        class="btn-reset"
      >
        Reset
      </button>

      <SpeedControl id="heartbeat-speed" :disabled="isProcessing" />
    </div>

    <!-- Timeline Visualization -->
    <div class="timeline-container">
      <!-- Time axis -->
      <svg :width="timelineWidth" :height="timelineHeight" class="timeline-svg">
        <!-- Time axis line -->
        <line
          x1="60"
          y1="60"
          :x2="timelineWidth - 40"
          y2="60"
          stroke="#cbd5e1"
          stroke-width="2"
        />

        <!-- Time markers (every 5 seconds) -->
        <g v-for="tick in timeMarkers" :key="tick.time">
          <line
            :x1="tick.x"
            y1="55"
            :x2="tick.x"
            y2="65"
            stroke="#94a3b8"
            stroke-width="2"
          />
          <text
            :x="tick.x"
            y="85"
            class="time-marker"
          >
            {{ tick.label }}
          </text>
        </g>

        <!-- Current time indicator -->
        <g v-if="isProcessing">
          <line
            :x1="currentTimeX"
            y1="30"
            :x2="currentTimeX"
            y2="90"
            stroke="#0066FF"
            stroke-width="3"
            stroke-dasharray="5,5"
            class="current-time-line"
          />
          <text
            :x="currentTimeX"
            y="20"
            class="current-time-label"
          >
            NOW: {{ currentTime.toFixed(1) }}s
          </text>
        </g>

        <!-- Claim expiration deadline -->
        <g v-if="claimDeadline > 0">
          <line
            :x1="deadlineX"
            y1="100"
            :x2="deadlineX"
            y2="140"
            :stroke="crashed && currentTime >= claimDeadline ? '#ef4444' : '#22c55e'"
            stroke-width="3"
            class="deadline-line"
          />
          <text
            :x="deadlineX"
            y="155"
            :class="['deadline-label', { expired: crashed && currentTime >= claimDeadline }]"
          >
            claimed_until: {{ claimDeadline.toFixed(1) }}s
          </text>

          <!-- Deadline extension indicators -->
          <g v-for="extension in deadlineExtensions" :key="extension.id">
            <path
              :d="getExtensionArc(extension.from, extension.to)"
              stroke="#22c55e"
              stroke-width="2"
              fill="none"
              opacity="0.6"
              class="extension-arc"
            />
          </g>
        </g>

        <!-- Heartbeat events -->
        <g v-for="beat in heartbeats" :key="beat.id">
          <circle
            :cx="timeToX(beat.time)"
            cy="120"
            r="8"
            :fill="beat.success ? '#22c55e' : '#ef4444'"
            class="heartbeat-dot"
          />
          <text
            :x="timeToX(beat.time)"
            y="115"
            class="heartbeat-icon"
          >
            {{ beat.success ? '💓' : '💔' }}
          </text>
        </g>

        <!-- Countdown timer (when crashed) -->
        <g v-if="crashed && claimTimeRemaining > 0">
          <rect
            :x="currentTimeX - 50"
            y="160"
            width="100"
            height="40"
            rx="8"
            fill="#fef3c7"
            stroke="#f59e0b"
            stroke-width="2"
          />
          <text
            :x="currentTimeX"
            y="185"
            class="countdown-text"
          >
            {{ claimTimeRemaining.toFixed(1) }}s
          </text>
        </g>

        <!-- Expiration badge -->
        <g v-if="crashed && claimTimeRemaining === 0">
          <rect
            :x="deadlineX - 80"
            y="180"
            width="160"
            height="50"
            rx="10"
            fill="#fee2e2"
            stroke="#ef4444"
            stroke-width="2"
          />
          <text
            :x="deadlineX"
            y="210"
            class="expiration-badge"
          >
            🔓 Claim Expired
          </text>
        </g>
      </svg>

      <!-- ECG Waveform -->
      <div class="ecg-container">
        <div class="ecg-label">ECG (Heartbeat Monitor)</div>
        <svg :width="timelineWidth" height="100" class="ecg-svg">
          <polyline
            :points="ecgWaveformPoints"
            stroke="#ef4444"
            stroke-width="2"
            fill="none"
            :class="{ 'ecg-flatline': crashed }"
          />
        </svg>
      </div>
    </div>

    <!-- Info Panel -->
    <div class="info-panel">
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">Worker Status:</span>
          <span :class="['info-value', crashed ? 'crashed' : 'healthy']">
            {{ crashed ? '💥 Crashed' : '✅ Healthy' }}
          </span>
        </div>
        <div class="info-item">
          <span class="info-label">Heartbeats Sent:</span>
          <span class="info-value">{{ heartbeats.length }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">Claim Renewal:</span>
          <span class="info-value">Every 5s</span>
        </div>
        <div class="info-item">
          <span class="info-label">Claim Duration:</span>
          <span class="info-value">+7s per heartbeat</span>
        </div>
      </div>

      <div class="info-description">
        <strong>How It Works:</strong> Worker sends periodic heartbeat (RefreshClaim) every 5 seconds to extend claim deadline by 7 seconds. If worker crashes, heartbeat stops and claim expires after countdown reaches 0.
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onUnmounted } from 'vue'
import { useAnimationSpeed } from '../utils/useAnimationSpeed'
import SpeedControl from './SpeedControl.vue'

const { speed, watchRestart } = useAnimationSpeed()

// Configuration
const CLAIM_RENEWAL_INTERVAL = 5 // seconds
const CLAIM_DURATION = 7 // seconds
const MAX_TIMELINE = 30 // seconds

// Dimensions
const timelineWidth = 900
const timelineHeight = 180

// State
const isProcessing = ref(false)
const crashed = ref(false)
const currentTime = ref(0)
const claimDeadline = ref(0)
const claimTimeRemaining = ref(0)

interface Heartbeat {
  id: number
  time: number
  success: boolean
}

interface DeadlineExtension {
  id: number
  from: number
  to: number
}

const heartbeats = ref<Heartbeat[]>([])
const deadlineExtensions = ref<DeadlineExtension[]>([])
let heartbeatIdCounter = 0
let extensionIdCounter = 0

// Timers
let processingInterval: NodeJS.Timeout | null = null
let heartbeatInterval: NodeJS.Timeout | null = null

// Convert time (seconds) to X coordinate
function timeToX(time: number): number {
  const usableWidth = timelineWidth - 100
  return 60 + (time / MAX_TIMELINE) * usableWidth
}

// Current time indicator position
const currentTimeX = computed(() => timeToX(currentTime.value))

// Deadline position
const deadlineX = computed(() => timeToX(claimDeadline.value))

// Time markers (every 5 seconds)
const timeMarkers = computed(() => {
  const markers = []
  for (let t = 0; t <= MAX_TIMELINE; t += 5) {
    markers.push({
      time: t,
      x: timeToX(t),
      label: `${t}s`,
    })
  }
  return markers
})

// ECG waveform points
const ecgWaveformPoints = computed(() => {
  const points: string[] = []
  const baseY = 50

  for (let i = 0; i < timelineWidth; i += 2) {
    const t = (i / timelineWidth) * currentTime.value

    if (crashed.value) {
      // Flatline after crash
      points.push(`${i},${baseY}`)
    } else {
      // Generate ECG-style waveform with spikes at heartbeat times
      let y = baseY
      for (const beat of heartbeats.value) {
        const beatX = timeToX(beat.time)
        const distance = Math.abs(i - beatX)

        if (distance < 15) {
          // Create spike
          if (distance < 5) {
            y = baseY - 30
          } else if (distance < 10) {
            y = baseY + 15
          }
        }
      }
      points.push(`${i},${y}`)
    }
  }

  return points.join(' ')
})

// Get arc path for deadline extension
function getExtensionArc(fromTime: number, toTime: number): string {
  const x1 = timeToX(fromTime)
  const x2 = timeToX(toTime)
  const y = 140
  const controlY = y - 20

  return `M ${x1},${y} Q ${(x1 + x2) / 2},${controlY} ${x2},${y}`
}

// Start processing
function startProcessing() {
  if (isProcessing.value) return

  isProcessing.value = true
  crashed.value = false
  currentTime.value = 0
  claimDeadline.value = CLAIM_DURATION
  heartbeats.value = []
  deadlineExtensions.value = []

  // Add initial claim
  sendHeartbeat()

  // Start time progression
  processingInterval = setInterval(() => {
    currentTime.value += 0.1 * speed.value

    // Update countdown if crashed
    if (crashed.value) {
      claimTimeRemaining.value = Math.max(0, claimDeadline.value - currentTime.value)

      if (claimTimeRemaining.value === 0) {
        // Claim expired
        if (processingInterval) clearInterval(processingInterval)
      }
    }

    // Stop at max timeline
    if (currentTime.value >= MAX_TIMELINE) {
      stopProcessing()
    }
  }, 100)

  // Start heartbeat interval
  heartbeatInterval = setInterval(() => {
    if (!crashed.value) {
      sendHeartbeat()
    }
  }, (CLAIM_RENEWAL_INTERVAL * 1000) / speed.value)
}

// Send heartbeat (extends deadline)
function sendHeartbeat() {
  const beatTime = currentTime.value

  // Record heartbeat event
  heartbeats.value.push({
    id: heartbeatIdCounter++,
    time: beatTime,
    success: true,
  })

  // Extend deadline
  const oldDeadline = claimDeadline.value
  claimDeadline.value = currentTime.value + CLAIM_DURATION

  // Record extension arc
  deadlineExtensions.value.push({
    id: extensionIdCounter++,
    from: oldDeadline,
    to: claimDeadline.value,
  })
}

// Crash worker
function crashWorker() {
  crashed.value = true
  claimTimeRemaining.value = claimDeadline.value - currentTime.value

  // Stop heartbeat
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval)
    heartbeatInterval = null
  }

  // Add failed heartbeat marker
  heartbeats.value.push({
    id: heartbeatIdCounter++,
    time: currentTime.value,
    success: false,
  })
}

// Stop processing
function stopProcessing() {
  if (processingInterval) {
    clearInterval(processingInterval)
    processingInterval = null
  }
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval)
    heartbeatInterval = null
  }
  isProcessing.value = false
}

// Reset
function reset() {
  stopProcessing()
  currentTime.value = 0
  claimDeadline.value = 0
  heartbeats.value = []
  deadlineExtensions.value = []
  crashed.value = false
  claimTimeRemaining.value = 0
}

// Cleanup
onUnmounted(() => {
  stopProcessing()
})

// Watch for speed changes and restart animation
watchRestart(isProcessing, () => {
  reset()

  setTimeout(() => {
    startProcessing()
  }, 100)
})
</script>

<style scoped>
.worker-heartbeat {
  width: 100%;
  padding: 12px;
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
  border-radius: 16px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
}

.controls {
  display: flex;
  gap: 6px;
  margin-bottom: 12px;
  align-items: center;
  justify-content: center;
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

.btn-reset {
  background: #64748b;
  color: white;
  padding: 12px 20px;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-reset:hover {
  background: #475569;
}

.timeline-container {
  background: white;
  border-radius: 12px;
  padding: 12px;
  margin-bottom: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.timeline-svg {
  width: 100%;
  height: auto;
  overflow: visible;
}

.time-marker {
  font-size: 12px;
  font-weight: 600;
  fill: #94a3b8;
  text-anchor: middle;
}

.current-time-line {
  animation: pulse-line 1s ease-in-out infinite;
}

@keyframes pulse-line {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.6;
  }
}

.current-time-label {
  font-size: 10px;
  font-weight: 700;
  fill: #0066FF;
  text-anchor: middle;
}

.deadline-line {
  transition: stroke 0.3s ease;
}

.deadline-label {
  font-size: 12px;
  font-weight: 700;
  fill: #22c55e;
  text-anchor: middle;
  transition: fill 0.3s ease;
}

.deadline-label.expired {
  fill: #ef4444;
}

.extension-arc {
  animation: arc-appear 0.5s ease-out;
}

@keyframes arc-appear {
  0% {
    opacity: 0;
    stroke-dasharray: 100;
    stroke-dashoffset: 100;
  }
  100% {
    opacity: 0.6;
    stroke-dashoffset: 0;
  }
}

.heartbeat-dot {
  animation: heartbeat-appear 0.3s ease-out;
}

@keyframes heartbeat-appear {
  0% {
    r: 0;
    opacity: 0;
  }
  50% {
    r: 12;
    opacity: 1;
  }
  100% {
    r: 8;
    opacity: 1;
  }
}

.heartbeat-icon {
  font-size: 12px;
  text-anchor: middle;
}

.countdown-text {
  font-size: 14px;
  font-weight: 800;
  fill: #92400e;
  text-anchor: middle;
}

.expiration-badge {
  font-size: 16px;
  font-weight: 800;
  fill: #991b1b;
  text-anchor: middle;
}

.ecg-container {
  margin-top: 20px;
}

.ecg-label {
  font-size: 11px;
  font-weight: 700;
  color: #64748b;
  margin-bottom: 8px;
}

.ecg-svg {
  width: 100%;
  height: auto;
  background: #1e293b;
  border-radius: 8px;
  padding: 10px;
}

.ecg-flatline {
  animation: flatline-fade 1s ease-out forwards;
}

@keyframes flatline-fade {
  0% {
    stroke: #ef4444;
    opacity: 1;
  }
  100% {
    stroke: #94a3b8;
    opacity: 0.5;
  }
}

.info-panel {
  padding: 12px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  border-left: 4px solid #0066FF;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  margin-bottom: 16px;
}

.info-item {
  display: flex;
  gap: 8px;
  align-items: center;
}

.info-label {
  font-weight: 700;
  color: #64748b;
  min-width: 120px;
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

.info-description {
  font-size: 11px;
  line-height: 1.6;
  color: #475569;
  padding-top: 16px;
  border-top: 2px solid #f1f5f9;
}
</style>
