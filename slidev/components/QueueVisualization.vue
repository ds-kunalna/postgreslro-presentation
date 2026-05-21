<template>
  <div class="queue-visualization">
    <SpeedControl id="queue-speed" />

    <div class="queue-section">
      <div class="queue-label">Work Items Queue</div>
      <div class="queue-box">
        <div
          v-for="(item, index) in queueItems"
          :key="item.id"
          class="queue-item"
          :class="{ draining: item.draining }"
          :style="{ animationDelay: `${index * 0.2}s` }"
        >
          Item {{ item.id }}
        </div>
      </div>
    </div>

    <div class="arrow">→</div>

    <div class="worker-section">
      <div class="worker-label">Workers Processing</div>
      <div class="worker-list">
        <div
          v-for="(worker, index) in workers"
          :key="index"
          class="worker-item"
          :class="{ processing: worker.processing }"
        >
          Worker {{ index + 1 }}
          <div v-if="worker.processing" class="processing-badge">
            Processing Item {{ worker.currentItem }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useAnimationSpeed } from '../utils/useAnimationSpeed'
import SpeedControl from './SpeedControl.vue'

const { speed } = useAnimationSpeed()

interface QueueItem {
  id: number
  draining: boolean
}

interface Worker {
  processing: boolean
  currentItem: number | null
}

const queueItems = ref<QueueItem[]>([
  { id: 1, draining: false },
  { id: 2, draining: false },
  { id: 3, draining: false },
  { id: 4, draining: false },
  { id: 5, draining: false }
])

const workers = ref<Worker[]>([
  { processing: false, currentItem: null },
  { processing: false, currentItem: null },
  { processing: false, currentItem: null }
])

let processingInterval: NodeJS.Timeout | null = null

const startProcessing = () => {
  if (processingInterval) clearInterval(processingInterval)

  let itemCounter = 6

  // Process items every 3 seconds (adjusted by speed)
  processingInterval = setInterval(() => {
    if (queueItems.value.length > 0) {
      const item = queueItems.value[0]
      item.draining = true

      // Find available worker
      const availableWorker = workers.value.find(w => !w.processing)
      if (availableWorker) {
        availableWorker.processing = true
        availableWorker.currentItem = item.id

        // Worker finishes after 2.5 seconds (adjusted by speed)
        setTimeout(() => {
          availableWorker.processing = false
          availableWorker.currentItem = null
        }, 2500 / speed.value)
      }

      // Remove from queue after animation (adjusted by speed)
      setTimeout(() => {
        queueItems.value.shift()

        // Add new item to queue
        queueItems.value.push({ id: itemCounter++, draining: false })
      }, 800 / speed.value)
    }
  }, 3000 / speed.value)
}

// Simulate queue processing animation
onMounted(() => {
  startProcessing()
})

watch(speed, () => {
  startProcessing()
})

onUnmounted(() => {
  if (processingInterval) clearInterval(processingInterval)
})
</script>

<style scoped>
.queue-visualization {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 30px;
  margin: 2em 0;
}

.queue-section,
.worker-section {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.queue-label,
.worker-label {
  font-weight: bold;
  color: var(--ds-blue);
  margin-bottom: 10px;
  font-size: 0.95em;
}

.worker-label {
  color: var(--ds-green);
}

.queue-box {
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: #f8f9fa;
  padding: 15px;
  border-radius: 8px;
  border: 3px dashed var(--ds-blue);
  min-height: 200px;
  justify-content: flex-end;
  position: relative;
  overflow: hidden;
}

.queue-item {
  background: linear-gradient(135deg, #0066FF 0%, #4B9DFF 100%);
  color: white;
  padding: 10px 20px;
  border-radius: 6px;
  font-size: 0.85em;
  min-width: 140px;
  text-align: center;
  font-weight: bold;
  animation: queueItemEnter 0.5s ease-out forwards;
  position: relative;
}

.queue-item.draining {
  animation: queueItemExit 0.8s ease-in forwards;
}

@keyframes queueItemEnter {
  from {
    opacity: 0;
    transform: translateY(-30px) scale(0.8);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes queueItemExit {
  0% {
    opacity: 1;
    transform: translateX(0) scale(1);
  }
  50% {
    transform: translateX(20px) scale(0.9);
  }
  100% {
    opacity: 0;
    transform: translateX(180px) scale(0.5);
  }
}

.worker-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: #e8f5e9;
  padding: 15px;
  border-radius: 8px;
  border: 2px solid var(--ds-green);
}

.worker-item {
  background: linear-gradient(135deg, #00B388 0%, #00D9A0 100%);
  color: white;
  padding: 10px 20px;
  border-radius: 6px;
  font-size: 0.85em;
  text-align: center;
  font-weight: bold;
  min-width: 140px;
  position: relative;
  transition: all 0.3s;
}

.worker-item.processing {
  animation: workerProcessing 1.5s ease-in-out infinite;
  box-shadow: 0 0 20px rgba(0, 179, 136, 0.6);
}

.processing-badge {
  position: absolute;
  top: -10px;
  right: -10px;
  background: #FFB84D;
  color: #333;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 0.7em;
  font-weight: bold;
  animation: badgePulse 1s ease-in-out infinite;
}

@keyframes workerProcessing {
  0%, 100% {
    box-shadow: 0 0 10px rgba(0, 179, 136, 0.4);
    transform: scale(1);
  }
  50% {
    box-shadow: 0 0 25px rgba(0, 217, 160, 0.8);
    transform: scale(1.05);
  }
}

@keyframes badgePulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
}

.arrow {
  font-size: 2.5em;
  color: var(--ds-blue);
  animation: arrowFlow 2s ease-in-out infinite;
}

@keyframes arrowFlow {
  0%, 100% {
    opacity: 0.6;
    transform: scale(1);
  }
  50% {
    opacity: 1;
    transform: scale(1.2);
  }
}
</style>
