<template>
  <div class="gc-sweep">
    <!-- Controls -->
    <div class="controls">
      <button
        @click="runGC"
        :disabled="isRunning"
        class="btn-primary"
      >
        {{ isRunning ? 'Running GC...' : '🗑️ Run GC Sweep' }}
      </button>

      <label class="checkbox-label">
        <input type="checkbox" v-model="persistenceMode" :disabled="isRunning" />
        Enable Persistence Mode (disable Tier 3)
      </label>

      <SpeedControl id="gc-speed" :disabled="isRunning" />
    </div>

    <!-- Cron Trigger Indicator -->
    <div v-if="showCronTrigger" class="cron-trigger">
      <div class="cron-icon">⏰</div>
      <div class="cron-text">Cron Trigger: Every 24 hours</div>
    </div>

    <!-- Three Cleanup Tiers -->
    <div class="tier-container">
      <!-- Tier 1: Terminal Statuses -->
      <div class="tier" :class="{ active: activeTier === 1 }">
        <div class="tier-header">
          <div class="tier-title">
            <span class="tier-number">Tier 1</span>
            <span class="tier-name">Terminal Statuses</span>
          </div>
          <div class="tier-meta">
            <span class="tier-threshold">Threshold: > 30 days</span>
            <span class="tier-statuses">Status: failed, canceled, expired</span>
          </div>
        </div>

        <div class="tier-lane">
          <TransitionGroup name="workitem-fade">
            <div
              v-for="item in tier1Items"
              :key="item.id"
              class="workitem"
              :style="{
                background: getAgeGradient(item.age),
                transform: item.deleting ? 'scale(0)' : 'scale(1)',
              }"
            >
              <div class="workitem-id">{{ item.id }}</div>
              <div class="workitem-status">{{ item.status }}</div>
              <div class="workitem-age">{{ item.age }}d</div>
            </div>
          </TransitionGroup>
        </div>

        <div v-if="tier1DeleteCount > 0" class="tier-counter">
          Deleted: {{ tier1DeleteCount }} workitems
        </div>
      </div>

      <!-- Tier 2: Soft-Deleted -->
      <div class="tier" :class="{ active: activeTier === 2 }">
        <div class="tier-header">
          <div class="tier-title">
            <span class="tier-number">Tier 2</span>
            <span class="tier-name">Soft-Deleted</span>
          </div>
          <div class="tier-meta">
            <span class="tier-threshold">Threshold: > 24 hours</span>
            <span class="tier-statuses">Status: deleted</span>
          </div>
        </div>

        <div class="tier-lane">
          <TransitionGroup name="workitem-fade">
            <div
              v-for="item in tier2Items"
              :key="item.id"
              class="workitem"
              :style="{
                background: getHoursGradient(item.hours),
                transform: item.deleting ? 'scale(0)' : 'scale(1)',
              }"
            >
              <div class="workitem-id">{{ item.id }}</div>
              <div class="workitem-status">{{ item.status }}</div>
              <div class="workitem-age">{{ item.hours }}h</div>
            </div>
          </TransitionGroup>
        </div>

        <div v-if="tier2DeleteCount > 0" class="tier-counter">
          Deleted: {{ tier2DeleteCount }} workitems
        </div>
      </div>

      <!-- Tier 3: All Remaining (Only if persistence disabled) -->
      <div class="tier" :class="{ active: activeTier === 3, disabled: persistenceMode }">
        <div class="tier-header">
          <div class="tier-title">
            <span class="tier-number">Tier 3</span>
            <span class="tier-name">All Remaining</span>
            <span v-if="persistenceMode" class="tier-disabled-badge">DISABLED</span>
          </div>
          <div class="tier-meta">
            <span class="tier-threshold">Threshold: > 30 days</span>
            <span class="tier-statuses">Status: any (including done)</span>
          </div>
        </div>

        <div class="tier-lane">
          <TransitionGroup name="workitem-fade">
            <div
              v-for="item in tier3Items"
              :key="item.id"
              class="workitem"
              :style="{
                background: getAgeGradient(item.age),
                transform: item.deleting ? 'scale(0)' : 'scale(1)',
              }"
            >
              <div class="workitem-id">{{ item.id }}</div>
              <div class="workitem-status">{{ item.status }}</div>
              <div class="workitem-age">{{ item.age }}d</div>
            </div>
          </TransitionGroup>
        </div>

        <div v-if="tier3DeleteCount > 0" class="tier-counter">
          Deleted: {{ tier3DeleteCount }} workitems
        </div>
      </div>
    </div>

    <!-- Summary Badge -->
    <Transition name="summary-fade">
      <div v-if="showSummary" class="summary-badge">
        <div class="summary-icon">✅</div>
        <div class="summary-text">
          GC Complete: {{ totalDeleteCount }} total deleted
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { ageGradient } from '../utils/animations'
import { useAnimationSpeed } from '../utils/useAnimationSpeed'
import SpeedControl from './SpeedControl.vue'

const { speed, watchRestart } = useAnimationSpeed()

