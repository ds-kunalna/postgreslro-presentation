<template>
  <div class="gc-sweep" :style="scaleStyle">
    <!-- Controls -->
    <div class="controls">
      <button
        @click="isRunning ? togglePause() : runGC()"
        class="btn-primary"
      >
        {{ isRunning ? (isPaused ? '▶️ Resume' : '⏸️ Pause') : '🗑️ Run GC Sweep' }}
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
            <span class="tier-number">1</span>
            <span class="tier-name">Tier 1: Terminal Statuses</span>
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
              :class="{ selected: item.selected, deleting: item.deleting }"
              :style="{
                background: getStatusColor(item.status),
                transform: item.deleting ? 'scale(0)' : 'scale(1)',
              }"
            >
              <div class="workitem-id">{{ item.id }}</div>
              <div class="workitem-status">{{ item.status }}</div>
              <div class="workitem-age" :class="{ 'age-eligible': isTier1Eligible(item) }">{{ item.age }}d</div>
              <div v-if="item.selected && !item.deleting" class="delete-indicator">🗑️</div>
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
            <span class="tier-number">2</span>
            <span class="tier-name">Tier 2: Soft-Deleted</span>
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
              :class="{ selected: item.selected, deleting: item.deleting }"
              :style="{
                background: getStatusColor(item.status),
                transform: item.deleting ? 'scale(0)' : 'scale(1)',
              }"
            >
              <div class="workitem-id">{{ item.id }}</div>
              <div class="workitem-status">{{ item.status }}</div>
              <div class="workitem-age" :class="{ 'age-eligible': isTier2Eligible(item) }">{{ item.hours }}h</div>
              <div v-if="item.selected && !item.deleting" class="delete-indicator">🗑️</div>
            </div>
          </TransitionGroup>
        </div>

        <div v-if="tier2DeleteCount > 0" class="tier-counter">
          Deleted: {{ tier2DeleteCount }} workitems
        </div>
      </div>

      <!-- Tier 3: Inactive Table Only (Only if persistence disabled) -->
      <div class="tier" :class="{ active: activeTier === 3, disabled: persistenceMode }">
        <div class="tier-header">
          <div class="tier-title">
            <span class="tier-number">3</span>
            <span class="tier-name">Tier 3: Inactive Table</span>
            <span v-if="persistenceMode" class="tier-disabled-badge">DISABLED</span>
          </div>
          <div class="tier-meta">
            <span class="tier-threshold">Threshold: > 30 days</span>
            <span class="tier-statuses">Status: done, failed, canceled, expired, deleted</span>
          </div>
        </div>

        <div class="tier-lane">
          <TransitionGroup name="workitem-fade">
            <div
              v-for="item in tier3Items"
              :key="item.id"
              class="workitem"
              :class="{ selected: item.selected, deleting: item.deleting }"
              :style="{
                background: getStatusColor(item.status),
                transform: item.deleting ? 'scale(0)' : 'scale(1)',
              }"
            >
              <div class="workitem-id">{{ item.id }}</div>
              <div class="workitem-status">{{ item.status }}</div>
              <div class="workitem-age" :class="{ 'age-eligible': isTier3Eligible(item) }">{{ item.age }}d</div>
              <div v-if="item.selected && !item.deleting" class="delete-indicator">🗑️</div>
            </div>
          </TransitionGroup>
        </div>

        <div v-if="tier3DeleteCount > 0" class="tier-counter">
          Deleted: {{ tier3DeleteCount }} workitems
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, type Ref } from 'vue'
import { useAnimationSpeed } from '../utils/useAnimationSpeed'
import { useComponentScale } from '../utils/useComponentScale'
import SpeedControl from './SpeedControl.vue'

const { speed, watchRestart } = useAnimationSpeed()

// Props
interface Props {
  scale?: number
}

const props = withDefaults(defineProps<Props>(), {
  scale: 1.2
})

const { scaleStyle } = useComponentScale(props, 'top center')

