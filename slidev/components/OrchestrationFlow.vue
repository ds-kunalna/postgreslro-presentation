<template>
  <div class="orchestration-flow">
    <!-- Control Panel with Progress -->
    <div class="controls-container">
      <div class="controls">
        <button
          @click="previousStep"
          :disabled="currentStage <= 0"
          class="btn-nav"
        >
          ← Previous
        </button>

        <button
          @click="resetFlow"
          class="btn-secondary"
        >
          Reset
        </button>

        <button
          @click="nextStep"
          :disabled="currentStage >= 11"
          class="btn-nav"
        >
          Next →
        </button>
      </div>

      <div class="progress-container">
        <div class="progress-bar">
          <div class="progress-fill" :style="{ width: `${(currentStage / 11) * 100}%` }"></div>
        </div>
        <div class="progress-label">Step {{ currentStage }} / 11</div>
      </div>

      <div class="stage-description">
        <div class="stage-text">{{ stageDescriptions[currentStage] }}</div>
      </div>
    </div>

    <!-- Service Nodes -->
    <svg :viewBox="`0 0 ${svgWidth} ${svgHeight}`" class="flow-diagram">
      <!-- Arrowhead markers -->
      <defs>
        <marker id="arrowhead" markerWidth="10" markerHeight="10"
                refX="9" refY="3" orient="auto">
          <polygon points="0 0, 10 3, 0 6" fill="#cbd5e1" />
        </marker>
        <marker id="arrowhead-active" markerWidth="12" markerHeight="12"
                refX="10" refY="3" orient="auto">
          <polygon points="0 0, 12 3, 0 6" fill="#0066FF" />
        </marker>
      </defs>

      <!-- Service Node 1: Client -->
      <g :transform="`translate(${nodes.client.x}, ${nodes.client.y})`">
        <circle r="40" :fill="getNodeColor('client')" class="service-node" />
        <text y="-50" class="node-label">Client</text>
        <text y="0" class="node-icon">👤</text>

        <!-- Polling indicator from stage 2 onwards -->
        <g v-if="currentStage >= 2 && currentStage <= 10" class="polling-indicator">
          <circle r="50" fill="none" stroke="#3b82f6" stroke-width="2"
                  stroke-dasharray="5,5" class="polling-pulse" />
        </g>
      </g>

      <!-- Service Node 2: LRO service -->
      <g :transform="`translate(${nodes.lroService.x}, ${nodes.lroService.y})`">
        <rect x="-50" y="-50" width="100" height="100" rx="10" :fill="getNodeColor('lroService')" class="service-node" />
        <text y="-65" class="node-label">LRO service</text>
        <text y="10" class="node-icon">🔧</text>
      </g>

      <!-- Async Boundary Marker (between LRO and Client) -->
      <g v-if="currentStage === 2" :transform="`translate(${(nodes.client.x + nodes.lroService.x) / 2}, ${nodes.lroService.y - 90})`">
        <rect x="-60" y="-30" width="120" height="60" rx="8" fill="#FFE259" stroke="#FFA500" stroke-width="2" stroke-dasharray="4,4" />
        <text y="0" class="async-label">ASYNC</text>
        <text y="15" class="async-sublabel">returns op_id</text>
      </g>

      <!-- Service Node 3: Queue (workitems_active) -->
      <g :transform="`translate(${nodes.queue.x}, ${nodes.queue.y})`" :style="{ opacity: currentStage >= 10 ? 0.3 : 1 }">
        <rect x="-60" y="-50" width="120" height="100" rx="10" :fill="getNodeColor('queue')" class="service-node" />
        <text y="-65" class="node-label">Queue</text>
        <text y="-35" class="node-sublabel">(workitems_active)</text>
        <text y="10" class="node-icon">📋</text>
        <text v-if="currentStage === 3" y="35" class="status-badge">status: queued</text>
      </g>

      <!-- Service Node 3b: Queue (workitems_inactive) - always visible, greyed out until stage 10 -->
      <g :transform="`translate(${nodes.queueInactive.x}, ${nodes.queueInactive.y})`" :style="{ opacity: currentStage >= 10 ? 1 : 0.3 }">
        <rect x="-60" y="-50" width="120" height="100" rx="10" :fill="getNodeColor('queueInactive')" class="service-node" />
        <text y="-35" class="node-sublabel">(workitems_inactive)</text>
        <text y="10" class="node-icon">✅</text>
        <text v-if="currentStage >= 10" y="35" class="status-badge-done">status: done</text>
      </g>

      <!-- Service Node 4: Worker service -->
      <g :transform="`translate(${nodes.worker.x}, ${nodes.worker.y})`">
        <rect x="-50" y="-50" width="100" height="100" rx="10" :fill="getNodeColor('worker')" class="service-node" />
        <text y="-65" class="node-label">Worker service</text>
        <text y="10" class="node-icon">⚙️</text>

        <!-- Heartbeat indicator -->
        <g v-if="showHeartbeat" class="heartbeat">
          <circle cx="35" cy="-35" r="12" fill="#ef4444" class="heart-pulse" />
          <text x="35" y="-30" class="heart-icon">💓</text>
        </g>
      </g>

      <!-- Service Node 5: External Services (dcm-storage, blob-storage) -->
      <g :transform="`translate(${nodes.external.x}, ${nodes.external.y})`">
        <rect x="-55" y="-60" width="110" height="120" rx="10" :fill="getNodeColor('external')" class="service-node" />
        <text y="-75" class="node-label">External Services</text>
        <text y="-10" class="external-service">dcm-storage</text>
        <text y="10" class="external-service">blob-storage</text>
        <text y="40" class="node-icon-small">🗄️</text>
      </g>

      <!-- Service Node 6: Compute container -->
      <g :transform="`translate(${nodes.compute.x}, ${nodes.compute.y})`">
        <rect x="-50" y="-50" width="100" height="100" rx="10" :fill="getNodeColor('compute')" class="service-node" />
        <text y="-65" class="node-label">Compute container</text>
        <text y="10" class="node-icon">🧠</text>
        <text v-if="currentStage === 7" y="35" class="computing-label">Computing...</text>
      </g>

      <!-- Active arrows only (shown when flow passes through them) -->
      <template v-for="path in connectionPaths" :key="path.id">
        <path
          v-if="isArrowActive(path.activeStages)"
          :d="path.d"
          stroke="#0066FF"
          stroke-width="3"
          fill="none"
          marker-end="url(#arrowhead-active)"
          class="active-arrow"
        />
      </template>

      <!-- Polling Arrow (Client → LRO from stage 2 onwards) -->
      <g v-if="currentStage >= 2 && currentStage <= 10">
        <defs>
          <marker id="polling-arrowhead" markerWidth="10" markerHeight="10"
                  refX="9" refY="3" orient="auto">
            <polygon points="0 0, 10 3, 0 6" fill="#3b82f6" />
          </marker>
        </defs>
        <path
          :d="bezierPath(nodes.client.x + 40, nodes.client.y, nodes.lroService.x - 50, nodes.lroService.y, 0.3)"
          stroke="#3b82f6"
          stroke-width="2"
          fill="none"
          stroke-dasharray="8,8"
          marker-end="url(#polling-arrowhead)"
          class="polling-arrow"
        />
        <text
          :x="(nodes.client.x + nodes.lroService.x) / 2"
          :y="nodes.client.y - 20"
          class="polling-arrow-label">
          WaitOperation()
        </text>
      </g>

      <!-- Heartbeat Arrow (Worker → LRO during claim renewal) -->
      <g v-if="showHeartbeat">
        <defs>
          <marker id="heartbeat-arrowhead" markerWidth="10" markerHeight="10"
                  refX="9" refY="3" orient="auto">
            <polygon points="0 0, 10 3, 0 6" fill="#ef4444" />
          </marker>
        </defs>
        <path
          :d="bezierPath(nodes.worker.x - 50, nodes.worker.y - 20, nodes.lroService.x + 50, nodes.lroService.y - 20, 0.3)"
          stroke="#ef4444"
          stroke-width="2"
          fill="none"
          stroke-dasharray="8,8"
          marker-end="url(#heartbeat-arrowhead)"
          class="heartbeat-arrow"
        />
        <text
          :x="(nodes.queue.x + nodes.worker.x) / 2 + 5"
          :y="nodes.queue.y - 30"
          class="heartbeat-arrow-label">
          Claim Renewal (every 5s)
        </text>
      </g>

      <!-- Animated Data Packet -->
      <g v-if="packet.visible" :transform="`translate(${packet.x}, ${packet.y})`" class="data-packet">
        <circle r="15" :fill="packet.color" stroke="#fff" stroke-width="2" />
        <text y="5" class="packet-icon">{{ packet.icon }}</text>

        <!-- Lock icon when claimed -->
        <text v-if="packet.locked" x="10" y="-10" class="lock-icon">🔒</text>
      </g>

      <!-- Result Packet (returns from compute) -->
      <g v-if="resultPacket.visible" :transform="`translate(${resultPacket.x}, ${resultPacket.y})`" class="data-packet">
        <circle r="15" fill="#22c55e" stroke="#fff" stroke-width="2" />
        <text y="5" class="packet-icon">✓</text>
      </g>

      <!-- Confetti particles on success -->
      <g v-if="showConfetti">
        <circle
          v-for="(particle, i) in confettiParticles"
          :key="i"
          :cx="particle.x"
          :cy="particle.y"
          :r="particle.r"
          :fill="particle.color"
          class="confetti-particle"
        />
      </g>
    </svg>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { bezierPath, statusColors } from '../utils/animations'

