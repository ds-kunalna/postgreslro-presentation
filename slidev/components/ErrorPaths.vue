<template>
  <div class="error-paths-container" :style="scaleStyle">
    <!-- Speed Controls -->
    <SpeedControl id="error-speed" />

    <!-- Scenario Cards -->
    <div class="scenarios">
      <div
        class="scenario-card"
        v-for="scen in scenarios"
        :key="scen.id"
        :class="{ active: activeScenario === scen.id }"
        @click="runScenario(scen.id)"
      >
        <div class="scenario-icon">{{ scen.icon }}</div>
        <div class="scenario-title">{{ scen.title }}</div>
        <div class="scenario-desc">{{ scen.description }}</div>
      </div>
    </div>

    <!-- State Machine Diagram -->
    <div class="state-machine">
      <svg viewBox="0 0 800 600" class="state-diagram">
        <!-- Connections -->
        <g class="connections">
          <!-- queued → running -->
          <path
            d="M 200 300 L 360 300"
            class="connection"
            :class="{ active: activePath === 'queued-running' }"
          />

          <!-- running → done -->
          <path
            d="M 440 300 L 600 300"
            class="connection success"
            :class="{ active: activePath === 'running-done' }"
          />

          <!-- running → failed (exhaustion) -->
          <path
            d="M 430 335 L 505 425"
            class="connection error"
            :class="{ active: activePath === 'running-failed' }"
          />

          <!-- running → expired (claim timeout) -->
          <path
            d="M 370 335 L 295 425"
            class="connection error"
            :class="{ active: activePath === 'running-expired' }"
          />

          <!-- queued → expired (lifetime exceeded) -->
          <path
            d="M 180 335 L 230 425"
            class="connection error"
            :class="{ active: activePath === 'queued-expired' }"
          />

          <!-- (any) → canceled -->
          <path
            d="M 400 260 L 400 190"
            class="connection"
            :class="{ active: activePath === 'any-canceled' }"
          />

          <!-- (any) → deleted -->
          <path
            d="M 640 335 L 640 425"
            class="connection"
            :class="{ active: activePath === 'any-deleted' }"
          />
        </g>

        <!-- State Nodes -->
        <g class="states">
          <!-- running (CENTER) -->
          <g class="state" :class="{ active: currentState === 'running' }" transform="translate(400, 300)">
            <circle r="45" class="state-circle running" />
            <text class="state-label">running</text>
            <text class="state-meta" y="65" v-if="claimCount > 0">
              claim_count: {{ claimCount }}
            </text>
          </g>

          <!-- queued (LEFT) -->
          <g class="state" :class="{ active: currentState === 'queued' }" transform="translate(160, 300)">
            <circle r="40" class="state-circle queued" />
            <text class="state-label">queued</text>
          </g>

          <!-- done (RIGHT) -->
          <g class="state" :class="{ active: currentState === 'done' }" transform="translate(640, 300)">
            <circle r="40" class="state-circle done" />
            <text class="state-label">done</text>
          </g>

          <!-- canceled (TOP) -->
          <g class="state" :class="{ active: currentState === 'canceled' }" transform="translate(400, 150)">
            <circle r="35" class="state-circle canceled" />
            <text class="state-label">canceled</text>
          </g>

          <!-- expired (BOTTOM-LEFT) -->
          <g class="state" :class="{ active: currentState === 'expired' }" transform="translate(260, 460)">
            <circle r="40" class="state-circle expired" />
            <text class="state-label">expired</text>
          </g>

          <!-- failed (BOTTOM-CENTER) -->
          <g class="state" :class="{ active: currentState === 'failed' }" transform="translate(540, 460)">
            <circle r="40" class="state-circle failed" />
            <text class="state-label">failed</text>
          </g>

          <!-- deleted (BOTTOM-RIGHT) -->
          <g class="state" :class="{ active: currentState === 'deleted' }" transform="translate(640, 460)">
            <circle r="35" class="state-circle deleted" />
            <text class="state-label">deleted</text>
          </g>
        </g>
      </svg>

      <!-- Status Badge -->
      <div class="status-badge" v-if="statusBadge" :class="statusBadge.type">
        <div class="badge-status">Status: {{ statusBadge.status }}</div>
        <div class="badge-code" v-if="statusBadge.code">{{ statusBadge.code }}</div>
        <div class="badge-note" v-if="statusBadge.note">{{ statusBadge.note }}</div>
      </div>
    </div>

    <!-- Legend -->
    <div class="legend">
      <div class="legend-section">
        <h4>States</h4>
        <div class="legend-items">
          <div class="legend-item"><span class="dot queued"></span> Transient (processing)</div>
          <div class="legend-item"><span class="dot done"></span> Terminal (success)</div>
          <div class="legend-item"><span class="dot failed"></span> Terminal (failure)</div>
        </div>
      </div>
      <div class="legend-section">
        <h4>Retriable</h4>
        <div class="legend-items">
          <div class="legend-item"><span class="dot expired"></span> Can retry with RetryOnError</div>
          <div class="legend-item"><span class="dot failed"></span> Can retry with RetryOnError</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useAnimationSpeed } from '../utils/useAnimationSpeed'