interface WorkItem {
  id: string
  status: string
  age: number
  hours?: number
  deleting: boolean
}

// State
const isRunning = ref(false)
const persistenceMode = ref(false)
const activeTier = ref(0)
const showCronTrigger = ref(false)
const showSummary = ref(false)

const tier1Items = ref<WorkItem[]>([])
const tier2Items = ref<WorkItem[]>([])
const tier3Items = ref<WorkItem[]>([])

const tier1DeleteCount = ref(0)
const tier2DeleteCount = ref(0)
const tier3DeleteCount = ref(0)

const totalDeleteCount = computed(() =>
  tier1DeleteCount.value + tier2DeleteCount.value + tier3DeleteCount.value
)

// Initialize sample data
function initializeSampleData() {
  // Tier 1: Terminal statuses (failed, canceled, expired)
  tier1Items.value = [
    { id: 'item_001', status: 'failed', age: 35, deleting: false },
    { id: 'item_002', status: 'canceled', age: 40, deleting: false },
    { id: 'item_003', status: 'expired', age: 32, deleting: false },
    { id: 'item_004', status: 'failed', age: 15, deleting: false }, // Won't be deleted (< 30d)
    { id: 'item_005', status: 'expired', age: 45, deleting: false },
  ]

  // Tier 2: Soft-deleted
  tier2Items.value = [
    { id: 'item_101', status: 'deleted', age: 2, hours: 30, deleting: false },
    { id: 'item_102', status: 'deleted', age: 1, hours: 28, deleting: false },
    { id: 'item_103', status: 'deleted', age: 1, hours: 18, deleting: false }, // Won't be deleted (< 24h)
    { id: 'item_104', status: 'deleted', age: 3, hours: 72, deleting: false },
  ]

  // Tier 3: All remaining (including done)
  tier3Items.value = [
    { id: 'item_201', status: 'done', age: 35, deleting: false },
    { id: 'item_202', status: 'queued', age: 40, deleting: false },
    { id: 'item_203', status: 'done', age: 32, deleting: false },
    { id: 'item_204', status: 'running', age: 10, deleting: false }, // Won't be deleted (< 30d)
    { id: 'item_205', status: 'done', age: 50, deleting: false },
  ]

  tier1DeleteCount.value = 0
  tier2DeleteCount.value = 0
  tier3DeleteCount.value = 0
}

// Age gradient (days)
function getAgeGradient(days: number): string {
  return ageGradient(days)
}

// Hours gradient
function getHoursGradient(hours: number): string {
  if (hours < 12) return '#22c55e' // green
  if (hours < 18) return '#84cc16' // lime
  if (hours < 24) return '#eab308' // yellow
  if (hours < 30) return '#f97316' // orange
  return '#ef4444' // red
}

// Run GC Sweep
async function runGC() {
  if (isRunning.value) return

  isRunning.value = true
  activeTier.value = 0
  showSummary.value = false
  initializeSampleData()

  // Using speed from useAnimationSpeed composable

  // Helper: wait with speed adjustment
  const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms / speed))

  // Show cron trigger
  showCronTrigger.value = true
  await wait(500)
  showCronTrigger.value = false

  // Tier 1: Delete terminal workitems older than 30 days
  activeTier.value = 1
  await wait(1000)
  await deleteTier1Items()
  await wait(1000)

  // Tier 2: Delete soft-deleted workitems older than 24 hours
  activeTier.value = 2
  await wait(1000)
  await deleteTier2Items()
  await wait(1000)

  // Tier 3: Delete all remaining older than 30 days (if persistence disabled)
  if (!persistenceMode.value) {
    activeTier.value = 3
    await wait(1000)
    await deleteTier3Items()
    await wait(1000)
  }

  // Show summary
  activeTier.value = 0
  showSummary.value = true
  await wait(2000)

  // Reset
  showSummary.value = false
  isRunning.value = false
}

// Delete Tier 1 items (terminal, > 30 days)
async function deleteTier1Items() {
  // Using speed from useAnimationSpeed composable
  const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms / speed))

  for (let i = 0; i < tier1Items.value.length; i++) {
    const item = tier1Items.value[i]

    if (item.age > 30) {
      item.deleting = true
      tier1DeleteCount.value++
      await wait(400)

      // Remove from array after animation
      setTimeout(() => {
        const index = tier1Items.value.findIndex(it => it.id === item.id)
        if (index !== -1) {
          tier1Items.value.splice(index, 1)
        }
      }, 300)
    }

    await wait(200)
  }
}

// Delete Tier 2 items (soft-deleted, > 24 hours)
async function deleteTier2Items() {
  // Using speed from useAnimationSpeed composable
  const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms / speed))

  for (let i = 0; i < tier2Items.value.length; i++) {
    const item = tier2Items.value[i]

    if (item.hours && item.hours > 24) {
      item.deleting = true
      tier2DeleteCount.value++
      await wait(400)

      // Remove from array after animation
      setTimeout(() => {
        const index = tier2Items.value.findIndex(it => it.id === item.id)
        if (index !== -1) {
          tier2Items.value.splice(index, 1)
        }
      }, 300)
    }

    await wait(200)
  }
}