const svgWidth = 1400
const svgHeight = 400

const currentStage = ref(0)
const showHeartbeat = ref(false)
const showConfetti = ref(false)
const hoveredNode = ref<string | null>(null)

// Service node positions (horizontal layout)
const nodes = {
  client: { x: 100, y: 200 },
  lroService: { x: 300, y: 200 },
  queue: { x: 550, y: 200 },
  queueInactive: { x: 550, y: 320 },  // Below the active queue
  worker: { x: 800, y: 200 },
  external: { x: 1050, y: 120 },
  compute: { x: 1250, y: 200 },
}

// Data packet state
const packet = ref<{
  visible: boolean
  x: number
  y: number
  color: string
  icon: string
  locked: boolean
}>({
  visible: false,
  x: nodes.client.x,
  y: nodes.client.y,
  color: statusColors.queued,
  icon: '📦',
  locked: false,
})

// Result packet state
const resultPacket = ref({
  visible: false,
  x: nodes.compute.x,
  y: nodes.compute.y,
})

// Confetti particles
const confettiParticles = ref<Array<{ x: number; y: number; r: number; color: string }>>([])

// Stage descriptions matching the flow
const stageDescriptions: Record<number, string> = {
  0: 'Ready to start. Click "Start Request" to begin the orchestration flow.',
  1: 'Client sends ComputeRequest to the LRO service',
  2: 'LRO enqueues work item and returns operation_id immediately',
  3: 'Work item enters queue (workitems_active table) with status=queued',
  4: 'Worker claims work item',
  5: 'Worker starts claim renewal goroutine (heartbeat every 5s)',
  6: 'Worker fetches CBCT metadata from dcm-storage, then blob URL from blob-storage',
  7: 'Worker calls Compute() with signed URL',
  8: 'Compute succeeds! Result flows back to worker',
  9: 'Worker sends ReleaseWorkItem request to LRO',
  10: 'LRO processes release: moves work item to workitems_inactive with status=DONE',
  11: 'WaitOperation() returns Operation{Done=true, Result} to client - Success!',
}

