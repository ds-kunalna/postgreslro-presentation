<template>
  <div class="orchestration-flow">
    <!-- Control Panel -->
    <div class="controls">
      <button
        @click="startFlow"
        :disabled="isPlaying"
        class="btn-primary"
      >
        {{ isPlaying ? 'Running...' : 'Start Request' }}
      </button>

      <SpeedControl id="orch-speed" />

      <button
        v-if="isPlaying"
        @click="isPaused = !isPaused"
        class="btn-secondary"
      >
        {{ isPaused ? 'Resume' : 'Pause' }}
      </button>
    </div>

    <!-- Service Nodes -->
    <svg :viewBox="`0 0 ${svgWidth} ${svgHeight}`" class="flow-diagram">
      <!-- Service Node 1: Client -->
      <g :transform="`translate(${nodes.client.x}, ${nodes.client.y})`">
        <circle r="40" :fill="getNodeColor('client')" class="service-node" />
        <text y="-50" class="node-label">Client</text>
        <text y="0" class="node-icon">👤</text>

        <!-- Polling indicator during stages 4-10 -->
        <g v-if="currentStage >= 4 && currentStage <= 10" class="polling-indicator">
          <circle r="50" fill="none" stroke="#3b82f6" stroke-width="2"
                  stroke-dasharray="5,5" class="polling-pulse" />
          <text y="70" class="polling-label">WaitOperation()</text>
        </g>
      </g>

      <!-- Service Node 2: parl-detection (LRO Service) -->
      <g :transform="`translate(${nodes.lroService.x}, ${nodes.lroService.y})`">
        <rect x="-50" y="-50" width="100" height="100" rx="10" :fill="getNodeColor('lroService')" class="service-node" />
        <text y="-65" class="node-label">parl-detection</text>
        <text y="-50" class="node-sublabel">(LRO Service)</text>
        <text y="10" class="node-icon">🔧</text>
      </g>

      <!-- Async Boundary Marker -->
      <g v-if="currentStage >= 2" :transform="`translate(${nodes.lroService.x + 120}, ${nodes.lroService.y})`">
        <rect x="-60" y="-30" width="120" height="60" rx="8" fill="#FFE259" stroke="#FFA500" stroke-width="2" stroke-dasharray="4,4" />
        <text y="0" class="async-label">ASYNC</text>
        <text y="15" class="async-sublabel">returns op_id</text>
      </g>

      <!-- Service Node 3: Queue (workitems_active) -->
      <g :transform="`translate(${nodes.queue.x}, ${nodes.queue.y})`">
        <rect x="-60" y="-50" width="120" height="100" rx="10" :fill="getNodeColor('queue')" class="service-node" />
        <text y="-65" class="node-label">Queue</text>
        <text y="-50" class="node-sublabel" v-if="currentStage < 10">(workitems_active)</text>
        <text y="-50" class="node-sublabel" v-if="currentStage >= 10">(workitems_inactive)</text>
        <text y="10" class="node-icon">📋</text>
        <text v-if="currentStage === 3" y="35" class="status-badge">status: queued</text>
        <text v-if="currentStage >= 10" y="35" class="status-badge-done">status: done</text>
      </g>

      <!-- Service Node 4: parl-detection-worker -->
      <g :transform="`translate(${nodes.worker.x}, ${nodes.worker.y})`">
        <rect x="-50" y="-50" width="100" height="100" rx="10" :fill="getNodeColor('worker')" class="service-node" />
        <text y="-65" class="node-label">parl-detection-worker</text>
        <text y="-50" class="node-sublabel">(Worker)</text>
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

      <!-- Service Node 6: parl-detection-compute (ML Service) -->
      <g :transform="`translate(${nodes.compute.x}, ${nodes.compute.y})`">
        <rect x="-50" y="-50" width="100" height="100" rx="10" :fill="getNodeColor('compute')" class="service-node" />
        <text y="-65" class="node-label">parl-detection-compute</text>
        <text y="-50" class="node-sublabel">(ML Service)</text>
        <text y="10" class="node-icon">🧠</text>
        <text v-if="currentStage === 7" y="35" class="computing-label">Computing...</text>
      </g>

      <!-- Bezier Paths (static connection lines) -->
      <path
        v-for="path in connectionPaths"
        :key="path.id"
        :d="path.d"
        stroke="#e5e7eb"
        stroke-width="2"
        fill="none"
        stroke-dasharray="5,5"
        opacity="0.3"
      />

      <!-- Polling Arrow (Client → LRO during stages 4-10) -->
      <g v-if="currentStage >= 4 && currentStage <= 10">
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

    <!-- Stage Description -->
    <div class="stage-description">
      <div class="stage-number">Stage {{ currentStage }} / 11</div>
      <div class="stage-text">{{ stageDescriptions[currentStage] }}</div>

      <!-- Proto message viewer on hover -->
      <div v-if="hoveredNode" class="proto-viewer">
        <div class="proto-header">{{ hoveredNode }}</div>
        <pre class="proto-content">{{ getProtoMessage(hoveredNode) }}</pre>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { bezierPath, statusColors } from '../utils/animations'
