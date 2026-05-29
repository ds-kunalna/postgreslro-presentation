<template>
  <div class="rolling-deployment">
    <div class="controls-container">
      <div class="controls">
        <button @click="previousStep" :disabled="currentStep <= 0" class="btn-nav">
          &#8592; Previous
        </button>
        <button @click="resetFlow" class="btn-secondary">Reset</button>
        <button @click="nextStep" :disabled="currentStep >= steps.length - 1" class="btn-nav">
          Next &#8594;
        </button>
      </div>
      <div class="progress-container">
        <div class="progress-bar">
          <div class="progress-fill" :style="{ width: `${(currentStep / (steps.length - 1)) * 100}%` }"></div>
        </div>
        <div class="progress-label">{{ steps[currentStep].title }}</div>
      </div>
    </div>

    <svg :viewBox="`0 0 ${svgW} ${svgH}`" class="deployment-diagram">
      <defs>
        <marker id="dep-arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
          <polygon points="0 0, 8 3, 0 6" fill="#0066FF" />
        </marker>
        <marker id="dep-arrow-gray" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
          <polygon points="0 0, 8 3, 0 6" fill="#cbd5e1" />
        </marker>
      </defs>

      <!-- Labels row -->
      <text :x="colWorkers" y="28" class="col-label">Worker Pods</text>
      <text :x="colTable" y="28" class="col-label">Active Versions</text>
      <text :x="colRequest" y="28" class="col-label">New Request</text>
      <text :x="colResolved" y="28" class="col-label">Resolves To</text>

      <!-- Divider line -->
      <line x1="20" :y1="38" :x2="svgW - 20" :y2="38" stroke="#e2e8f0" stroke-width="1" />

      <!-- Worker pods -->
      <g v-for="(pod, i) in currentPods" :key="'pod-' + i"
         :transform="`translate(${colWorkers}, ${50 + i * 45})`">
        <rect x="-55" y="-18" width="110" height="36" rx="6"
              :fill="pod.version === '1.0.0' ? '#dbeafe' : '#dcfce7'"
              :stroke="pod.version === '1.0.0' ? '#3b82f6' : '#22c55e'"
              stroke-width="2"
              :opacity="pod.active ? 1 : 0.35"
              class="pod-rect" />
        <text y="1" class="pod-label" :fill="pod.active ? '#1e293b' : '#94a3b8'">
          Worker v{{ pod.version }}
        </text>
        <!-- Heartbeat indicator -->
        <circle v-if="pod.active" cx="45" cy="0" r="5"
                :fill="pod.version === '1.0.0' ? '#3b82f6' : '#22c55e'"
                class="heartbeat-dot" />
        <circle v-if="!pod.active" cx="45" cy="0" r="5" fill="#e2e8f0" stroke="#cbd5e1" stroke-width="1" />
      </g>

      <!-- Arrow: Workers → Table -->
      <g v-for="(pod, i) in currentPods.filter(p => p.active)" :key="'arr-' + i">
        <line
          :x1="colWorkers + 60" :y1="50 + currentPods.indexOf(pod) * 45"
          :x2="colTable - 50" :y2="tableY"
          stroke="#cbd5e1" stroke-width="1.5" stroke-dasharray="4,3"
          marker-end="url(#dep-arrow-gray)" />
      </g>

      <!-- Active versions table -->
      <g :transform="`translate(${colTable}, ${tableY})`">
        <rect x="-48" y="-30" width="96" height="60" rx="6"
              fill="white" stroke="#e2e8f0" stroke-width="2" />
        <text y="-16" class="table-header-text">worker_versions</text>
        <text v-for="(ver, i) in currentActiveVersions" :key="'ver-' + i"
              :y="2 + i * 18" class="table-version"
              :fill="ver === resolvedVersion ? '#0066FF' : '#475569'">
          {{ ver }}
        </text>
      </g>

      <!-- Arrow: Table → Request -->
      <line v-if="showRequest"
            :x1="colTable + 50" :y1="tableY"
            :x2="colRequest - 40" :y2="requestY"
            stroke="#0066FF" stroke-width="2"
            marker-end="url(#dep-arrow)"
            class="active-arrow" />

      <!-- Incoming request -->
      <g v-if="showRequest" :transform="`translate(${colRequest}, ${requestY})`">
        <rect x="-35" y="-20" width="70" height="40" rx="6"
              fill="#fef3c7" stroke="#fbbf24" stroke-width="2" class="request-box" />
        <text y="5" class="request-label">Compute()</text>
      </g>

      <!-- Arrow: Request → Resolved -->
      <line v-if="resolvedVersion"
            :x1="colRequest + 38" :y1="requestY"
            :x2="colResolved - 42" :y2="requestY"
            stroke="#0066FF" stroke-width="2"
            marker-end="url(#dep-arrow)"
            class="active-arrow" />

      <!-- Resolved version badge -->
      <g v-if="resolvedVersion" :transform="`translate(${colResolved}, ${requestY})`">
        <rect x="-38" y="-20" width="76" height="40" rx="6"
              :fill="resolvedVersion === '2.0.0' ? '#dcfce7' : '#dbeafe'"
              :stroke="resolvedVersion === '2.0.0' ? '#22c55e' : '#3b82f6'"
              stroke-width="2" class="resolved-box" />
        <text y="5" class="resolved-label"
              :fill="resolvedVersion === '2.0.0' ? '#166534' : '#1e40af'">
          v{{ resolvedVersion }}
        </text>
      </g>

      <!-- Queued items indicator -->
      <g v-if="queuedV1 > 0" :transform="`translate(${colWorkers}, ${50 + currentPods.length * 45 + 10})`">
        <rect x="-55" y="-12" width="110" height="24" rx="4"
              fill="#fef3c7" stroke="#fbbf24" stroke-width="1.5" />
        <text y="4" class="queue-label">{{ queuedV1 }} queued v1 items</text>
      </g>

      <!-- Step description -->
      <text :x="svgW / 2" :y="svgH - 10" class="step-desc">{{ steps[currentStep].description }}</text>
    </svg>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'