// Straight line connection paths
const connectionPaths = computed(() => [
  {
    id: 'client-to-lro',
    d: `M ${nodes.client.x + 40} ${nodes.client.y} L ${nodes.lroService.x - 50} ${nodes.lroService.y}`,
    activeStages: [1],
  },
  {
    id: 'lro-to-queue',
    d: `M ${nodes.lroService.x + 50} ${nodes.lroService.y} L ${nodes.queue.x - 60} ${nodes.queue.y}`,
    activeStages: [2, 3],
  },
  {
    id: 'lro-to-queue-inactive',
    d: `M ${nodes.lroService.x + 50} ${nodes.lroService.y + 50} L ${nodes.queueInactive.x - 60} ${nodes.queueInactive.y}`,
    activeStages: [10],
  },
  {
    id: 'queue-to-worker',
    d: `M ${nodes.queue.x + 60} ${nodes.queue.y} L ${nodes.worker.x - 50} ${nodes.worker.y}`,
    activeStages: [4],
  },
  {
    id: 'worker-to-external',
    d: `M ${nodes.worker.x} ${nodes.worker.y - 50} L ${nodes.external.x - 55} ${nodes.external.y}`,
    activeStages: [6],
  },
  {
    id: 'worker-to-compute',
    d: `M ${nodes.worker.x + 50} ${nodes.worker.y} L ${nodes.compute.x - 50} ${nodes.compute.y}`,
    activeStages: [7],
  },
  {
    id: 'compute-to-worker',
    d: `M ${nodes.compute.x - 50} ${nodes.compute.y + 20} L ${nodes.worker.x + 50} ${nodes.worker.y + 20}`,
    activeStages: [8],
  },
  {
    id: 'worker-to-lro-return',
    d: `M ${nodes.worker.x - 50} ${nodes.worker.y + 40} L ${nodes.lroService.x + 50} ${nodes.lroService.y + 40}`,
    activeStages: [9],
  },
  {
    id: 'lro-to-client-return',
    d: `M ${nodes.lroService.x - 50} ${nodes.lroService.y} L ${nodes.client.x + 40} ${nodes.client.y}`,
    activeStages: [11],
  },
])

