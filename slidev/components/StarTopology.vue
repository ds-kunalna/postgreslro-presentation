<template>
  <div class="star-topology-container" :key="speed">
    <!-- Animation Speed Controls -->
    <div class="speed-controls">
      <div class="speed-label">Speed</div>
      <button
        v-for="option in speedOptions"
        :key="option.value"
        :class="['speed-btn', { active: speed === option.value }]"
        @click="speed = option.value"
      >
        {{ option.label }}
      </button>
    </div>

    <!-- Center: MLE Team - shows immediately -->
    <div class="star-center">
      <div class="center-content">
        <div class="center-title">MLE</div>
        <div class="center-subtitle">Machine Learning<br>Enablement</div>
      </div>
    </div>

    <!-- Progressive reveal: arrow then node for each team -->
    <template v-for="(team, index) in teams" :key="`${speed}-${index}`">
      <!-- Connection line appears first -->
      <div class="star-connection" :style="{ ...getConnectionStyle(index), animationDelay: `${getConnectionDelay(index)}s` }"></div>
      <!-- Team node appears after arrow -->
      <div class="star-node" :style="{ ...getNodePosition(index), animationDelay: `${getNodeDelay(index)}s` }">
        <h5 v-html="team.name"></h5>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const teams = [
  { name: 'IOC<br>(Implantology On Core)' },
  { name: 'Diagnosis' },
  { name: 'ONCOSM<br>(Ortho Algorithms)' },
  { name: 'DXAI Semantics' },
  { name: 'Automation' },
  { name: 'Treatment Applications 1' }
]

const speed = ref(1)
const speedOptions = [
  { label: '0.25x', value: 0.25 },
  { label: '0.5x', value: 0.5 },
  { label: '0.75x', value: 0.75 },
  { label: '1x', value: 1.0 }
]

const getConnectionDelay = (index: number) => {
  return (0.5 + index * 0.6) / speed.value
}

const getNodeDelay = (index: number) => {
  return (0.8 + index * 0.6) / speed.value
}

const getNodePosition = (index: number) => {
  // Hexagonal arrangement - 6 nodes at 60-degree intervals
  const positions = [
    { top: '0%', left: '50%', transform: 'translate(-50%, 0)' },        // Top - IOC
    { top: '13%', right: '3%', transform: 'translate(0, 0)' },          // Top Right - Diagnosis
    { bottom: '13%', right: '3%', transform: 'translate(0, 0)' },       // Bottom Right - ONCOSM
    { bottom: '0%', left: '50%', transform: 'translate(-50%, 0)' },     // Bottom - DXAI
    { bottom: '13%', left: '3%', transform: 'translate(0, 0)' },        // Bottom Left - Automation
    { top: '13%', left: '3%', transform: 'translate(0, 0)' }            // Top Left - Treatment Apps
  ]
  return positions[index]
}

const getConnectionStyle = (index: number) => {
  // Connection lines from center to each node
  const connections = [
    { width: '180px', transform: 'translate(-1px, -1px) rotate(-90deg)' },   // To Top
    { width: '200px', transform: 'translate(-1px, -1px) rotate(-30deg)' },   // To Top Right
    { width: '200px', transform: 'translate(-1px, -1px) rotate(30deg)' },    // To Bottom Right
    { width: '180px', transform: 'translate(-1px, -1px) rotate(90deg)' },    // To Bottom
    { width: '200px', transform: 'translate(-1px, -1px) rotate(150deg)' },   // To Bottom Left
    { width: '200px', transform: 'translate(-1px, -1px) rotate(-150deg)' }   // To Top Left
  ]
  return connections[index]
}
</script>

<style scoped>
.star-topology-container {
  position: relative;
  width: 100%;
  max-width: 700px;
  height: 450px;
  margin: 0 auto;
  transform: scale(0.85);
}

.speed-controls {
  position: absolute;
  top: -40px;
  right: 0;
  display: flex;
  flex-direction: row;
  gap: 8px;
  z-index: 100;
  background: rgba(255, 255, 255, 0.9);
  padding: 8px 12px;
  border-radius: 6px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  align-items: center;
}

.speed-label {
  font-size: 0.7em;
  font-weight: 600;
  color: #333;
  margin-right: 4px;
}

.speed-btn {
  padding: 4px 10px;
  border: 2px solid #0066ff;
  background: white;
  color: #0066ff;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.65em;
  font-weight: 600;
  transition: all 0.2s ease;
}

.speed-btn:hover {
  background: #e6f0ff;
}

.speed-btn.active {
  background: #0066ff;
  color: white;
}

.star-center {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 140px;
  height: 140px;
  background: linear-gradient(135deg, #0066ff, #0044cc);
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: bold;
  font-size: 1.2em;
  z-index: 10;
  box-shadow: 0 8px 24px rgba(0, 102, 255, 0.4);
  padding: 15px;
  animation: fadeIn 0.6s ease-out forwards;
  opacity: 0;
}

.center-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.center-title {
  color: white !important;
  font-size: 1.8em;
  margin: 0 0 5px 0;
  font-weight: 700;
}

.center-subtitle {
  color: white !important;
  font-size: 0.6em;
  margin: 0;
  font-weight: 400;
  text-align: center;
  line-height: 1.3;
}

.star-node {
  position: absolute;
  width: 130px;
  height: 130px;
  background: white;
  border: 3px solid #0066ff;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 0.8em;
  color: #333;
  z-index: 5;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  padding: 12px;
  animation: fadeIn 0.5s ease-out forwards;
  opacity: 0;
}

.star-node h5 {
  margin: 0;
  font-size: 0.8em;
  color: #0066ff;
  font-weight: 700;
  text-align: center;
  line-height: 1.3;
  word-wrap: break-word;
}

.star-connection {
  position: absolute;
  height: 3px;
  background: #0066ff;
  transform-origin: left center;
  z-index: 2;
  opacity: 0;
  top: 50%;
  left: 50%;
  animation: fadeInLine 0.5s ease-out forwards;
}

@keyframes fadeInLine {
  from {
    opacity: 0;
  }
  to {
    opacity: 0.6;
  }
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
</style>
