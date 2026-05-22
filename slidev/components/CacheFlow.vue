<template>
  <div class="cache-flow-container">
    <div class="controls">
      <div class="controls-row">
        <button @click="runAnimation('hit-active')" class="btn btn-primary">
          Hit in Active
        </button>
        <button @click="runAnimation('hit-inactive')" class="btn btn-secondary">
          Hit in Inactive
        </button>
        <button @click="runAnimation('miss-both')" class="btn btn-danger">
          Miss Both
        </button>
        <label class="toggle">
          <input type="checkbox" v-model="forceRetryOnError" />
          <span>Force Retry on Error</span>
        </label>
      </div>
      <SpeedControl id="cache-speed" />
    </div>

    <div class="animation-area">
      <!-- Input Request -->
      <div class="stage-column">
        <h3>1. Request</h3>
        <div class="request-box" :class="{ active: currentStage >= 1 }">
          <div class="icon">📦</div>
          <div class="label">ComputeRequest</div>
          <div class="proto-label">protobuf</div>
        </div>
      </div>

      <!-- Arrow 1 -->
      <div class="arrow-column">
        <svg class="arrow" viewBox="0 0 100 50" :class="{ active: currentStage >= 2 }">
          <path d="M 10 25 L 90 25" stroke="currentColor" stroke-width="2" fill="none" marker-end="url(#arrowhead)" />
        </svg>
      </div>

      <!-- SHA1 Hash -->
      <div class="stage-column">
        <h3>2. SHA1 Hash</h3>
        <div class="hash-box" :class="{ active: currentStage >= 2, computing: currentStage === 2 }">
          <div class="hash-label">SHA1</div>
          <div class="hash-value" v-if="currentStage >= 3">
            {{ displayHash }}
          </div>
          <div class="hash-computing" v-if="currentStage === 2">
            <div class="spinner"></div>
          </div>
        </div>
      </div>

      <!-- Arrow 2 -->
      <div class="arrow-column">
        <svg class="arrow" viewBox="0 0 100 50" :class="{ active: currentStage >= 3 }">
          <path d="M 10 25 L 90 25" stroke="currentColor" stroke-width="2" fill="none" marker-end="url(#arrowhead)" />
        </svg>
      </div>

      <!-- Database Tables -->
      <div class="stage-column tables">
        <h3>3. Cache Lookup</h3>
        <div class="tables-stack">
          <!-- Active Table -->
          <div
            class="db-table active-table"
            :class="{
              probing: currentStage === 4 && scenario !== 'hit-active',
              hit: currentStage === 5 && scenario === 'hit-active',
              miss: currentStage === 5 && scenario !== 'hit-active'
            }"
          >
            <div class="table-header">
              <span class="table-name">workitems_active</span>
              <span class="table-badge hot">HOT</span>
            </div>
            <div class="table-body">
              <div class="table-row" v-if="scenario === 'hit-active' && currentStage >= 5">
                <span class="cell-key">{{ truncateHash(cacheKey, 6) }}</span>
                <span class="cell-status done">✓</span>
              </div>
              <div class="table-row empty" v-else>
                <span class="cell-empty">No match</span>
              </div>
            </div>
          </div>

          <!-- Cascade Arrow -->
          <svg
            class="cascade-arrow"
            viewBox="0 0 50 60"
            v-if="currentStage >= 5 && scenario !== 'hit-active'"
            :class="{ active: currentStage >= 6 }"
          >
            <path d="M 25 10 L 25 50" stroke="#f97316" stroke-width="3" fill="none" marker-end="url(#arrowhead-orange)" stroke-dasharray="5,5">
              <animate attributeName="stroke-dashoffset" from="0" to="-10" dur="1s" repeatCount="indefinite" />
            </path>
          </svg>

          <!-- Inactive Table -->
          <div
            class="db-table inactive-table"
            :class="{
              probing: currentStage === 6,
              hit: currentStage === 7 && scenario === 'hit-inactive',
              miss: currentStage === 7 && scenario === 'miss-both'
            }"
            v-if="currentStage >= 6"
          >
            <div class="table-header">
              <span class="table-name">workitems_inactive</span>
              <span class="table-badge cold">COLD</span>
            </div>
            <div class="table-body">
              <div class="table-row" v-if="scenario === 'hit-inactive' && currentStage >= 7">
                <span class="cell-key">{{ truncateHash(cacheKey, 6) }}</span>
                <span class="cell-status failed" v-if="forceRetryOnError">✗</span>
                <span class="cell-status done" v-else>✓</span>
              </div>
              <div class="table-row empty" v-else>
                <span class="cell-empty">No match</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Arrow 3 -->
      <div class="arrow-column">
        <svg class="arrow" viewBox="0 0 100 50" :class="{ active: currentStage >= 8 }">
          <path d="M 10 25 L 90 25" stroke="currentColor" stroke-width="2" fill="none" marker-end="url(#arrowhead)" />
        </svg>
      </div>

      <!-- Result -->
      <div class="stage-column">
        <h3>4. Result</h3>
        <div class="result-box" :class="{ active: currentStage >= 8, [resultType]: true }">
          <div class="result-icon">{{ resultIcon }}</div>
          <div class="result-label">{{ resultLabel }}</div>
        </div>
      </div>
    </div>

    <!-- SVG Markers -->
    <svg width="0" height="0">
      <defs>
        <marker id="arrowhead" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
          <polygon points="0 0, 10 3, 0 6" fill="currentColor" />
        </marker>
        <marker id="arrowhead-orange" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
          <polygon points="0 0, 10 3, 0 6" fill="#f97316" />
        </marker>
      </defs>
    </svg>

    <!-- Legend -->
    <div class="legend">
      <div class="legend-item">
        <span class="legend-badge hot">HOT</span>
        <span>Active table: frequently queried</span>
      </div>
      <div class="legend-item">
        <span class="legend-badge cold">COLD</span>
        <span>Inactive table: archive storage</span>
      </div>
      <div class="legend-item" v-if="forceRetryOnError">
        <span class="legend-icon">✗</span>
        <span>Failed/expired cache: retry enabled</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { truncateHash as truncateHashUtil } from '../utils/animations'