// Check if arrow should be highlighted
function isArrowActive(pathActiveStages: number[]): boolean {
  return pathActiveStages.includes(currentStage.value)
}

// Node color based on activity
function getNodeColor(nodeId: string): string {
  const baseColors: Record<string, string> = {
    client: '#94a3b8',
    lroService: '#3b82f6',
    queue: '#fbbf24',
    queueInactive: '#22c55e',  // Green for completed/inactive queue
    worker: '#8b5cf6',
    external: '#06b6d4',
    compute: '#10b981',
  }

  // Highlight active node
  const activeNodeByStage: Record<number, string> = {
    1: 'client',
    2: 'lroService',
    3: 'queue',
    4: 'worker',
    5: 'worker',
    6: 'external',
    7: 'compute',
    8: 'worker',
    9: 'worker',
    10: 'lroService',
    11: 'client',
  }

  if (activeNodeByStage[currentStage.value] === nodeId) {
    return '#0066FF' // Bright blue for active node
  }

  return baseColors[nodeId] || '#94a3b8'
}

// Get proto message for hovered node
function getProtoMessage(nodeId: string): string {
  // Stage 9: Worker sends release request
  if (currentStage.value === 9) {
    if (nodeId === 'worker') {
      return `ReleaseWorkItemOnSuccessRequest {
  item: "item_456"
  result_data: {...}
}

→ Sends to LRO service`
    }
    if (nodeId === 'lroService') {
      return `Receiving release request...`
    }
  }

  // Stage 10: LRO processes release
  if (currentStage.value === 10) {
    if (nodeId === 'lroService') {
      return `ReleaseWorkItemOnSuccess()
→ repository.ReleaseWorkItem()
→ repository.CommitRelease()
→ Moves to workitems_inactive
→ Sets status: DONE`
    }
    if (nodeId === 'queueInactive') {
      return `WorkItem moved:
workitems_active → workitems_inactive
status: DONE`
    }
  }

  // Stage-specific message for client during polling (stages 2-10)
  if (currentStage.value >= 2 && currentStage.value <= 10 && nodeId === 'client') {
    return `WaitOperation(operation_id, timeout)
→ Polling every 1s...
→ Waiting for Done=true`
  }

  // Stage-specific message for client at stage 11
  if (currentStage.value === 11 && nodeId === 'client') {
    return `WaitOperation() returns:
Operation {
  name: "op_xyz789"
  done: true
  response: {...}
}`
  }

  const messages: Record<string, string> = {
    client: `ComputeRequest {
  cbct_volume_id: "vol_abc123"
  tooth_recognition: true
}`,
    lroService: `EnqueueWorkItemRequest {
  model_id: "parl-detection"
  version: "v1.2.3"
  input: {...}
}

→ Returns: operation_id: "op_xyz789"`,
    queue: `WorkItem {
  id: "item_456"
  status: QUEUED
  claimed_until: null
  expires_at: now + 240h
}`,
    worker: `ClaimWorkItemRequest {
  model_id: "parl-detection"
  version: "v1.2.3"
  claim_duration: 7s
}`,
    external: `// dcm-storage
ListDcmInstances(cbctVolumeId)
  → dcmInstance

// blob-storage
GetBlobURL(accountID, blobID)
  → signedURL`,
    compute: `ComputeRequest {
  cbct_volume_url: signedURL
  tooth_recognition: true
}

→ Returns: result (after ~3s)`,
  }

  return messages[nodeId] || ''
}

