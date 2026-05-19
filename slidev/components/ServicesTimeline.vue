<template>
  <div class="services-timeline">
    <!-- Overview Timeline -->
    <div class="timeline-overview">
      <div
        v-for="year in years"
        :key="year.year"
        class="year-block"
        :class="{ active: expandedYear === year.year }"
        @click="toggleYear(year.year)"
      >
        <div class="year-bar" :style="{ height: year.height + 'px', ...year.gradient }">
          <div class="year-count">{{ year.count }}</div>
        </div>
        <div class="year-label">{{ year.year }}</div>
      </div>
    </div>

    <!-- Summary Stats -->
    <div class="stats-banner" v-click>
      <div class="stat">
        <span class="stat-number">17</span>
        <span class="stat-label">services</span>
      </div>
      <div class="stat-divider">•</div>
      <div class="stat">
        <span class="stat-number">3</span>
        <span class="stat-label">evolutions</span>
      </div>
      <div class="stat-divider">•</div>
      <div class="stat">
        <span class="stat-number">1</span>
        <span class="stat-label">retirement</span>
      </div>
    </div>

    <!-- Expandable Year Details -->
    <div class="year-details">
      <transition-group name="slide-fade" mode="out-in">
        <div
          v-for="year in years"
          :key="year.year"
          v-show="expandedYear === year.year"
          class="year-section"
        >
          <h3 class="year-title" :style="year.gradient">
            {{ year.year }}
          </h3>

          <div class="services-grid">
            <transition-group name="service-appear" appear>
              <div
                v-for="(service, idx) in year.services"
                :key="service.date + service.name"
                class="service-card"
                :style="{ transitionDelay: `${idx * 100}ms` }"
              >
                <div class="service-date">{{ formatDate(service.date) }}</div>
                <div class="service-name">
                  <span class="service-icon" v-if="service.icon">{{ service.icon }}</span>
                  {{ service.name }}
                </div>
                <div class="service-note" v-if="service.note">
                  {{ service.note }}
                </div>
              </div>
            </transition-group>
          </div>
        </div>
      </transition-group>
    </div>

    <!-- Final Message -->
    <transition name="fade">
      <div v-if="showConclusion" class="conclusion" v-click>
        <div class="conclusion-box">
          <div class="conclusion-text">
            This explosive growth and evolution drove the need for a robust, scalable framework
          </div>
          <div class="conclusion-cta">
            → postgres-lro was born 🚀
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'

interface Service {
  date: string
  name: string
  icon?: string
  note?: string
}

interface Year {
  year: number
  count: number
  height: number
  gradient: Record<string, string>
  services: Service[]
}

const expandedYear = ref<number | null>(null)