/**
 * Garbage Collection Sweep Visualization
 *
 * Demonstrates the postgres-lro garbage collection process which runs as a
 * scheduled cron job every 24 hours to clean up old workitems from the database.
 *
 * Based on: /Users/kunal.narang/code/postgres-lro/internal/infrastructure/lro/repository.go
 * Lines 1351-1401: doGarbageCollection()
 *
 * Three-Phase Process:
 * 1. Phase 1 (Lines 1351-1360): Delete terminal status items (failed, canceled, expired) older than 30 days
 * 2. Phase 2 (Lines 1362-1371): Delete soft-deleted items (status='deleted') older than 24 hours
 * 3. Phase 3 (Lines 1373-1401): Only if persistence mode disabled, delete items from inactive table (done, failed, canceled, expired, deleted) older than 30 days
 *
 * Props:
 * - scale: Number (default: 1.2) - Adjusts the overall size of the component
 *   Usage: <GarbageCollectionSweep :scale="1.3" />
 *   - scale < 1.0: Makes component smaller
 *   - scale > 1.0: Makes component larger
 *   - Recommended range: 0.8 - 1.5
 */

// Animation timing constants (in milliseconds, scaled by animation speed)
const ANIMATION_TIMING = {
  CRON_TRIGGER_DISPLAY: 500,
  ITEM_SCAN_DELAY: 150,
  ITEM_SELECTION_HIGHLIGHT: 300,
  DELETION_START_DELAY: 600,
  ITEM_FADE_DURATION: 400,
  ITEM_REMOVAL_DELAY: 300,
  TIER_TRANSITION_DELAY: 1000,
  SUMMARY_DISPLAY: 2000,
} as const

// Age thresholds matching the actual postgres-lro implementation
const AGE_THRESHOLDS = {
  TERMINAL_STATUS_DAYS: 30,
  SOFT_DELETED_HOURS: 24,
  ALL_REMAINING_DAYS: 30,
} as const

interface WorkItem {
  id: string
  status: string
  age: number
  hours?: number
  selected: boolean
  deleting: boolean
}

// State
const isRunning = ref(false)
const isPaused = ref(false)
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
    { id: 'item_001', status: 'failed', age: 35, selected: false, deleting: false },
    { id: 'item_002', status: 'canceled', age: 40, selected: false, deleting: false },
    { id: 'item_003', status: 'expired', age: 32, selected: false, deleting: false },
    { id: 'item_004', status: 'failed', age: 15, selected: false, deleting: false }, // Won't be deleted (< 30d)
    { id: 'item_005', status: 'expired', age: 45, selected: false, deleting: false },
  ]

  // Tier 2: Soft-deleted
  tier2Items.value = [
    { id: 'item_101', status: 'deleted', age: 2, hours: 30, selected: false, deleting: false },
    { id: 'item_102', status: 'deleted', age: 1, hours: 28, selected: false, deleting: false },
    { id: 'item_103', status: 'deleted', age: 1, hours: 18, selected: false, deleting: false }, // Won't be deleted (< 24h)
    { id: 'item_104', status: 'deleted', age: 3, hours: 72, selected: false, deleting: false },
  ]

  // Tier 3: Inactive table only (done, failed, canceled, expired, deleted - no running/queued)
  tier3Items.value = [
    { id: 'item_201', status: 'done', age: 35, selected: false, deleting: false },
    { id: 'item_202', status: 'failed', age: 40, selected: false, deleting: false },
    { id: 'item_203', status: 'canceled', age: 32, selected: false, deleting: false },
    { id: 'item_204', status: 'expired', age: 15, selected: false, deleting: false }, // Won't be deleted (< 30d)
    { id: 'item_205', status: 'deleted', age: 50, selected: false, deleting: false },
    { id: 'item_206', status: 'done', age: 45, selected: false, deleting: false },
  ]

  tier1DeleteCount.value = 0
  tier2DeleteCount.value = 0
  tier3DeleteCount.value = 0
}

// Eligibility predicates matching the actual SQL WHERE clauses in postgres-lro
const isTier1Eligible = (item: WorkItem): boolean =>
  ['failed', 'canceled', 'expired'].includes(item.status) && item.age > AGE_THRESHOLDS.TERMINAL_STATUS_DAYS

const isTier2Eligible = (item: WorkItem): boolean =>
  item.status === 'deleted' && (item.hours ?? 0) > AGE_THRESHOLDS.SOFT_DELETED_HOURS

const isTier3Eligible = (item: WorkItem): boolean =>
  item.age > AGE_THRESHOLDS.ALL_REMAINING_DAYS

