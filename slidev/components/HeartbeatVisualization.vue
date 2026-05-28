<template>
  <div class="heartbeat-demo">
    <SpeedControl id="heartbeat-speed" />
    <div class="worker-status">
      <div class="worker-badge">Worker 1</div>
      <div class="heartbeat-line">
        <div class="heartbeat-pulse"></div>
      </div>
      <div class="renewal-badge">Heartbeat: {{ heartbeatCount }}</div>
    </div>
    <div class="status-info">
      <div><strong>Heartbeat Interval:</strong> 2 seconds</div>
      <div><strong>Status:</strong> <span class="active">Active</span></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useAnimationSpeed } from '../utils/useAnimationSpeed'
import SpeedControl from './SpeedControl.vue'

const { speed } = useAnimationSpeed()
const heartbeatCount = ref(0)
let interval: ReturnType<typeof setInterval> | undefined

const startHeartbeat = () => {
  if (interval) clearInterval(interval)
  // Increment heartbeat count every 2 seconds (adjusted by speed)
  interval = setInterval(() => {
    heartbeatCount.value++
  }, 2000 / speed.value)
}

onMounted(() => {
  startHeartbeat()
})

watch(speed, () => {
  startHeartbeat()
})

onUnmounted(() => {
  if (interval) {
    clearInterval(interval)
  }
})
</script>

<style scoped>
.heartbeat-demo { display: flex; flex-direction: column; align-items: center; gap: 20px; margin: 1em 0; transform: scale(0.75); }
.worker-status { display: flex; align-items: center; gap: 15px; padding: 20px; background: #f8f9fa; border-radius: 8px; }
.worker-badge { background: linear-gradient(135deg, #00B388 0%, #00D9A0 100%); color: white; padding: 10px 18px; border-radius: 6px; font-weight: bold; box-shadow: 0 2px 8px rgba(0, 179, 136, 0.3); font-size: 0.9em; }
.heartbeat-line { width: 250px; height: 60px; position: relative; overflow: hidden; background: white; border-radius: 6px; border: 2px solid #e0e0e0; }
.heartbeat-line::before { content: ''; position: absolute; width: 100%; height: 2px; background: var(--ds-blue); top: 50%; left: 0; opacity: 0.3; }
.heartbeat-pulse { position: absolute; width: 3px; height: 60%; background: #00B388; left: 0; top: 20%; animation: heartbeat 2s ease-in-out infinite; box-shadow: 0 0 8px rgba(0, 179, 136, 0.6); }
.renewal-badge { padding: 8px 15px; background: rgba(0, 179, 136, 0.1); border: 2px solid #00B388; border-radius: 6px; font-size: 0.85em; font-weight: bold; color: #00B388; animation: renewalPulse 2s ease-in-out infinite; min-width: 130px; text-align: center; }
.status-info { display: flex; gap: 15px; flex-wrap: wrap; }
.status-info > div { background: white; padding: 8px 15px; border-radius: 5px; border: 1px solid #e0e0e0; font-size: 0.85em; }
.active { color: #00B388; font-weight: bold; }

@keyframes heartbeat {
  0%, 100% { left: 0; opacity: 0; height: 0; }
  10% { height: 70%; opacity: 1; }
  20% { height: 10%; left: 15%; }
  30% { height: 80%; left: 25%; }
  40% { height: 10%; left: 35%; }
  50% { left: 50%; opacity: 1; }
  100% { left: 100%; opacity: 0; }
}

@keyframes renewalPulse {
  0%, 100% { box-shadow: 0 0 5px rgba(0, 179, 136, 0.3); transform: scale(1); }
  50% { box-shadow: 0 0 20px rgba(0, 179, 136, 0.8); transform: scale(1.05); }
}
</style>
