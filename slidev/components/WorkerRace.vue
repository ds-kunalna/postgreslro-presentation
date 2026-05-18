<template>
  <div class="worker-race-demo">
    <div class="task-target">
      <div class="task-box">
        <div class="task-label">🎯 Available Task</div>
        <div class="task-version">Required Version: 5</div>
      </div>
    </div>

    <div class="race-area">
      <div
        v-for="w in 3"
        :key="w"
        class="worker-racer"
        :class="{ started: raceStarted }"
      >
        <div
          class="worker-icon"
          :class="{
            racing: raceStarted,
            winner: raceStarted && w === 2,
            loser: raceStarted && w !== 2
          }"
        >
          <div class="worker-name">Worker {{ w }}</div>
          <div class="worker-version">Version: {{ w === 2 ? '5 ✓' : '4' }}</div>
        </div>
        <div class="race-track">
          <div v-if="raceStarted && w === 2" class="finish-flag">🏁</div>
        </div>
      </div>
    </div>

    <button v-if="!raceStarted" @click="startRace" class="start-button">
      ▶ Start Race
    </button>
    <button v-else @click="resetRace" class="reset-button">
      🔄 Reset
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const raceStarted = ref(false)

const startRace = () => {
  raceStarted.value = true
}

const resetRace = () => {
  raceStarted.value = false
}
</script>

<style scoped>
.worker-race-demo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 30px;
  margin: 2em 0;
  min-height: 350px;
}

.task-target {
  width: 100%;
  display: flex;
  justify-content: flex-end;
  padding-right: 50px;
}

.task-box {
  background: linear-gradient(135deg, var(--ds-blue), var(--ds-dark-blue));
  color: white;
  padding: 20px 30px;
  border-radius: 12px;
  text-align: center;
  box-shadow: 0 4px 15px rgba(0, 102, 255, 0.3);
  position: relative;
}

.task-label {
  font-weight: bold;
  font-size: 1.1em;
  margin-bottom: 5px;
}

.task-version {
  font-size: 0.9em;
  opacity: 0.9;
}

.race-area {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 15px;
  padding: 0 20px;
}

.worker-racer {
  display: flex;
  align-items: center;
  gap: 15px;
}

.worker-icon {
  min-width: 120px;
  padding: 12px 18px;
  background: linear-gradient(135deg, #00B388 0%, #00D9A0 100%);
  color: white;
  border-radius: 8px;
  font-weight: bold;
  text-align: center;
  font-size: 0.85em;
  position: relative;
  box-shadow: 0 2px 8px rgba(0, 179, 136, 0.3);
  transition: all 0.3s;
}

.worker-icon.racing {
  animation: workerRace 2s ease-in-out forwards;
}

.worker-icon.winner {
  animation: workerRace 2s ease-in-out forwards, workerWin 0.8s ease-out 2s forwards;
}

.worker-icon.loser {
  animation: workerLose 0.6s ease-out 2s forwards;
}

.worker-name {
  font-weight: bold;
  margin-bottom: 4px;
}

.worker-version {
  font-size: 0.8em;
  opacity: 0.95;
}

.race-track {
  flex: 1;
  height: 4px;
  background: linear-gradient(90deg, rgba(0,102,255,0.2) 0%, rgba(0,102,255,0.6) 100%);
  border-radius: 2px;
  position: relative;
}

.finish-flag {
  position: absolute;
  right: 0;
  top: -15px;
  font-size: 1.8em;
  animation: flagWave 0.5s ease-in-out infinite 2s;
}

.start-button,
.reset-button {
  background: var(--ds-blue);
  color: white;
  padding: 12px 30px;
  border-radius: 8px;
  border: none;
  font-weight: bold;
  font-size: 1em;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 102, 255, 0.3);
  transition: all 0.2s;
}

.start-button:hover,
.reset-button:hover {
  background: var(--ds-dark-blue);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 102, 255, 0.5);
}

.reset-button {
  background: #666;
}

@keyframes workerRace {
  0% {
    transform: translateX(0);
  }
  80% {
    transform: translateX(calc(100vw - 600px));
  }
  100% {
    transform: translateX(calc(100vw - 600px));
  }
}

@keyframes workerWin {
  0% {
    transform: translateX(calc(100vw - 600px)) scale(1);
    box-shadow: 0 4px 15px rgba(0, 179, 136, 0.3);
  }
  50% {
    transform: translateX(calc(100vw - 600px)) scale(1.3);
    box-shadow: 0 0 40px rgba(0, 217, 160, 0.9);
  }
  100% {
    transform: translateX(calc(100vw - 600px)) scale(1.2);
    box-shadow: 0 0 30px rgba(0, 217, 160, 0.7);
  }
}

@keyframes workerLose {
  0% {
    opacity: 1;
    transform: translateX(0) scale(1);
  }
  100% {
    opacity: 0.3;
    transform: translateX(0) scale(0.85);
  }
}

@keyframes flagWave {
  0%, 100% {
    transform: rotate(-10deg);
  }
  50% {
    transform: rotate(10deg);
  }
}
</style>