const years: Year[] = [
  {
    year: 2022,
    count: 2,
    height: 60,
    gradient: { background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
    services: [
      { date: '2022-07-21', name: 'tooth-modeling-lro' },
      { date: '2022-09-28', name: 'cbctai-panoramic-curve-proposal-lro' }
    ]
  },
  {
    year: 2023,
    count: 2,
    height: 60,
    gradient: { background: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)' },
    services: [
      {
        date: '2023-04-19',
        name: 'di-orientation',
        icon: '⚠️',
        note: 'Removed Dec 9, 2025 → replaced by ai-scan-orientation-lro'
      },
      { date: '2023-06-27', name: 'margin-line-detection-lro' }
    ]
  },
  {
    year: 2024,
    count: 2,
    height: 80,
    gradient: { background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' },
    services: [
      {
        date: '2024-11-04',
        name: 'ai-scan-orientation-lro',
        icon: '🔄',
        note: 'Replaced di-orientation'
      },
      {
        date: '2024-12-02',
        name: 'cbct-segmentation-lro',
        icon: '↗️',
        note: 'Evolved to cbct-anatomy-segmentation (Feb 2, 2026)'
      }
    ]
  },
  {
    year: 2025,
    count: 6,
    height: 180,
    gradient: { background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)' },
    services: [
      { date: '2025-08-21', name: 'di-comparison' },
      { date: '2025-09-11', name: 'di-segmentation-lro' },
      { date: '2025-09-30', name: 'parl-detection' },
      { date: '2025-10-09', name: 'parl' },
      { date: '2025-10-22', name: 'tooth-recognition' },
      { date: '2025-12-03', name: 'di-di-matching' }
    ]
  },
  {
    year: 2026,
    count: 4,
    height: 120,
    gradient: { background: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)' },
    services: [
      {
        date: '2026-02-02',
        name: 'cbct-anatomy-segmentation',
        icon: '🔄',
        note: 'Evolved from cbct-segmentation-lro'
      },
      { date: '2026-03-20', name: 'di-dx-matching-computation' },
      {
        date: '2026-04-10',
        name: 'cbct-panoramic-curve-proposal',
        icon: '🔄',
        note: 'Evolved from cbctai-panoramic-curve-proposal-lro'
      },
      { date: '2026-04-30', name: 'csg-lro' }
    ]
  }
]

const showConclusion = computed(() => {
  return expandedYear.value === 2026
})

function toggleYear(year: number) {
  if (expandedYear.value === year) {
    expandedYear.value = null
  } else {
    expandedYear.value = year
  }
}

function formatDate(dateStr: string) {
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

</script>

<style scoped>
.services-timeline {
  padding: 0.5rem;
  max-width: 900px;
  margin: 0 auto;
}

.timeline-overview {
  display: flex;
  gap: 0.5rem;
  justify-content: center;
  align-items: flex-end;
  margin: 1rem 0;
  height: 120px;
}

.year-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  transition: transform 0.2s;
}

.year-block:hover {
  transform: translateY(-3px);
}

.year-block.active .year-bar {
  box-shadow: 0 4px 16px rgba(0, 102, 255, 0.4);
  transform: scale(1.05);
}

.year-bar {
  width: 45px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: bold;
  font-size: 1rem;
  transition: all 0.3s;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.year-count {
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
}

.year-label {
  font-weight: 600;
  font-size: 0.65rem;
  color: #666;
}

.stats-banner {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  padding: 0.5rem 1rem;
  background: linear-gradient(135deg, #E3F2FD 0%, #F3E5F5 100%);
  border-radius: 6px;
  margin: 0.75rem 0;
  border: 1px solid #0066FF;
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-number {
  font-size: 1rem;
  font-weight: bold;
  color: #0066FF;
}

.stat-label {
  font-size: 0.55rem;
  color: #666;
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.stat-divider {
  font-size: 0.9rem;
  color: #999;
}

.year-details {
  margin-top: 1rem;
  min-height: 180px;
}

.year-section {
  margin-bottom: 1rem;
}

.year-title {
  padding: 0.4rem 1rem;
  border-radius: 6px;
  color: white;
  font-size: 0.9rem;
  margin-bottom: 0.5rem;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.services-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 0.5rem;
}

.service-card {
  background: white;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  padding: 0.5rem;
  transition: all 0.3s;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.service-card:hover {
  border-color: #0066FF;
  box-shadow: 0 2px 10px rgba(0, 102, 255, 0.2);
  transform: translateY(-2px);
}

.service-date {
  font-size: 0.55rem;
  color: #999;
  font-weight: 600;
  margin-bottom: 0.25rem;
}

.service-name {
  font-size: 0.65rem;
  font-weight: 600;
  color: #333;
  font-family: 'Courier New', monospace;
  margin-bottom: 0.25rem;
  display: flex;
  align-items: center;
  gap: 0.3rem;
}

.service-icon {
  font-size: 0.85rem;
}

.service-note {
  font-size: 0.55rem;
  color: #666;
  font-style: italic;
  line-height: 1.3;
  padding-top: 0.25rem;
  border-top: 1px solid #f0f0f0;
}

.conclusion {
  margin-top: 1rem;
}

.conclusion-box {
  text-align: center;
}

.conclusion-text {
  font-size: 0.7rem;
  color: #666;
  margin-bottom: 0.5rem;
  font-style: italic;
}

.conclusion-cta {
  display: inline-block;
  padding: 0.5rem 1rem;
  background: linear-gradient(135deg, #0066FF 0%, #764ba2 100%);
  color: white;
  border-radius: 6px;
  font-weight: bold;
  font-size: 0.75rem;
  box-shadow: 0 2px 10px rgba(0, 102, 255, 0.3);
  animation: pulse 2s ease-in-out infinite;
}

/* Animations */
.slide-fade-enter-active,
.slide-fade-leave-active {
  transition: all 0.4s ease;
}

.slide-fade-enter-from {
  opacity: 0;
  transform: translateY(-20px);
}

.slide-fade-leave-to {
  opacity: 0;
  transform: translateY(20px);
}

.service-appear-enter-active {
  transition: all 0.4s ease;
}

.service-appear-enter-from {
  opacity: 0;
  transform: scale(0.9) translateY(10px);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@keyframes pulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.05);
  }
}
</style>