import { useComponentScale } from '../utils/useComponentScale'
import SpeedControl from './SpeedControl.vue'

const { sleep, watchRestart } = useAnimationSpeed()

// Props
interface Props {
  scale?: number
}

const props = withDefaults(defineProps<Props>(), {
  scale: 1.0
})

const { scaleStyle } = useComponentScale(props, 'top center')

type State = 'queued' | 'running' | 'done' | 'failed' | 'expired' | 'canceled' | 'deleted'
type ScenarioId = 'worker-crash' | 'max-retries' | 'user-cancel' | 'lifetime-exceeded' | 'soft-delete'

interface Scenario {
  id: ScenarioId
  icon: string
  title: string
  description: string
}

interface StatusBadge {
  type: string
  status: string
  code?: string
  note?: string
}

const scenarios: Scenario[] = [
  {
    id: 'worker-crash',
    icon: '💥',
    title: 'Worker Crash',
    description: 'claimed_until expires → running → expired'
  },
  {
    id: 'max-retries',
    icon: '🔄',
    title: 'Max Retries (3)',
    description: 'claimed_count >= 3 → running → failed'
  },
  {
    id: 'user-cancel',
    icon: '🛑',
    title: 'User Cancels',
    description: '(any) → canceled'
  },
  {
    id: 'lifetime-exceeded',
    icon: '⏰',
    title: 'Lifetime Exceeded',
    description: 'expires_at timeout → expired'
  },
  {
    id: 'soft-delete',
    icon: '🗑️',
    title: 'Soft Delete',
    description: '(any) → deleted'
  }
]

const currentState = ref<State>('queued')
const activeScenario = ref<ScenarioId | null>(null)
const activePath = ref<string | null>(null)
const claimCount = ref(0)
const statusBadge = ref<StatusBadge | null>(null)
const isRunning = ref(false)

async function runScenario(id: ScenarioId) {
  activeScenario.value = id
  isRunning.value = true
  currentState.value = 'queued'
  claimCount.value = 0
  statusBadge.value = null
  activePath.value = null

  await sleep(500)

  switch (id) {
    case 'worker-crash':
      await workerCrashScenario()
      break
    case 'max-retries':
      await maxRetriesScenario()
      break
    case 'user-cancel':
      await userCancelScenario()
      break
    case 'lifetime-exceeded':
      await lifetimeExceededScenario()
      break
    case 'soft-delete':
      await softDeleteScenario()
      break
  }

  isRunning.value = false
}

async function workerCrashScenario() {
  // Transition to running
  activePath.value = 'queued-running'
  await sleep(1000)
  currentState.value = 'running'
  claimCount.value = 1
  activePath.value = null
  await sleep(1000)

  // Worker crashes, claim expires
  activePath.value = 'running-expired'
  await sleep(1000)
  currentState.value = 'expired'

  statusBadge.value = {
    type: 'error',
    status: 'EXPIRED',
    code: 'Code: DeadlineExceeded',
    note: 'Retriable with RetryOnError=true'
  }
}

async function maxRetriesScenario() {
  // Transition to running
  activePath.value = 'queued-running'
  await sleep(1000)
  currentState.value = 'running'
  activePath.value = null

  // Show claim attempts
  for (let i = 1; i <= 3; i++) {
    await sleep(800)
    claimCount.value = i
  }

  await sleep(500)

  // Exhaustion → failed
  activePath.value = 'running-failed'
  await sleep(1000)
  currentState.value = 'failed'

  statusBadge.value = {
    type: 'error',
    status: 'FAILED',
    code: 'Code: ResourceExhausted',
    note: 'Retry limit reached (claimed_count >= 3)'
  }
}

async function userCancelScenario() {
  // Start in running
  currentState.value = 'running'
  await sleep(1000)

  // User cancels
  activePath.value = 'any-canceled'
  await sleep(1000)
  currentState.value = 'canceled'

  statusBadge.value = {
    type: 'warning',
    status: 'CANCELED',
    code: 'Code: Canceled',
    note: 'User-initiated cancellation'
  }
}

async function lifetimeExceededScenario() {
  // expires_at timeout while queued
  await sleep(1000)
  activePath.value = 'queued-expired'
  await sleep(1000)
  currentState.value = 'expired'

  statusBadge.value = {
    type: 'error',
    status: 'EXPIRED',
    code: 'Code: DeadlineExceeded',
    note: 'Operation lifetime (240h) exceeded'
  }
}

async function softDeleteScenario() {
  // Transition to done
  activePath.value = 'queued-running'
  await sleep(1000)
  currentState.value = 'running'
  activePath.value = null
  await sleep(500)

  activePath.value = 'running-done'
  await sleep(1000)
  currentState.value = 'done'
  activePath.value = null
  await sleep(1000)

  // Soft delete
  activePath.value = 'any-deleted'
  await sleep(1000)
  currentState.value = 'deleted'

  statusBadge.value = {
    type: 'neutral',
    status: 'DELETED',
    code: 'Code: NotFound',
    note: 'Soft-deleted, GC in 24h'
  }
}

