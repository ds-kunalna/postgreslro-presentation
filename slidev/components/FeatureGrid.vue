<template>
  <div class="feature-grid">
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
}>()
</script>

<style scoped>
.feature-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin: 0.3em 0;
  font-size: 0.68em;
}

.feature-box {
  background: #f8f9fa;
  padding: 10px;
  border-radius: 8px;
  border-left: 4px solid var(--ds-blue);
}

.feature-box h4 {
  margin-bottom: 0.3em;
  color: var(--ds-blue);
  font-size: 1em;
}

.feature-box ul {
  margin-left: 1em;
  font-size: 0.9em;
  line-height: 1.2;
  margin-top: 0;
  margin-bottom: 0;
}

.feature-box li {
  margin-bottom: 0.05em;
}

.feature-box p {
  font-size: 0.9em;
  margin-top: 0.3em;
}

.smaller {
  font-size: 0.85em;
}
</style>
