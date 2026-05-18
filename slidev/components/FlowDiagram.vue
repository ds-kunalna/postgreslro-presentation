<template>
  <div class="flow-diagram">
    <template v-for="(step, i) in steps" :key="i">
      <div v-click class="flow-node" :class="step.type || ''">
        {{ step.label }}
      </div>
      <div v-if="i < steps.length - 1" v-click class="flow-arrow">
        →
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
interface FlowStep {
  label: string
  type?: 'client' | 'queue' | 'worker' | 'complete' | 'error'
}

defineProps<{
  steps: FlowStep[]
}>()
</script>

<style scoped>
.flow-diagram {
  display: flex;
  align-items: center;
  justify-content: space-around;
  gap: 12px;
  flex-wrap: wrap;
  margin: 1em 0;
}

.flow-node {
  background: var(--ds-blue);
  color: white;
  padding: 12px 20px;
  border-radius: 8px;
  box-shadow: 0 4px 15px rgba(0, 102, 255, 0.3);
  font-weight: bold;
  text-align: center;
  min-width: 110px;
  font-size: 0.9em;
}

.flow-node.client {
  background: linear-gradient(135deg, #7B5FFF 0%, #9D7FFF 100%);
}

.flow-node.queue {
  background: linear-gradient(135deg, #0066FF 0%, #4B9DFF 100%);
}

.flow-node.worker {
  background: linear-gradient(135deg, #00B388 0%, #00D9A0 100%);
}

.flow-node.complete {
  background: linear-gradient(135deg, #00B388 0%, #7FE8C3 100%);
}

.flow-node.error {
  background: linear-gradient(135deg, #FF4B4B 0%, #FF6B6B 100%);
}

.flow-arrow {
  font-size: 2em;
  color: var(--ds-blue);
  display: inline-block;
}
</style>