// Update visual state based on current stage
function updateVisualState(stage: number) {
  // Reset some states
  showConfetti.value = false

  // Heartbeat active from stage 5 through 8
  showHeartbeat.value = stage >= 5 && stage <= 8

  switch (stage) {
    case 0:
      // Initial state
      packet.value.visible = false
      resultPacket.value.visible = false
      break

    case 1:
      // Client sends request to LRO
      packet.value = {
        visible: true,
        x: nodes.client.x,
        y: nodes.client.y,
        color: statusColors.queued,
        icon: '📦',
        locked: false,
      }
      resultPacket.value.visible = false
      break

    case 2:
      // Packet at LRO service
      packet.value.x = nodes.lroService.x
      packet.value.y = nodes.lroService.y
      break

    case 3:
      // Packet in queue
      packet.value.x = nodes.queue.x
      packet.value.y = nodes.queue.y
      packet.value.color = statusColors.queued
      break

    case 4:
      // Worker claims packet
      packet.value.x = nodes.worker.x
      packet.value.y = nodes.worker.y
      packet.value.locked = true
      packet.value.color = statusColors.queued // Keep yellow
      break

    case 5:
      // Heartbeat starts (handled above)
      break

    case 6:
      // Worker fetches from external services
      packet.value.x = nodes.external.x
      packet.value.y = nodes.external.y
      break

    case 7:
      // Compute processing
      packet.value.x = nodes.compute.x
      packet.value.y = nodes.compute.y
      break

    case 8:
      // Result returns to worker (heartbeat still active)
      packet.value.visible = false
      resultPacket.value.visible = true
      resultPacket.value.x = nodes.worker.x
      resultPacket.value.y = nodes.worker.y
      break

    case 9:
      // Worker sends release to LRO (heartbeat stops)
      resultPacket.value.x = nodes.lroService.x
      resultPacket.value.y = nodes.lroService.y
      break

    case 10:
      // LRO processes release
      resultPacket.value.visible = false
      break

    case 11:
      // Result returns to client - success!
      resultPacket.value.visible = true
      resultPacket.value.x = nodes.client.x
      resultPacket.value.y = nodes.client.y
      showConfetti.value = true
      spawnConfetti()
      break
  }
}

// Navigation functions
function nextStep() {
  if (currentStage.value < 11) {
    currentStage.value++
    updateVisualState(currentStage.value)
  }
}

function previousStep() {
  if (currentStage.value > 0) {
    currentStage.value--
    updateVisualState(currentStage.value)
  }
}

function resetFlow() {
  currentStage.value = 0
  updateVisualState(0)
}

// Spawn confetti particles
function spawnConfetti() {
  const colors = ['#22c55e', '#3b82f6', '#fbbf24', '#ef4444', '#8b5cf6']
  confettiParticles.value = Array.from({ length: 20 }, () => ({
    x: nodes.worker.x + (Math.random() - 0.5) * 200,
    y: nodes.worker.y + (Math.random() - 0.5) * 200,
    r: Math.random() * 5 + 3,
    color: colors[Math.floor(Math.random() * colors.length)],
  }))
}
</script>

<style scoped>
.orchestration-flow {
  width: 100%;
  padding: 8px;
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.controls-container {
  background: white;
  border-radius: 8px;
  padding: 8px 12px;
  margin-bottom: 8px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
}

.controls {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
  align-items: center;
  justify-content: center;
}

.btn-nav {
  background: linear-gradient(135deg, #0066FF 0%, #004BB5 100%);
  color: white;
  padding: 6px 16px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 2px 6px rgba(0, 102, 255, 0.25);
  min-width: 90px;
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
  padding: 6px 16px;
  border: 1.5px solid #0066FF;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  min-width: 75px;
}

.btn-secondary:hover {
  background: #0066FF;
  color: white;
}

.progress-container {
  margin-bottom: 8px;
}

.progress-bar {
  width: 100%;
  height: 6px;
  background: #e2e8f0;
  border-radius: 3px;
  overflow: hidden;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.08);
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #0066FF 0%, #00BFFF 100%);
  transition: width 0.3s ease;
  box-shadow: 0 0 6px rgba(0, 102, 255, 0.4);
}

.progress-label {
  text-align: center;
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
  margin-top: 4px;
}

.flow-diagram {
  width: 100%;
  height: auto;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.service-node {
  transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.1));
}