import { useAnimationSpeed } from '../utils/useAnimationSpeed'
import SpeedControl from './SpeedControl.vue'

const { speed, watchRestart } = useAnimationSpeed()

const svgWidth = 1400
const svgHeight = 400

const isPlaying = ref(false)
const isPaused = ref(false)
const currentStage = ref(0)
const showHeartbeat = ref(false)
const showConfetti = ref(false)
const hoveredNode = ref<string | null>(null)

// Service node positions (horizontal layout)
const nodes = {
  client: { x: 100, y: 200 },
  lroService: { x: 300, y: 200 },
  queue: { x: 550, y: 200 },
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
  1: 'Client sends ComputeRequest(cbctVolumeId, toothRecognition) to parl-detection service',
  2: 'parl-detection enqueues work item and returns operation_id immediately (ASYNC boundary)',
  3: 'Work item enters queue (workitems_active table) with status=queued',
  4: 'parl-detection-worker claims work item with FOR UPDATE SKIP LOCKED',
  5: 'Worker starts claim renewal goroutine (heartbeat every 5s)',
  6: 'Worker fetches CBCT metadata from dcm-storage, then blob URL from blob-storage',
  7: 'Worker calls parl-detection-compute.Compute() with signed URL (ML processing)',
  8: 'Compute succeeds! Result flows back to worker',
  9: 'Worker sends ReleaseWorkItemOnSuccess request to LRO service',
  10: 'LRO service processes release: moves work item to workitems_inactive with status=DONE',
  11: 'WaitOperation() returns Operation{Done=true, Result} to client - Success!',
}

// Bezier connection paths
const connectionPaths = computed(() => [
  {
    id: 'client-to-lro',
    d: bezierPath(nodes.client.x + 40, nodes.client.y, nodes.lroService.x - 50, nodes.lroService.y, 0.3),
  },
  {
    id: 'lro-to-queue',
    d: bezierPath(nodes.lroService.x + 50, nodes.lroService.y, nodes.queue.x - 60, nodes.queue.y, 0.3),
  },
  {
    id: 'queue-to-worker',
    d: bezierPath(nodes.queue.x + 60, nodes.queue.y, nodes.worker.x - 50, nodes.worker.y, 0.3),
  },
  {
    id: 'worker-to-external',
    d: bezierPath(nodes.worker.x, nodes.worker.y - 50, nodes.external.x, nodes.external.y + 60, 0.5),
  },
  {
    id: 'worker-to-compute',
    d: bezierPath(nodes.worker.x + 50, nodes.worker.y, nodes.compute.x - 50, nodes.compute.y, 0.3),
  },
])