interface Pod {
  version: string
  active: boolean
}

interface Step {
  title: string
  description: string
  pods: Pod[]
  activeVersions: string[]
  showRequest: boolean
  resolvedVersion: string
  queuedV1: number
}

const svgW = 900
const svgH = 320
const colWorkers = 110
const colTable = 310
const colRequest = 510
const colResolved = 700
const tableY = 110
const requestY = 110

const steps: Step[] = [
  {
    title: 'T1: Stable State',
    description: 'All workers run v1.0.0. All requests resolve to v1.0.0.',
    pods: [
      { version: '1.0.0', active: true },
      { version: '1.0.0', active: true },
      { version: '1.0.0', active: true },
    ],
    activeVersions: ['1.0.0'],
    showRequest: true,
    resolvedVersion: '1.0.0',
    queuedV1: 0,
  },
  {
    title: 'T2: Canary Deploy',
    description: 'v2.0.0 pods come online. New requests auto-resolve to v2.0.0 (max version).',
    pods: [
      { version: '1.0.0', active: true },
      { version: '1.0.0', active: true },
      { version: '2.0.0', active: true },
    ],
    activeVersions: ['1.0.0', '2.0.0'],
    showRequest: true,
    resolvedVersion: '2.0.0',
    queuedV1: 3,
  },
  {
    title: 'T3: Drain v1 Queue',
    description: 'Scale down v1 pods. Remaining v1 items drain. v1.0.0 still in TTL window.',
    pods: [
      { version: '1.0.0', active: false },
      { version: '1.0.0', active: false },
      { version: '2.0.0', active: true },
      { version: '2.0.0', active: true },
    ],
    activeVersions: ['1.0.0', '2.0.0'],
    showRequest: true,
    resolvedVersion: '2.0.0',
    queuedV1: 1,
  },
  {
    title: 'T4: Cutover Complete',
    description: 'v1.0.0 TTL expired. Only v2.0.0 workers remain. Migration complete.',
    pods: [
      { version: '2.0.0', active: true },
      { version: '2.0.0', active: true },
      { version: '2.0.0', active: true },
    ],
    activeVersions: ['2.0.0'],
    showRequest: true,
    resolvedVersion: '2.0.0',
    queuedV1: 0,
  },
]

const currentStep = ref(0)