.node-label {
  font-size: 11px;
  font-weight: 700;
  fill: #1e293b;
  text-anchor: middle;
}

.node-sublabel {
  font-size: 11px;
  font-weight: 500;
  fill: #64748b;
  text-anchor: middle;
}

.node-icon {
  font-size: 32px;
  text-anchor: middle;
}

.node-icon-small {
  font-size: 24px;
  text-anchor: middle;
}

.external-service {
  font-size: 12px;
  font-weight: 600;
  fill: #1e293b;
  text-anchor: middle;
}

.async-label {
  font-size: 11px;
  font-weight: 800;
  fill: #ea580c;
  text-anchor: middle;
}

.async-sublabel {
  font-size: 10px;
  font-weight: 600;
  fill: #c2410c;
  text-anchor: middle;
}

.status-badge {
  font-size: 11px;
  font-weight: 700;
  fill: #fbbf24;
  text-anchor: middle;
}

.status-badge-done {
  font-size: 11px;
  font-weight: 700;
  fill: #22c55e;
  text-anchor: middle;
}

.computing-label {
  font-size: 11px;
  font-weight: 700;
  fill: #10b981;
  text-anchor: middle;
}

.heartbeat {
  animation: heartbeat-pulse 1s ease-in-out infinite;
}

@keyframes heartbeat-pulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.2);
  }
}

.heart-pulse {
  animation: pulse-glow 1s ease-in-out infinite;
}

@keyframes pulse-glow {
  0%, 100% {
    opacity: 0.8;
  }
  50% {
    opacity: 1;
  }
}

.heart-icon {
  font-size: 16px;
  text-anchor: middle;
}

.data-packet {
  transition: all 0.1s linear;
  filter: drop-shadow(0 4px 12px rgba(0, 0, 0, 0.2));
}

.packet-icon {
  font-size: 14px;
  text-anchor: middle;
}

.lock-icon {
  font-size: 11px;
}

.confetti-particle {
  animation: confetti-fall 1.5s ease-out forwards;
}

@keyframes confetti-fall {
  0% {
    transform: translateY(0) rotate(0deg);
    opacity: 1;
  }
  100% {
    transform: translateY(100px) rotate(360deg);
    opacity: 0;
  }
}

.stage-description {
  padding: 8px 0 0 0;
  border-top: 1px solid #e2e8f0;
}

.stage-text {
  font-size: 11px;
  line-height: 1.5;
  color: #475569;
  text-align: center;
}

.polling-indicator {
  animation: polling-fade 2s ease-in-out infinite;
}

.polling-pulse {
  animation: polling-pulse 2s ease-in-out infinite;
}

@keyframes polling-pulse {
  0%, 100% {
    opacity: 0.3;
    stroke-width: 2;
  }
  50% {
    opacity: 1;
    stroke-width: 3;
  }
}

@keyframes polling-fade {
  0%, 100% {
    opacity: 0.5;
  }
  50% {
    opacity: 1;
  }
}

.polling-label {
  font-size: 10px;
  font-weight: 600;
  fill: #3b82f6;
  text-anchor: middle;
}

.polling-arrow {
  animation: polling-arrow-dash 2s linear infinite;
}

@keyframes polling-arrow-dash {
  0% {
    stroke-dashoffset: 0;
  }
  100% {
    stroke-dashoffset: -16;
  }
}

.polling-arrow-label {
  font-size: 11px;
  font-weight: 700;
  fill: #3b82f6;
  text-anchor: middle;
  animation: polling-fade 2s ease-in-out infinite;
}

.heartbeat-arrow {
  animation: heartbeat-arrow-dash 1.5s linear infinite;
}

@keyframes heartbeat-arrow-dash {
  0% {
    stroke-dashoffset: 0;
  }
  100% {
    stroke-dashoffset: -16;
  }
}

.heartbeat-arrow-label {
  font-size: 11px;
  font-weight: 700;
  fill: #ef4444;
  text-anchor: middle;
  animation: polling-fade 1.5s ease-in-out infinite;
}

.active-arrow {
  animation: arrow-pulse 0.6s ease-in-out;
  filter: drop-shadow(0 0 4px rgba(0, 102, 255, 0.6));
}

@keyframes arrow-pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.7;
  }
}
</style>