// Node color based on activity
function getNodeColor(nodeId: string): string {
  const baseColors: Record<string, string> = {
    client: '#94a3b8',
    lroService: '#3b82f6',
    queue: '#fbbf24',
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
    if (nodeId === 'queue') {
      return `WorkItem moved:
workitems_active → workitems_inactive
status: DONE`
    }
  }

  // Stage-specific message for client during polling (stages 4-10)
  if (currentStage.value >= 4 && currentStage.value <= 10 && nodeId === 'client') {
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

// Animation sequencer
async function startFlow() {
  if (isPlaying.value) return

  isPlaying.value = true
  currentStage.value = 0
  showHeartbeat.value = false
  showConfetti.value = false
  packet.value.visible = false
  resultPacket.value.visible = false

  // Helper to wait with pause support
  const wait = (ms: number) => {
    return new Promise<void>((resolve) => {
      const startTime = Date.now()
      const checkPause = () => {
        if (!isPaused.value) {
          const elapsed = Date.now() - startTime
          if (elapsed >= ms / speed.value) {
            resolve()
          } else {
            setTimeout(checkPause, 50)
          }
        } else {
          setTimeout(checkPause, 100)
        }
      }
      checkPause()
    })
  }

  // Stage 1: Client emits request packet (1s travel)
  currentStage.value = 1
  packet.value = {
    visible: true,
    x: nodes.client.x,
    y: nodes.client.y,
    color: statusColors.queued,
    icon: '📦',
    locked: false,
  }
  await animatePacket(nodes.client.x, nodes.client.y, nodes.lroService.x, nodes.lroService.y, 1000 / speed.value)

  // Stage 2: LRO enqueues, returns operation ID (0.5s)
  currentStage.value = 2
  await wait(500)

  // Stage 3: Packet enters queue (1s)
  currentStage.value = 3
  await animatePacket(nodes.lroService.x, nodes.lroService.y, nodes.queue.x, nodes.queue.y, 1000 / speed.value)
  packet.value.color = statusColors.queued
  await wait(500)

  // Stage 4: Worker claims packet (1.5s)
  currentStage.value = 4
  packet.value.locked = true
  await animatePacket(nodes.queue.x, nodes.queue.y, nodes.worker.x, nodes.worker.y, 1500 / speed.value)
  packet.value.color = statusColors.running

  // Stage 5: Heartbeat starts (0.5s)
  currentStage.value = 5
  showHeartbeat.value = true
  await wait(500)

  // Stage 6: Parallel fetch (2s)
  currentStage.value = 6
  await animatePacket(nodes.worker.x, nodes.worker.y, nodes.external.x, nodes.external.y, 1000 / speed.value)
  await wait(500)
  await animatePacket(nodes.external.x, nodes.external.y, nodes.worker.x, nodes.worker.y, 500 / speed.value)

  // Stage 7: Compute (3s)
  currentStage.value = 7
  await animatePacket(nodes.worker.x, nodes.worker.y, nodes.compute.x, nodes.compute.y, 1000 / speed.value)
  await wait(2000)

  // Stage 8: Success, result flows back to worker (1s)
  currentStage.value = 8
  resultPacket.value.visible = true
  resultPacket.value.x = nodes.compute.x
  resultPacket.value.y = nodes.compute.y
  packet.value.visible = false
  await animatePacket(nodes.compute.x, nodes.compute.y, nodes.worker.x, nodes.worker.y, 1000 / speed.value, true)
  await wait(500)

  // Stage 9: Worker sends release request to LRO (1s)
  currentStage.value = 9
  showHeartbeat.value = false
  await animatePacket(nodes.worker.x, nodes.worker.y, nodes.lroService.x, nodes.lroService.y, 1000 / speed.value, true)
  await wait(500)

  // Stage 10: LRO processes release, moves to workitems_inactive (1s)
  currentStage.value = 10
  resultPacket.value.visible = false
  await wait(1000)

  // Stage 11: WaitOperation returns, result flows back to client (1.5s)
  currentStage.value = 11
  resultPacket.value.visible = true
  resultPacket.value.x = nodes.lroService.x
  resultPacket.value.y = nodes.lroService.y
  await animatePacket(nodes.lroService.x, nodes.lroService.y, nodes.client.x, nodes.client.y, 1000 / speed.value, true)
  await wait(500)

  // Confetti at client (1s)
  resultPacket.value.visible = false
  showConfetti.value = true
  spawnConfetti()
  await wait(1000)

  // Reset
  await wait(500)
  showConfetti.value = false
  isPlaying.value = false
  currentStage.value = 0
  packet.value.visible = false
  resultPacket.value.visible = false
}

// Animate packet movement along Bezier path
async function animatePacket(x1: number, y1: number, x2: number, y2: number, duration: number, isResult = false) {
  const steps = 60
  const stepDuration = duration / steps

  for (let i = 0; i <= steps; i++) {
    if (isPaused.value) {
      await new Promise<void>((resolve) => {
        const checkPause = () => {
          if (!isPaused.value) resolve()
          else setTimeout(checkPause, 100)
        }
        checkPause()
      })
    }

    const t = i / steps
    const x = x1 + (x2 - x1) * t
    const y = y1 + (y2 - y1) * t

    if (isResult) {
      resultPacket.value.x = x
      resultPacket.value.y = y
    } else {
      packet.value.x = x
      packet.value.y = y
    }

    await new Promise((resolve) => setTimeout(resolve, stepDuration))
  }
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

// Watch for speed changes and restart animation
watchRestart(isPlaying, () => {
  // Reset and restart the animation
  isPlaying.value = false
  isPaused.value = false
  currentStage.value = 0
  showHeartbeat.value = false
  showConfetti.value = false
  packet.value.visible = false
  resultPacket.value.visible = false

  // Restart after a brief delay
  setTimeout(() => {
    startFlow()
  }, 100)
})
</script>

<style scoped>
.orchestration-flow {
  width: 100%;
  padding: 12px;
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
  border-radius: 16px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
}

.controls {
  display: flex;
  gap: 8px;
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

.btn-secondary {
  background: #fff;
  color: #0066FF;
  padding: 12px 24px;
  border: 2px solid #0066FF;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-secondary:hover {
  background: #0066FF;
  color: white;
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
  margin-top: 24px;
  padding: 16px;
  background: white;
  border-radius: 12px;
  border-left: 4px solid #0066FF;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.stage-number {
  font-size: 12px;
  font-weight: 700;
  color: #0066FF;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 8px;
}

.stage-text {
  font-size: 11px;
  line-height: 1.6;
  color: #334155;
}

.proto-viewer {
  margin-top: 12px;
  padding: 12px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.proto-header {
  font-size: 12px;
  font-weight: 700;
  color: #0066FF;
  margin-bottom: 8px;
}

.proto-content {
  font-size: 11px;
  font-family: 'Monaco', 'Courier New', monospace;
  color: #475569;
  margin: 0;
  white-space: pre;
  overflow-x: auto;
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
</style>