// Status-based color coding for clearer visual explanation
function getStatusColor(status: string): string {
  const statusColors: Record<string, string> = {
    'done': '#22c55e',      // green - completed successfully
    'failed': '#ef4444',    // red - failed
    'canceled': '#f97316',  // orange - canceled
    'expired': '#eab308',   // yellow - expired
    'deleted': '#94a3b8',   // gray - soft deleted
    'running': '#8b5cf6',   // purple - running (shouldn't appear in tier 3)
    'queued': '#3b82f6',    // blue - queued (shouldn't appear in tier 3)
  }
  return statusColors[status] || '#64748b' // default gray
}

/**
 * Generic tier deletion processor
 * Handles the animation sequence for deleting eligible items from any tier
 *
 * Two-phase process:
 * 1. Selection phase: Scan through items and highlight those that will be deleted
 * 2. Deletion phase: Actually delete the selected items
 *
 * @param items - The reactive array of work items for this tier
 * @param shouldDelete - Predicate function to determine if an item should be deleted
 * @param deletionCounter - Reactive counter for deleted items
 * @returns Number of items deleted
 */
async function processTierDeletion(
  items: Ref<WorkItem[]>,
  shouldDelete: (item: WorkItem) => boolean,
  deletionCounter: Ref<number>
): Promise<number> {
  // Use the shared pauseable wait function instead of local one
  let deletedCount = 0

  // Phase 1: Selection - scan through and highlight items to be deleted
  for (let i = 0; i < items.value.length; i++) {
    const item = items.value[i]

    if (shouldDelete(item)) {
      item.selected = true
      await wait(ANIMATION_TIMING.ITEM_SELECTION_HIGHLIGHT)
    } else {
      await wait(ANIMATION_TIMING.ITEM_SCAN_DELAY)
    }
  }

  // Pause before starting deletion
  await wait(ANIMATION_TIMING.DELETION_START_DELAY)

  // Phase 2: Deletion - delete the selected items
  // Create a snapshot to avoid index shifting during iteration
  const itemsSnapshot = [...items.value]

  for (const item of itemsSnapshot) {
    if (item.selected) {
      item.deleting = true
      deletionCounter.value++
      deletedCount++
      await wait(ANIMATION_TIMING.ITEM_FADE_DURATION)

      // Remove from array after animation
      setTimeout(() => {
        const index = items.value.findIndex(it => it.id === item.id)
        if (index !== -1) {
          items.value.splice(index, 1)
        }
      }, ANIMATION_TIMING.ITEM_REMOVAL_DELAY)
    }

    await wait(ANIMATION_TIMING.ITEM_SCAN_DELAY)
  }

  // Reset selected flag on remaining items
  items.value.forEach(item => {
    item.selected = false
  })

  return deletedCount
}

// Helper functions for animation orchestration
// Shared pauseable wait function - respects isPaused state
const wait = async (ms: number) => {
  const duration = ms / speed.value
  let elapsed = 0
  const checkInterval = 50

  while (elapsed < duration) {
    const stepStart = Date.now()
    await new Promise(resolve => setTimeout(resolve, checkInterval))

    // Only advance elapsed time when not paused
    if (!isPaused.value) {
      elapsed += Date.now() - stepStart
    }
  }
}

function togglePause() {
  isPaused.value = !isPaused.value
}

async function displayCronTrigger() {
  showCronTrigger.value = true
  await wait(ANIMATION_TIMING.CRON_TRIGGER_DISPLAY)
  showCronTrigger.value = false
}

async function transitionDelay() {
  await wait(ANIMATION_TIMING.TIER_TRANSITION_DELAY)
}

async function displaySummary() {
  activeTier.value = 0
  showSummary.value = true
  await wait(ANIMATION_TIMING.SUMMARY_DISPLAY)
  showSummary.value = false
}