import { useAnimationSpeed } from '../utils/useAnimationSpeed'
import SpeedControl from './SpeedControl.vue'

type Scenario = 'hit-active' | 'hit-inactive' | 'miss-both'

const { sleep, watchRestart } = useAnimationSpeed(1.0)

const currentStage = ref(0)
const scenario = ref<Scenario | null>(null)
const forceRetryOnError = ref(false)
const cacheKey = ref('')
const isRunning = ref(false)

const displayHash = computed(() => truncateHashUtil(cacheKey.value, 8))

const resultType = computed(() => {
  if (currentStage.value < 8) return ''
  if (scenario.value === 'hit-active') return 'success'
  if (scenario.value === 'hit-inactive' && !forceRetryOnError.value) return 'success'
  if (scenario.value === 'hit-inactive' && forceRetryOnError.value) return 'warning'
  return 'error'
})

const resultIcon = computed(() => {
  if (resultType.value === 'success') return '✓'
  if (resultType.value === 'warning') return '↻'
  if (resultType.value === 'error') return '+'
  return ''
})

const resultLabel = computed(() => {
  if (resultType.value === 'success') return 'Cache Hit\nReturn existing ID'
  if (resultType.value === 'warning') return 'Retry\nCreate new workitem'
  if (resultType.value === 'error') return 'Cache Miss\nEnqueue new'
  return ''
})

function truncateHash(hash: string, length: number): string {
  return truncateHashUtil(hash, length)
}

