<template>
  <div class="version-resolution">
    <div class="controls">
      <div class="controls-row">
        <button
          v-for="mode in matchModes"
          :key="mode.id"
          @click="runResolution(mode.id)"
          class="btn"
          :class="{ active: activeMode === mode.id }"
        >
          {{ mode.label }}
        </button>
      </div>
      <SpeedControl id="version-speed" />
    </div>

    <!-- Semver explainer -->
    <div class="semver-explainer">
      <div class="semver-parts">
        <div class="semver-part">
          <span class="semver-digit major">1</span>
          <span class="semver-dot">.</span>
          <span class="semver-digit minor">2</span>
          <span class="semver-dot">.</span>
          <span class="semver-digit patch">3</span>
        </div>
        <div class="semver-labels">
          <span class="semver-label major">Major</span>
          <span class="semver-spacer"></span>
          <span class="semver-label minor">Minor</span>
          <span class="semver-spacer"></span>
          <span class="semver-label patch">Patch</span>
        </div>
        <div class="semver-descriptions">
          <span class="semver-desc major">Breaking changes</span>
          <span class="semver-desc minor">New features</span>
          <span class="semver-desc patch">Bug fixes</span>
        </div>
      </div>
    </div>

    <div class="animation-area">
      <!-- Request -->
      <div class="request-section">
        <div class="section-label">Request Version</div>
        <div class="request-badge">
          <span class="version-number">1.2.3</span>
        </div>
        <div class="constraint-text" v-if="constraintText">
          <span class="constraint-label">Constraint:</span>
          <code>{{ constraintText }}</code>
        </div>
      </div>

      <!-- Arrow -->
      <div class="arrow-section">
        <svg viewBox="0 0 60 40" class="arrow-svg">
          <defs>
            <marker id="ver-arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
              <polygon points="0 0, 10 3, 0 6" fill="#0066FF" />
            </marker>
          </defs>
          <path d="M 5 20 L 50 20" stroke="#0066FF" stroke-width="2" fill="none"
                marker-end="url(#ver-arrow)" :class="{ active: stage >= 1 }" class="arrow-path" />
        </svg>
      </div>

      <!-- Available Versions -->
      <div class="versions-section">
        <div class="section-label">Active Worker Versions</div>
        <div class="version-list">
          <div
            v-for="v in versions"
            :key="v.value"
            class="version-pill"
            :class="{
              matched: v.state === 'matched',
              rejected: v.state === 'rejected',
              selected: v.state === 'selected',
              idle: v.state === 'idle'
            }"
          >
            <span class="pill-version">{{ v.value }}</span>
            <span v-if="v.state === 'selected'" class="pill-badge">MAX</span>
            <span v-if="v.state === 'rejected'" class="pill-x">&#10007;</span>
          </div>
        </div>
      </div>

      <!-- Arrow -->
      <div class="arrow-section">
        <svg viewBox="0 0 60 40" class="arrow-svg">
          <path d="M 5 20 L 50 20" stroke="#0066FF" stroke-width="2" fill="none"
                marker-end="url(#ver-arrow)" :class="{ active: stage >= 3 }" class="arrow-path" />
        </svg>
      </div>

      <!-- Result -->
      <div class="result-section">
        <div class="section-label">Resolved</div>
        <div
          class="result-badge"
          :class="{ visible: stage >= 3, error: resultVersion === 'FailedPrecondition' }"
        >
          <span v-if="resultVersion && resultVersion !== 'FailedPrecondition'" class="result-version">{{ resultVersion }}</span>
          <span v-else-if="resultVersion === 'FailedPrecondition'" class="result-error">No Match</span>
          <span v-else class="result-placeholder">?</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useAnimationSpeed } from '../utils/useAnimationSpeed'
import SpeedControl from './SpeedControl.vue'

const { sleep, watchRestart } = useAnimationSpeed()

interface VersionState {
  value: string
  state: 'idle' | 'matched' | 'rejected' | 'selected'
}

interface MatchMode {
  id: string
  label: string
  constraint: string
  matching: string[]
  result: string
}