// Watch for speed changes and restart animation
watchRestart(isRunning, () => {
  if (activeScenario.value) {
    const scenario = activeScenario.value
    currentState.value = 'queued'
    claimCount.value = 0
    statusBadge.value = null
    activePath.value = null

    setTimeout(() => {
      runScenario(scenario)
    }, 100)
  }
})
</script>

<style scoped>
.error-paths-container {
  width: 100%;
  padding: 0.75rem;
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
  border-radius: 12px;
}

.scenarios {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.scenario-card {
  padding: 0.75rem;
  background: white;
  border-radius: 8px;
  border: 2px solid #e2e8f0;
  cursor: pointer;
  transition: all 0.3s;
  text-align: center;
}

.scenario-card:hover {
  border-color: #0066FF;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 102, 255, 0.15);
}

.scenario-card.active {
  border-color: #0066FF;
  background: linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%);
  box-shadow: 0 4px 12px rgba(0, 102, 255, 0.25);
}

.scenario-icon {
  font-size: 1.75rem;
  margin-bottom: 0.25rem;
}

.scenario-title {
  font-weight: 700;
  font-size: 0.8rem;
  margin-bottom: 0.25rem;
  color: #0f172a;
}

.scenario-desc {
  font-size: 0.65rem;
  color: #64748b;
  line-height: 1.3;
}

.state-machine {
  position: relative;
  padding: 1rem;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.state-diagram {
  width: 100%;
  height: 280px;
}

.connection {
  stroke: #cbd5e1;
  stroke-width: 2;
  fill: none;
  transition: all 0.5s;
  marker-end: url(#arrow);
}

.connection.success {
  stroke: #22c55e;
}

.connection.error {
  stroke: #ef4444;
}

.connection.active {
  stroke-width: 4;
  stroke: #0066FF;
  stroke-dasharray: 10, 5;
  animation: dash 1s linear infinite;
}

@keyframes dash {
  to {
    stroke-dashoffset: -15;
  }
}

.state {
  cursor: pointer;
  transition: all 0.3s;
}

.state.active .state-circle {
  stroke-width: 4;
  filter: drop-shadow(0 0 10px currentColor);
  transform: scale(1.1);
}

.state-circle {
  transition: all 0.5s;
  stroke-width: 2;
}

.state-circle.queued {
  fill: #fef3c7;
  stroke: #fbbf24;
}

.state-circle.running {
  fill: #dbeafe;
  stroke: #3b82f6;
}

.state-circle.done {
  fill: #dcfce7;
  stroke: #22c55e;
}

.state-circle.failed {
  fill: #fee2e2;
  stroke: #ef4444;
}

.state-circle.expired {
  fill: #fed7aa;
  stroke: #f97316;
}

.state-circle.canceled {
  fill: #f1f5f9;
  stroke: #94a3b8;
}

.state-circle.deleted {
  fill: #e2e8f0;
  stroke: #64748b;
}

.state-label {
  text-anchor: middle;
  dominant-baseline: middle;
  font-size: 11px;
  font-weight: 600;
  fill: #0f172a;
}

.state-meta {
  text-anchor: middle;
  font-size: 9px;
  fill: #64748b;
  font-family: 'Fira Code', monospace;
}

.status-badge {
  position: absolute;
  top: 1rem;
  right: 1rem;
  padding: 0.5rem 0.75rem;
  border-radius: 6px;
  border: 2px solid;
  background: white;
  min-width: 180px;
  animation: slideIn 0.5s ease-out;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateX(20px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.status-badge.error {
  border-color: #ef4444;
  background: linear-gradient(135deg, #fee2e2 0%, #fecaca 100%);
}

.status-badge.warning {
  border-color: #fbbf24;
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
}

.status-badge.neutral {
  border-color: #94a3b8;
  background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%);
}

.badge-status {
  font-weight: 700;
  font-size: 0.85rem;
  margin-bottom: 0.25rem;
}

.badge-code {
  font-size: 0.85rem;
  font-family: 'Fira Code', monospace;
  color: #64748b;
  margin-bottom: 0.5rem;
}

.badge-note {
  font-size: 0.8rem;
  color: #64748b;
  font-style: italic;
  line-height: 1.4;
}

.legend {
  display: flex;
  gap: 3rem;
  margin-top: 2rem;
  padding: 1.5rem;
  background: white;
  border-radius: 8px;
  justify-content: center;
}

.legend-section h4 {
  font-size: 0.85rem;
  color: #64748b;
  margin: 0 0 0.75rem 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.legend-items {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.85rem;
  color: #0f172a;
}

.dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid;
  flex-shrink: 0;
}

.dot.queued {
  background: #fef3c7;
  border-color: #fbbf24;
}

.dot.done {
  background: #dcfce7;
  border-color: #22c55e;
}

.dot.failed {
  background: #fee2e2;
  border-color: #ef4444;
}

.dot.expired {
  background: #fed7aa;
  border-color: #f97316;
}
</style>