async function runAnimation(type: Scenario) {
  // Reset
  isRunning.value = true
  currentStage.value = 0
  scenario.value = type

  // Generate random SHA1 hash (40 hex chars)
  cacheKey.value = Array.from({ length: 40 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join('')

  // Stage 1: Show request
  await sleep(500)
  currentStage.value = 1

  // Stage 2: Computing SHA1
  await sleep(500)
  currentStage.value = 2

  // Stage 3: Show hash
  await sleep(1000)
  currentStage.value = 3

  // Stage 4: Probe active table
  await sleep(500)
  currentStage.value = 4

  // Stage 5: Active table result
  await sleep(800)
  currentStage.value = 5

  if (type === 'hit-active') {
    // Hit in active - skip to result
    await sleep(500)
    currentStage.value = 8
  } else {
    // Miss in active - cascade to inactive
    await sleep(800)
    currentStage.value = 6

    // Stage 7: Inactive table result
    await sleep(800)
    currentStage.value = 7

    // Stage 8: Final result
    await sleep(500)
    currentStage.value = 8
  }

  isRunning.value = false
}

// Watch for speed changes and restart animation
watchRestart(isRunning, () => {
  if (scenario.value) {
    const currentScenario = scenario.value
    currentStage.value = 0

    setTimeout(() => {
      runAnimation(currentScenario)
    }, 100)
  }
})
</script>

<style scoped>
.cache-flow-container {
  width: 100%;
  padding: 0.75rem;
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
  border-radius: 12px;
}

.controls {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.controls-row {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  align-items: center;
}

.speed-controls {
  display: flex;
  gap: 0.4rem;
  align-items: center;
}

.btn {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 6px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  font-size: 0.85rem;
}

.btn-primary {
  background: #22c55e;
  color: white;
}

.btn-primary:hover {
  background: #16a34a;
  transform: translateY(-2px);
}

.btn-secondary {
  background: #3b82f6;
  color: white;
}

.btn-secondary:hover {
  background: #2563eb;
  transform: translateY(-2px);
}

.btn-danger {
  background: #ef4444;
  color: white;
}

.btn-danger:hover {
  background: #dc2626;
  transform: translateY(-2px);
}

.toggle {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.9rem;
  cursor: pointer;
}

.animation-area {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 1rem;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.stage-column {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
}

.stage-column h3 {
  font-size: 0.7rem;
  color: #64748b;
  margin: 0;
  text-align: center;
}

.arrow-column {
  flex: 0 0 60px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.arrow {
  width: 100%;
  height: 30px;
  color: #cbd5e1;
  transition: color 0.5s;
}

.arrow.active {
  color: #0066FF;
}

.request-box,
.hash-box,
.result-box {
  width: 100%;
  padding: 0.75rem;
  border-radius: 6px;
  background: #f1f5f9;
  border: 2px solid #e2e8f0;
  text-align: center;
  transition: all 0.5s;
  opacity: 0.3;
}

.request-box.active,
.hash-box.active,
.result-box.active {
  opacity: 1;
  border-color: #0066FF;
  box-shadow: 0 0 12px rgba(0, 102, 255, 0.2);
}

.request-box .icon {
  font-size: 1.75rem;
}

.request-box .label {
  font-weight: 600;
  margin-top: 0.25rem;
  font-size: 0.8rem;
}

.request-box .proto-label {
  font-size: 0.65rem;
  color: #94a3b8;
  margin-top: 0.1rem;
}

.hash-box.computing {
  border-color: #fbbf24;
}

.hash-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
  margin-bottom: 0.25rem;
}

.hash-value {
  font-family: 'Fira Code', monospace;
  font-size: 0.85rem;
  color: #0f172a;
  padding: 0.35rem;
  background: #e2e8f0;
  border-radius: 4px;
}

.spinner {
  width: 24px;
  height: 24px;
  border: 2px solid #e2e8f0;
  border-top-color: #fbbf24;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin: 0 auto;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.tables-stack {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: center;
  width: 100%;
}

.db-table {
  width: 100%;
  border-radius: 6px;
  border: 2px solid #e2e8f0;
  background: white;
  transition: all 0.5s;
  opacity: 0.5;
}

.db-table.probing {
  opacity: 1;
  border-color: #fbbf24;
  box-shadow: 0 0 15px rgba(251, 191, 36, 0.3);
  animation: pulse 0.8s ease-in-out;
}

.db-table.hit {
  opacity: 1;
  border-color: #22c55e;
  box-shadow: 0 0 20px rgba(34, 197, 94, 0.3);
}

.db-table.miss {
  opacity: 1;
  border-color: #94a3b8;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.4rem 0.6rem;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
}

.table-name {
  font-family: 'Fira Code', monospace;
  font-size: 0.7rem;
  font-weight: 600;
}

.table-badge {
  padding: 0.2rem 0.4rem;
  border-radius: 3px;
  font-size: 0.6rem;
  font-weight: 700;
}

.table-badge.hot {
  background: #fee2e2;
  color: #dc2626;
}

.table-badge.cold {
  background: #dbeafe;
  color: #2563eb;
}

.table-body {
  padding: 0.5rem;
}

.table-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.35rem;
  background: #f8fafc;
  border-radius: 3px;
}

.table-row.empty {
  justify-content: center;
  color: #94a3b8;
  font-style: italic;
}

.cell-key {
  font-family: 'Fira Code', monospace;
  font-size: 0.85rem;
}

.cell-status {
  font-size: 1.2rem;
}

.cell-status.done {
  color: #22c55e;
}

.cell-status.failed {
  color: #ef4444;
}

.cascade-arrow {
  width: 40px;
  height: 60px;
  opacity: 0;
  transition: opacity 0.5s;
}

.cascade-arrow.active {
  opacity: 1;
}

.result-box.success {
  background: linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%);
  border-color: #22c55e;
}

.result-box.warning {
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
  border-color: #fbbf24;
}

.result-box.error {
  background: linear-gradient(135deg, #fee2e2 0%, #fecaca 100%);
  border-color: #ef4444;
}

.result-icon {
  font-size: 2rem;
}

.result-label {
  margin-top: 0.25rem;
  font-weight: 600;
  font-size: 0.75rem;
  white-space: pre-line;
  line-height: 1.3;
}

.legend {
  display: flex;
  gap: 1rem;
  margin-top: 1rem;
  padding: 0.5rem;
  background: white;
  border-radius: 6px;
  justify-content: center;
  flex-wrap: wrap;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.7rem;
  color: #64748b;
}

.legend-badge {
  padding: 0.2rem 0.4rem;
  border-radius: 3px;
  font-size: 0.6rem;
  font-weight: 700;
}

.legend-icon {
  font-size: 1rem;
}

@media (max-width: 768px) {
  .animation-area {
    flex-direction: column;
  }

  .arrow-column {
    transform: rotate(90deg);
  }
}
</style>