const currentPods = computed(() => steps[currentStep.value].pods)
const currentActiveVersions = computed(() => steps[currentStep.value].activeVersions)
const showRequest = computed(() => steps[currentStep.value].showRequest)
const resolvedVersion = computed(() => steps[currentStep.value].resolvedVersion)
const queuedV1 = computed(() => steps[currentStep.value].queuedV1)

function nextStep() {
  if (currentStep.value < steps.length - 1) currentStep.value++
}

function previousStep() {
  if (currentStep.value > 0) currentStep.value--
}

function resetFlow() {
  currentStep.value = 0
}
</script>

<style scoped>
.rolling-deployment {
  width: 100%;
  padding: 0.5rem;
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
  border-radius: 12px;
}

.controls-container {
  background: white;
  border-radius: 8px;
  padding: 6px 12px;
  margin-bottom: 6px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
}

.controls {
  display: flex;
  gap: 8px;
  margin-bottom: 6px;
  align-items: center;
  justify-content: center;
}

.btn-nav {
  background: linear-gradient(135deg, #0066FF 0%, #004BB5 100%);
  color: white;
  padding: 5px 14px;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 2px 6px rgba(0, 102, 255, 0.25);
  min-width: 80px;
}

.btn-nav:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 3px 10px rgba(0, 102, 255, 0.35);
}

.btn-nav:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  background: #94a3b8;
  box-shadow: none;
}

.btn-secondary {
  background: #fff;
  color: #0066FF;
  padding: 5px 14px;
  border: 1.5px solid #0066FF;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-secondary:hover {
  background: #0066FF;
  color: white;
}

.progress-container {
  margin-bottom: 2px;
}

.progress-bar {
  width: 100%;
  height: 5px;
  background: #e2e8f0;
  border-radius: 3px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #0066FF 0%, #00BFFF 100%);
  transition: width 0.3s ease;
}

.progress-label {
  text-align: center;
  font-size: 11px;
  font-weight: 700;
  color: #0f172a;
  margin-top: 3px;
}

.deployment-diagram {
  width: 100%;
  height: auto;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.col-label {
  font-size: 10px;
  font-weight: 700;
  fill: #64748b;
  text-anchor: middle;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.pod-rect {
  transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
}

.pod-label {
  font-size: 11px;
  font-weight: 600;
  text-anchor: middle;
  font-family: 'Fira Code', monospace;
  transition: fill 0.3s;
}

.heartbeat-dot {
  animation: heartbeatDot 1.5s ease-in-out infinite;
}

@keyframes heartbeatDot {
  0%, 100% { opacity: 0.6; r: 4; }
  50% { opacity: 1; r: 6; }
}

.table-header-text {
  font-size: 8px;
  font-weight: 700;
  fill: #94a3b8;
  text-anchor: middle;
  font-family: 'Fira Code', monospace;
}

.table-version {
  font-size: 12px;
  font-weight: 600;
  text-anchor: middle;
  font-family: 'Fira Code', monospace;
  transition: fill 0.3s;
}

.request-box {
  animation: requestPulse 2s ease-in-out infinite;
}

@keyframes requestPulse {
  0%, 100% { box-shadow: 0 0 5px rgba(251, 191, 36, 0.3); }
  50% { box-shadow: 0 0 15px rgba(251, 191, 36, 0.6); }
}

.request-label {
  font-size: 10px;
  font-weight: 700;
  fill: #92400e;
  text-anchor: middle;
  font-family: 'Fira Code', monospace;
}

.resolved-box {
  animation: resolvedGlow 2s ease-in-out infinite;
}

@keyframes resolvedGlow {
  0%, 100% { filter: drop-shadow(0 0 3px rgba(0, 102, 255, 0.2)); }
  50% { filter: drop-shadow(0 0 10px rgba(0, 102, 255, 0.4)); }
}

.resolved-label {
  font-size: 12px;
  font-weight: 700;
  text-anchor: middle;
  font-family: 'Fira Code', monospace;
}

.queue-label {
  font-size: 9px;
  font-weight: 600;
  fill: #92400e;
  text-anchor: middle;
}

.active-arrow {
  animation: arrowDash 1s linear infinite;
  stroke-dasharray: 6, 4;
}

@keyframes arrowDash {
  to { stroke-dashoffset: -10; }
}

.step-desc {
  font-size: 11px;
  fill: #475569;
  text-anchor: middle;
  font-style: italic;
}
</style>