// Run GC Sweep - Main orchestration function
async function runGC() {
  if (isRunning.value) return

  isRunning.value = true
  isPaused.value = false
  activeTier.value = 0
  showSummary.value = false
  initializeSampleData()

  await displayCronTrigger()

  // Tier 1: Delete terminal status items (failed, canceled, expired) older than 30 days
  activeTier.value = 1
  await transitionDelay()
  await processTierDeletion(tier1Items, isTier1Eligible, tier1DeleteCount)
  await transitionDelay()

  // Tier 2: Delete soft-deleted items (status='deleted') older than 24 hours
  activeTier.value = 2
  await transitionDelay()
  await processTierDeletion(tier2Items, isTier2Eligible, tier2DeleteCount)
  await transitionDelay()

  // Tier 3: Delete items from inactive table older than 30 days
  // Only runs if persistence mode is disabled
  if (!persistenceMode.value) {
    activeTier.value = 3
    await transitionDelay()
    await processTierDeletion(tier3Items, isTier3Eligible, tier3DeleteCount)
    await transitionDelay()
  }

  await displaySummary()

  // Reset
  isRunning.value = false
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
  padding: 10px;
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
}

.controls {
  display: flex;
  gap: 6px;
  margin-bottom: 8px;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
}

.btn-primary {
  background: linear-gradient(135deg, #0066FF 0%, #004BB5 100%);
  color: white;
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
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
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 12px rgba(245, 158, 11, 0.3);
}

.btn-secondary:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(245, 158, 11, 0.4);
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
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
  gap: 4px;
  padding: 8px;
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
  border-radius: 8px;
  margin-bottom: 8px;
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
  font-size: 20px;
}

.cron-text {
  font-size: 10px;
  font-weight: 700;
  color: #92400e;
}

.tier-container {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 12px;
}

.tier {
  background: white;
  border-radius: 12px;
  padding: 10px;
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
  margin-bottom: 10px;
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
  width: 26px;
  height: 26px;
  background: #0066FF;
  color: white;
  border-radius: 6px;
  font-weight: 800;
  font-size: 12px;
}

.tier-name {
  font-size: 13px;
  font-weight: 700;
  color: #1e293b;
}

.tier-disabled-badge {
  display: inline-block;
  padding: 2px 8px;
  background: #f1f5f9;
  color: #64748b;
  border-radius: 4px;
  font-size: 9px;
  font-weight: 700;
}

.tier-meta {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.tier-threshold {
  font-size: 9px;
  font-weight: 600;
  color: #f97316;
  background: #fed7aa;
  padding: 2px 8px;
  border-radius: 4px;
}

.tier-statuses {
  font-size: 9px;
  font-weight: 600;
  color: #0066FF;
  background: #dbeafe;
  padding: 2px 8px;
  border-radius: 4px;
}

.tier-lane {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  min-height: 60px;
  padding: 8px;
  background: #f8fafc;
  border-radius: 8px;
}

.workitem {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 65px;
  height: 50px;
  border-radius: 6px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  border: 2px solid rgba(255, 255, 255, 0.8);
  position: relative;
}

.workitem.selected {
  border: 3px solid #ef4444;
  box-shadow: 0 0 16px rgba(239, 68, 68, 0.6), 0 4px 12px rgba(0, 0, 0, 0.2);
  animation: selected-pulse 0.6s ease-in-out;
}

@keyframes selected-pulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
}

.workitem.deleting {
  border-color: #dc2626;
}

.workitem-id {
  font-size: 9px;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 1px;
}

.workitem-status {
  font-size: 8px;
  font-weight: 600;
  color: #475569;
  text-transform: uppercase;
}

.workitem-age {
  font-size: 10px;
  font-weight: 800;
  color: #1e293b;
  margin-top: 2px;
}

.workitem-age.age-eligible {
  font-weight: 900;
  text-decoration: underline;
  text-decoration-thickness: 2px;
}

.delete-indicator {
  position: absolute;
  top: -8px;
  right: -8px;
  font-size: 16px;
  animation: delete-indicator-bounce 0.5s ease-in-out;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
}

@keyframes delete-indicator-bounce {
  0%, 100% {
    transform: scale(1) rotate(0deg);
  }
  25% {
    transform: scale(1.3) rotate(-10deg);
  }
  75% {
    transform: scale(1.3) rotate(10deg);
  }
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
  margin-top: 8px;
  padding: 4px 8px;
  background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
  border-radius: 6px;
  font-size: 9px;
  font-weight: 700;
  color: #1e40af;
  text-align: center;
  border: 2px solid #3b82f6;
}

.summary-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px;
  background: linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%);
  border-radius: 8px;
  border: 2px solid #22c55e;
  box-shadow: 0 4px 16px rgba(34, 197, 94, 0.3);
}

.summary-icon {
  font-size: 20px;
}

.summary-text {
  font-size: 11px;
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