// Delete Tier 3 items (all remaining, > 30 days)
async function deleteTier3Items() {
  // Using speed from useAnimationSpeed composable
  const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms / speed))

  for (let i = 0; i < tier3Items.value.length; i++) {
    const item = tier3Items.value[i]

    if (item.age > 30) {
      item.deleting = true
      tier3DeleteCount.value++
      await wait(400)

      // Remove from array after animation
      setTimeout(() => {
        const index = tier3Items.value.findIndex(it => it.id === item.id)
        if (index !== -1) {
          tier3Items.value.splice(index, 1)
        }
      }, 300)
    }

    await wait(200)
  }
}

// Initialize on mount
initializeSampleData()

// Watch for speed changes and restart animation
watchRestart(isRunning, () => {
  activeTier.value = 0
  showSummary.value = false
  initializeSampleData()

  setTimeout(() => {
    runGC()
  }, 100)
})
</script>

<style scoped>
.gc-sweep {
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
  flex-wrap: wrap;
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

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: #334155;
  cursor: pointer;
}

.checkbox-label input {
  cursor: pointer;
}

.speed-control {
  display: flex;
  gap: 8px;
  align-items: center;
}

.speed-control label {
  font-weight: 600;
  color: #334155;
}

.speed-btn {
  background: white;
  color: #64748b;
  padding: 8px 16px;
  border: 2px solid #e2e8f0;
  border-radius: 6px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.speed-btn.active {
  background: #0066FF;
  color: white;
  border-color: #0066FF;
}

.speed-btn:hover:not(:disabled) {
  border-color: #0066FF;
}

.speed-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.cron-trigger {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 16px;
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
  border-radius: 12px;
  margin-bottom: 12px;
  border: 2px solid #f59e0b;
  animation: trigger-pulse 0.5s ease-out;
}

@keyframes trigger-pulse {
  0% {
    transform: scale(0.9);
    opacity: 0;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

.cron-icon {
  font-size: 28px;
}

.cron-text {
  font-size: 12px;
  font-weight: 700;
  color: #92400e;
}

.tier-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-bottom: 12px;
}

.tier {
  background: white;
  border-radius: 12px;
  padding: 12px;
  border: 2px solid transparent;
  transition: all 0.3s ease;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.tier.active {
  border-color: #0066FF;
  box-shadow: 0 4px 16px rgba(0, 102, 255, 0.2);
}

.tier.disabled {
  opacity: 0.5;
}

.tier-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 6px;
}

.tier-title {
  display: flex;
  align-items: center;
  gap: 6px;
}

.tier-number {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background: #0066FF;
  color: white;
  border-radius: 8px;
  font-weight: 800;
  font-size: 11px;
}

.tier-name {
  font-size: 14px;
  font-weight: 700;
  color: #1e293b;
}

.tier-disabled-badge {
  display: inline-block;
  padding: 4px 12px;
  background: #f1f5f9;
  color: #64748b;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 700;
}

.tier-meta {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.tier-threshold {
  font-size: 10px;
  font-weight: 600;
  color: #f97316;
  background: #fed7aa;
  padding: 4px 12px;
  border-radius: 6px;
}

.tier-statuses {
  font-size: 10px;
  font-weight: 600;
  color: #0066FF;
  background: #dbeafe;
  padding: 4px 12px;
  border-radius: 6px;
}

.tier-lane {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  min-height: 80px;
  padding: 12px;
  background: #f8fafc;
  border-radius: 8px;
}

.workitem {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 80px;
  height: 60px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  border: 2px solid rgba(255, 255, 255, 0.8);
}

.workitem-id {
  font-size: 11px;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 2px;
}

.workitem-status {
  font-size: 10px;
  font-weight: 600;
  color: #475569;
  text-transform: uppercase;
}

.workitem-age {
  font-size: 12px;
  font-weight: 800;
  color: #1e293b;
  margin-top: 4px;
}

.workitem-fade-enter-active,
.workitem-fade-leave-active {
  transition: all 0.3s ease;
}

.workitem-fade-enter-from,
.workitem-fade-leave-to {
  opacity: 0;
  transform: scale(0.5);
}

.tier-counter {
  margin-top: 12px;
  padding: 8px 16px;
  background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
  border-radius: 8px;
  font-size: 11px;
  font-weight: 700;
  color: #1e40af;
  text-align: center;
  border: 2px solid #3b82f6;
}

.summary-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px;
  background: linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%);
  border-radius: 12px;
  border: 3px solid #22c55e;
  box-shadow: 0 4px 16px rgba(34, 197, 94, 0.3);
}

.summary-icon {
  font-size: 32px;
}

.summary-text {
  font-size: 14px;
  font-weight: 800;
  color: #166534;
}

.summary-fade-enter-active,
.summary-fade-leave-active {
  transition: all 0.5s ease;
}

.summary-fade-enter-from,
.summary-fade-leave-to {
  opacity: 0;
  transform: scale(0.8);
}
</style>