const matchModes: MatchMode[] = [
  {
    id: 'at_least',
    label: 'AT_LEAST',
    constraint: '>= 1.2.3',
    matching: ['1.2.3', '1.3.0', '2.0.0'],
    result: '2.0.0',
  },
  {
    id: 'at_least_exact_major',
    label: 'AT_LEAST_EXACT_MAJOR',
    constraint: '>= 1.2.3, < 2.0.0',
    matching: ['1.2.3', '1.3.0'],
    result: '1.3.0',
  },
  {
    id: 'at_least_exact_minor',
    label: 'AT_LEAST_EXACT_MINOR',
    constraint: '>= 1.2.3, < 1.3.0',
    matching: ['1.2.3'],
    result: '1.2.3',
  },
  {
    id: 'exact',
    label: 'EXACT',
    constraint: '= 1.2.3',
    matching: ['1.2.3'],
    result: '1.2.3',
  },
]

const allVersionValues = ['0.9.0', '1.0.0', '1.2.3', '1.3.0', '2.0.0']

const versions = ref<VersionState[]>(allVersionValues.map(v => ({ value: v, state: 'idle' })))
const activeMode = ref<string | null>(null)
const constraintText = ref('')
const resultVersion = ref('')
const stage = ref(0)
const isRunning = ref(false)

async function runResolution(modeId: string) {
  const mode = matchModes.find(m => m.id === modeId)!
  activeMode.value = modeId
  isRunning.value = true

  // Reset
  stage.value = 0
  constraintText.value = ''
  resultVersion.value = ''
  versions.value = allVersionValues.map(v => ({ value: v, state: 'idle' }))

  // Stage 1: Show constraint
  await sleep(400)
  stage.value = 1
  constraintText.value = mode.constraint

  // Stage 2: Filter versions
  await sleep(600)
  stage.value = 2
  versions.value = allVersionValues.map(v => ({
    value: v,
    state: mode.matching.includes(v) ? 'matched' : 'rejected',
  }))

  // Stage 3: Select max
  await sleep(700)
  stage.value = 3
  versions.value = allVersionValues.map(v => ({
    value: v,
    state: v === mode.result ? 'selected' : (mode.matching.includes(v) ? 'matched' : 'rejected'),
  }))
  resultVersion.value = mode.result

  isRunning.value = false
}

watchRestart(isRunning, () => {
  if (activeMode.value) {
    const currentMode = activeMode.value
    stage.value = 0
    setTimeout(() => runResolution(currentMode), 100)
  }
})
</script>

<style scoped>
.version-resolution {
  width: 100%;
  padding: 0.75rem;
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
  border-radius: 12px;
}

