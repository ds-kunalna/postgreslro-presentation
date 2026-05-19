<template>
  <div class="feature-grid" :class="size ? `size-${size}` : 'size-small'">
    <div
      v-for="(feature, i) in features"
      :key="i"
      v-click
      class="feature-box"
    >
      <h4 :class="feature.style || ''">
        <span v-if="feature.icon">{{ feature.icon }} </span>{{ feature.title }}
      </h4>
      <ul v-if="feature.points" class="smaller">
        <li v-for="point in feature.points" :key="point">{{ point }}</li>
      </ul>
      <p v-if="feature.description" class="smaller">{{ feature.description }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Feature {
  title: string
  icon?: string
  description?: string
  points?: string[]
  style?: string
}

defineProps<{
  features: Feature[]
  size?: 'small' | 'medium' | 'large'
}>()
</script>

<style scoped>
.feature-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin: 0.1em 0;
}

.feature-grid.size-small {
  font-size: 0.65em;
}

.feature-grid.size-medium {
  font-size: 0.85em;
  gap: 12px;
}

.feature-grid.size-medium .feature-box {
  padding: 12px;
}

.feature-grid.size-large {
  font-size: 1em;
  gap: 16px;
}

.feature-grid.size-large .feature-box {
  padding: 16px;
}

.feature-box {
  background: #f8f9fa;
  padding: 8px;
  border-radius: 6px;
  border-left: 3px solid var(--ds-blue);
  display: flex;
  flex-direction: column;
}

.feature-box h4 {
  margin-bottom: 0.25em;
  color: var(--ds-blue);
  font-size: 1.05em;
  font-weight: 600;
}

.feature-box ul {
  margin-left: 0.9em;
  font-size: 0.93em;
  line-height: 1.35;
  margin-top: 0;
  margin-bottom: 0;
  flex-grow: 1;
}

.feature-box li {
  margin-bottom: 0.2em;
}

.feature-box p {
  font-size: 0.93em;
  margin-top: 0.25em;
  line-height: 1.4;
}

.smaller {
  font-size: 0.88em;
}
</style>
