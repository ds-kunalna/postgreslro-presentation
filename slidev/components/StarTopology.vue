<template>
  <div class="star-topology-container">
    <!-- Center: MLE Team -->
    <div class="star-center">
      <h4>MLE</h4>
      <p>Machine Learning<br>Enablement</p>
    </div>

    <!-- Nodes around the center in hexagonal pattern -->
    <div v-for="(team, index) in teams" :key="index" v-click class="star-node" :style="getNodePosition(index)">
      <h5 v-html="team.name"></h5>
    </div>

    <!-- Connection lines from center to nodes -->
    <div v-for="(_, index) in teams" :key="`conn-${index}`" v-click class="star-connection" :style="getConnectionStyle(index)"></div>
  </div>
</template>

<script setup lang="ts">
const teams = [
  { name: 'IOC<br>(Implantology On Core)' },
  { name: 'Diagnosis' },
  { name: 'ONCOSM<br>(Ortho Algorithms)' },
  { name: 'DXAI Semantics' },
  { name: 'Automation' },
  { name: 'Treatment Applications 1' }
]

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
    { width: '250px', transform: 'translate(-1.5px, -1.5px) rotate(-90deg)' },   // To Top
    { width: '280px', transform: 'translate(-1.5px, -1.5px) rotate(-30deg)' },   // To Top Right
    { width: '280px', transform: 'translate(-1.5px, -1.5px) rotate(30deg)' },    // To Bottom Right
    { width: '250px', transform: 'translate(-1.5px, -1.5px) rotate(90deg)' },    // To Bottom
    { width: '280px', transform: 'translate(-1.5px, -1.5px) rotate(150deg)' },   // To Bottom Left
    { width: '280px', transform: 'translate(-1.5px, -1.5px) rotate(-150deg)' }   // To Top Left
  ]
  return connections[index]
}
</script>

<style scoped>
.star-topology-container {
  position: relative;
  width: 1000px;
  height: 700px;
  margin: 20px auto;
}

.star-center {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 200px;
  height: 200px;
  background: linear-gradient(135deg, var(--ds-blue), var(--ds-dark-blue));
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: bold;
  font-size: 1.4em;
  z-index: 10;
  box-shadow: 0 8px 24px rgba(0, 102, 255, 0.4);
  padding: 20px;
}

.star-center h4 {
  color: white !important;
  font-size: 1.3em;
  margin: 0 0 5px 0;
}

.star-center p {
  color: rgba(255, 255, 255, 0.95);
  font-size: 0.45em;
  margin: 0;
  font-weight: normal;
  text-align: center;
  line-height: 1.3;
}

.star-node {
  position: absolute;
  width: 180px;
  height: 180px;
  background: white;
  border: 3px solid var(--ds-blue);
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 0.9em;
  color: var(--ds-dark-gray);
  z-index: 5;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  padding: 15px;
}

.star-node h5 {
  margin: 0;
  font-size: 0.85em;
  color: var(--ds-blue);
  font-weight: 700;
  text-align: center;
  line-height: 1.3;
  word-wrap: break-word;
}

.star-connection {
  position: absolute;
  height: 3px;
  background: linear-gradient(90deg, var(--ds-blue), rgba(0, 102, 255, 0.3));
  transform-origin: left center;
  z-index: 1;
  opacity: 0.6;
  top: 50%;
  left: 50%;
}
</style>