.controls {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.controls-row {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  justify-content: center;
}

.btn {
  padding: 0.5rem 1rem;
  border: 2px solid #e2e8f0;
  border-radius: 6px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  font-size: 0.8rem;
  background: white;
  color: #475569;
  font-family: 'Fira Code', monospace;
}

.btn:hover {
  border-color: #0066FF;
  color: #0066FF;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 102, 255, 0.15);
}

.btn.active {
  background: linear-gradient(135deg, #0066FF 0%, #004BB5 100%);
  color: white;
  border-color: #0066FF;
  box-shadow: 0 4px 12px rgba(0, 102, 255, 0.35);
}

.animation-area {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem;
  padding: 1.25rem 1rem;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.request-section,
.result-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  min-width: 100px;
}

.versions-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  flex: 1;
}

.section-label {
  font-size: 0.7rem;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.request-badge {
  padding: 0.75rem 1.25rem;
  background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
  border: 2px solid #3b82f6;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(59, 130, 246, 0.2);
}

.version-number {
  font-family: 'Fira Code', monospace;
  font-size: 1.1rem;
  font-weight: 700;
  color: #1e40af;
}

.constraint-text {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
  animation: fadeIn 0.4s ease-out;
}

.constraint-label {
  font-size: 0.6rem;
  color: #94a3b8;
  font-weight: 600;
}

.constraint-text code {
  font-family: 'Fira Code', monospace;
  font-size: 0.75rem;
  color: #0066FF;
  background: #eff6ff;
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
  font-weight: 600;
}

.arrow-section {
  flex: 0 0 50px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.arrow-svg {
  width: 50px;
  height: 30px;
}

.arrow-path {
  opacity: 0.2;
  transition: opacity 0.4s;
}

.arrow-path.active {
  opacity: 1;
}

.version-list {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  justify-content: center;
}

.version-pill {
  position: relative;
  padding: 0.6rem 1rem;
  border-radius: 8px;
  font-family: 'Fira Code', monospace;
  font-size: 0.9rem;
  font-weight: 600;
  border: 2px solid #e2e8f0;
  background: #f8fafc;
  color: #334155;
  transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
  min-width: 70px;
  text-align: center;
}

.version-pill.matched {
  border-color: #22c55e;
  background: linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%);
  color: #166534;
  box-shadow: 0 2px 8px rgba(34, 197, 94, 0.2);
}

.version-pill.rejected {
  border-color: #fca5a5;
  background: #fef2f2;
  color: #b91c1c;
  opacity: 0.5;
  transform: scale(0.92);
}

.version-pill.selected {
  border-color: #0066FF;
  background: linear-gradient(135deg, #0066FF 0%, #004BB5 100%);
  color: white;
  box-shadow: 0 0 20px rgba(0, 102, 255, 0.4);
  transform: scale(1.1);
  animation: selectedPulse 1.5s ease-in-out infinite;
}

.pill-badge {
  position: absolute;
  top: -8px;
  right: -8px;
  background: #fbbf24;
  color: #78350f;
  font-size: 0.55rem;
  font-weight: 800;
  padding: 0.15rem 0.35rem;
  border-radius: 4px;
  letter-spacing: 0.05em;
}

.pill-x {
  position: absolute;
  top: -6px;
  right: -6px;
  background: #ef4444;
  color: white;
  font-size: 0.6rem;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

.result-badge {
  padding: 0.75rem 1.25rem;
  border-radius: 8px;
  border: 2px solid #e2e8f0;
  background: #f8fafc;
  min-width: 80px;
  text-align: center;
  transition: all 0.5s;
  opacity: 0.3;
}

.result-badge.visible {
  opacity: 1;
  border-color: #22c55e;
  background: linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%);
  box-shadow: 0 0 16px rgba(34, 197, 94, 0.3);
  animation: fadeIn 0.5s ease-out;
}

.result-badge.visible.error {
  border-color: #ef4444;
  background: linear-gradient(135deg, #fee2e2 0%, #fecaca 100%);
  box-shadow: 0 0 16px rgba(239, 68, 68, 0.3);
}

.result-version {
  font-family: 'Fira Code', monospace;
  font-size: 1.1rem;
  font-weight: 700;
  color: #166534;
}

.result-error {
  font-size: 0.85rem;
  font-weight: 700;
  color: #b91c1c;
}

.result-placeholder {
  font-size: 1.1rem;
  color: #cbd5e1;
}

.semver-explainer {
  display: flex;
  justify-content: center;
  margin-bottom: 0.6rem;
  padding: 0.5rem 1rem;
  background: white;
  border-radius: 8px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}

.semver-parts {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2rem;
}

.semver-part {
  display: flex;
  align-items: baseline;
  gap: 0;
}

.semver-digit {
  font-family: 'Fira Code', monospace;
  font-size: 1.4rem;
  font-weight: 800;
  padding: 0.1rem 0.6rem;
  border-radius: 4px;
}

.semver-digit.major { color: #dc2626; background: #fef2f2; }
.semver-digit.minor { color: #2563eb; background: #eff6ff; }
.semver-digit.patch { color: #16a34a; background: #f0fdf4; }

.semver-dot {
  font-size: 1.4rem;
  font-weight: 800;
  color: #94a3b8;
  padding: 0 0.1rem;
}

.semver-labels {
  display: flex;
  align-items: center;
  gap: 0;
}

.semver-spacer {
  width: 1rem;
}

.semver-label {
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  width: 2.6rem;
  text-align: center;
}

.semver-label.major { color: #dc2626; }
.semver-label.minor { color: #2563eb; }
.semver-label.patch { color: #16a34a; }

.semver-descriptions {
  display: flex;
  gap: 1rem;
}

.semver-desc {
  font-size: 0.6rem;
  color: #64748b;
  text-align: center;
}

.semver-desc.major { color: #b91c1c; }
.semver-desc.minor { color: #1d4ed8; }
.semver-desc.patch { color: #15803d; }

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(5px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes selectedPulse {
  0%, 100% { box-shadow: 0 0 15px rgba(0, 102, 255, 0.3); }
  50% { box-shadow: 0 0 25px rgba(0, 102, 255, 0.6); }
}
</style>
