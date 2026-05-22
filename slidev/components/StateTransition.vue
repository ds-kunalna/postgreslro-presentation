<template>
  <div class="state-transition-demo">
    <SpeedControl id="state-speed" :disabled="isPlaying" />

    <div class="state-flow">
      <div class="state-row">
        <div
          class="state-box queued"
          :class="{ active: currentState === 'PENDING' }"
        >
          PENDING
        </div>
        <div class="arrow">→</div>
        <div
          class="state-box running"
          :class="{ active: currentState === 'IN_PROGRESS' }"
        >
          IN_PROGRESS
        </div>
        <div class="arrow">→</div>
        <div
          class="state-box done"
          :class="{ active: currentState === 'COMPLETED' }"
        >
          COMPLETED
        </div>
      </div>

      <div v-if="currentState === 'FAILED'" class="error-path">
        <div class="arrow-down">↓</div>
        <div class="state-box failed active">
          FAILED
        </div>
      </div>
    </div>

    <button @click="playTransition" class="play-button">
      {{ isPlaying ? '⏸ Playing...' : '▶ Play Transition' }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useAnimationSpeed } from '../utils/useAnimationSpeed'
import SpeedControl from './SpeedControl.vue'

const { speed, watchRestart } = useAnimationSpeed()

type State = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED'

const currentState = ref<State>('PENDING')
const isPlaying = ref(false)

const playTransition = () => {
  if (isPlaying.value) return

  isPlaying.value = true
  currentState.value = 'PENDING'

  // Transition through states (adjusted by speed)
  setTimeout(() => {
    currentState.value = 'IN_PROGRESS'
  }, 1000 / speed.value)

  setTimeout(() => {
    // 80% chance of success
    const success = Math.random() > 0.2
    currentState.value = success ? 'COMPLETED' : 'FAILED'
    isPlaying.value = false
  }, 3000 / speed.value)
}

// Watch for speed changes and restart animation
watchRestart(isPlaying, () => {
  currentState.value = 'PENDING'

  setTimeout(() => {
    playTransition()
  }, 100)
})
</script>

<style scoped>
.state-transition-demo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 30px;
  margin: 2em 0;
}

.state-flow {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.state-row {
  display: flex;
  gap: 20px;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
}

.state-box {
  display: inline-block;
  padding: 15px 25px;
  border-radius: 8px;
  font-weight: bold;
  font-size: 0.9em;
  min-width: 150px;
  text-align: center;
  opacity: 0.4;
  transition: all 0.5s;
  animation: stateBoxAppear 0.6s ease-out forwards;
}

.state-box.active {
  opacity: 1;
  transform: scale(1.1);
}

.state-box.queued {
  background: #FFF4E6;
  color: #FF9800;
  border: 2px solid #FFB84D;
}

.state-box.queued.active {
  animation: stateBoxAppear 0.6s ease-out forwards, statePulse 1.5s ease-in-out infinite 0.6s;
}

.state-box.running {
  background: #E3F2FD;
  color: #0066FF;
  border: 2px solid #4B9DFF;
}

.state-box.running.active {
  animation: stateBoxAppear 0.6s ease-out forwards, statePulse 1.5s ease-in-out infinite 0.6s;
}

.state-box.done {
  background: #E8F5E9;
  color: #00B388;
  border: 2px solid #00D9A0;
}

.state-box.done.active {
  animation: stateBoxAppear 0.6s ease-out forwards, stateSuccess 1s ease-in-out 0.6s;
}

.state-box.failed {
  background: #FFEBEE;
  color: #FF4B4B;
  border: 2px solid #FF6B6B;
}

.state-box.failed.active {
  animation: stateBoxAppear 0.6s ease-out forwards, stateError 1s ease-in-out 0.6s;
}

.arrow {
  font-size: 2em;
  color: var(--ds-blue);
  opacity: 0.5;
  transition: opacity 0.3s;
}

.error-path {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
}

.arrow-down {
  font-size: 2em;
  color: #FF4B4B;
  animation: arrowBounce 0.5s ease-in-out infinite;
}

.play-button {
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

.play-button:hover {
  background: var(--ds-dark-blue);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 102, 255, 0.5);
}

@keyframes stateBoxAppear {
  0% {
    opacity: 0;
    transform: scale(0.7) rotate(-5deg);
  }
  70% {
    opacity: 1;
    transform: scale(1.08) rotate(2deg);
  }
  100% {
    opacity: 1;
    transform: scale(1) rotate(0deg);
  }
}

@keyframes statePulse {
  0%, 100% {
    box-shadow: 0 0 5px currentColor;
  }
  50% {
    box-shadow: 0 0 20px currentColor, 0 0 35px currentColor;
  }
}

@keyframes stateSuccess {
  0%, 100% {
    box-shadow: 0 0 5px #00B388;
  }
  50% {
    box-shadow: 0 0 25px #00B388, 0 0 40px #00D9A0;
    background: rgba(0, 179, 136, 0.3);
  }
}

@keyframes stateError {
  0%, 100% {
    box-shadow: 0 0 5px #FF4B4B;
  }
  50% {
    box-shadow: 0 0 25px #FF4B4B, 0 0 40px #FF6B6B;
    background: rgba(255, 75, 75, 0.25);
  }
}

@keyframes arrowBounce {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(5px);
  }
}
</style>
