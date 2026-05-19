<template>
  <div class="solution-section">
    <h3 class="section-title">
      <span class="badge success-badge">SOLUTION</span>
      Postgres LRO: Async Work Queue Pattern
    </h3>

    <!-- Visual Timeline -->
    <div class="timeline-visual">
      <div class="timeline-track async">
        <div class="async-phase instant">
          <div class="phase-content">Enqueue</div>
        </div>
        <div class="async-phase queued">
          <div class="phase-content">Queued</div>
        </div>
        <div class="async-phase claimed">
          <div class="phase-content">Claimed</div>
        </div>
        <div class="async-phase processing">
          <div class="phase-content">Processing</div>
          <div class="phase-progress"></div>
        </div>
        <div class="async-phase-split">
          <div class="outcome success">
            <div class="outcome-icon">✓</div>
            <div class="outcome-label">Done</div>
          </div>
          <div class="outcome-divider">or</div>
          <div class="outcome error">
            <div class="outcome-icon">✗</div>
            <div class="outcome-label">Failed</div>
          </div>
        </div>
      </div>
      <div class="timeline-labels async">
        <span>Client freed immediately</span>
        <span>Worker picks up</span>
        <span>Result persisted to inactive</span>
      </div>
    </div>

    <!-- Architecture Flow -->
    <div class="arch-flow async-flow">
      <div class="arch-node client-node">
        <div class="node-label">Client</div>
        <div class="node-status success">Got UUID!</div>
      </div>

      <div class="arch-connection instant">
        <div class="connection-arrow">→</div>
        <div class="connection-label">Enqueue</div>
      </div>

      <div class="arch-node db-node">
        <div class="node-label">PostgreSQL</div>
        <div class="node-detail">workitems_active</div>
      </div>

      <div class="arch-connection polling">
        <div class="connection-arrow">⟳</div>
        <div class="connection-label">Long Poll + Claim</div>
      </div>

      <div class="arch-node worker-node">
        <div class="node-label">Worker Pool</div>
        <div class="node-detail">Horizontal scaling</div>
      </div>

      <div class="arch-connection complete">
        <div class="connection-arrow">→</div>
        <div class="connection-label">Release to inactive</div>
        <div class="connection-detail">(✓ done or ✗ failed)</div>
      </div>

      <div class="arch-node result-node">
        <div class="node-label">Result</div>
        <div class="node-detail">workitems_inactive</div>
      </div>
    </div>

    <!-- Benefits -->
    <div class="benefits-grid">
      <div v-for="(benefit, i) in asyncBenefits" :key="i" v-click class="benefit-card">
        <span class="benefit-icon">{{ benefit.icon }}</span>
        <div class="benefit-content">
          <div class="benefit-title">{{ benefit.title }}</div>
          <div class="benefit-detail">{{ benefit.detail }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const asyncBenefits = [
  {
    icon: '→',
    title: 'Instant Response',
    detail: 'Client gets UUID immediately, never blocks'
  },
  {
    icon: '•',
    title: 'Full Observability',
    detail: 'Poll status, query response'
  },
  {
    icon: '↔',
    title: 'Horizontal Scaling',
    detail: 'Add workers on demand, PostgreSQL handles coordination'
  },
  {
    icon: '↻',
    title: 'Automatic Retry',
    detail: 'Claims expire, work requeued on failure'
  },
  {
    icon: '□',
    title: 'Two-Table Pattern',
    detail: 'Active table stays small and fast, inactive preserves history'
  },
  {
    icon: '◆',
    title: 'Atomic Operations',
    detail: 'Prevents duplicate processing'
  }
]
</script>

<style scoped>
.solution-section {
  padding: 0.9em;
  border-radius: 10px;
  border: 2px solid #00b388;
  background: linear-gradient(135deg, #f0fdf9 0%, #e6f7f1 100%);
  font-size: 0.98em;
}

.section-title {
  font-size: 0.9em;
  font-weight: bold;
  margin-bottom: 0.9em;
  display: flex;
  align-items: center;
  gap: 0.4em;
  color: #00875a;
}

.badge {
  font-size: 0.6em;
  padding: 0.3em 0.6em;
  border-radius: 4px;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.success-badge {
  background: #00b388;
  color: white;
}

/* Timeline Visual */
.timeline-visual {
  margin: 0.75em 0;
}

.timeline-track {
  height: 45px;
  background: white;
  border-radius: 8px;
  position: relative;
  overflow: hidden;
  border: 2px solid #00b388;
  display: flex;
  padding: 0;
}

.async-phase {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-size: 0.55em;
  font-weight: bold;
  border-right: 2px solid rgba(255, 255, 255, 0.6);
  position: relative;
  overflow: hidden;
}

.async-phase.instant {
  width: 10%;
  background: #00b388;
  color: white;
  animation: phaseGrow 0.5s ease-out;
}

.async-phase.queued {
  width: 18%;
  background: #0066ff;
  color: white;
  animation: phaseGrow 0.5s ease-out 0.5s backwards;
}

.async-phase.claimed {
  width: 14%;
  background: #7b5fff;
  color: white;
  animation: phaseGrow 0.5s ease-out 1s backwards;
}

.async-phase.processing {
  width: 30%;
  background: #9f7aea;
  color: white;
  animation: phaseGrow 1s ease-out 1.5s backwards;
}

.async-phase-split {
  width: 28%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.1em;
  padding: 0.2em 0.15em;
  animation: phaseGrow 0.5s ease-out 2.5s backwards;
  background: #f0f0f0;
  overflow: visible;
}

.outcome {
  display: flex;
  align-items: center;
  gap: 0.3em;
  padding: 0.2em 0.4em;
  border-radius: 4px;
  font-size: 0.5em;
  font-weight: bold;
  width: 100%;
  justify-content: center;
}

.outcome.success {
  background: #00d9a0;
  color: white;
}

.outcome.error {
  background: #ff6b6b;
  color: white;
}

.outcome-icon {
  font-size: 1em;
  flex-shrink: 0;
}

.outcome-label {
  font-size: 1em;
  white-space: nowrap;
}

.outcome-divider {
  font-size: 0.4em;
  color: #666;
  font-weight: normal;
  font-style: italic;
  padding: 0;
  margin: 0;
}

.phase-content {
  font-size: 1.15em;
  margin-bottom: 0.2em;
}

.phase-icon {
  font-size: 1.4em;
}

.phase-time {
  font-size: 0.85em;
  opacity: 0.9;
}

.phase-progress {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 3px;
  background: rgba(255, 255, 255, 0.4);
  animation: progressBar 2s ease-in-out infinite;
}

.timeline-labels {
  display: flex;
  justify-content: space-around;
  margin-top: 0.4em;
  font-size: 0.7em;
  color: #666;
  gap: 0.8em;
}

/* Architecture Flow */
.arch-flow {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5em;
  margin: 0.8em 0;
  flex-wrap: wrap;
  font-size: 0.75em;
}

.arch-node {
  padding: 0.7em;
  border-radius: 8px;
  background: white;
  border: 2px solid;
  min-width: 80px;
  text-align: center;
}

.client-node {
  border-color: #0066ff;
}

.db-node {
  border-color: #00b388;
}

.worker-node {
  border-color: #7b5fff;
}

.result-node {
  border-color: #00d9a0;
}

.node-icon {
  font-size: 1.7em;
  margin-bottom: 0.2em;
}

.node-label {
  font-weight: bold;
  font-size: 0.85em;
  margin-bottom: 0.2em;
}

.node-detail {
  font-size: 0.7em;
  color: #666;
  font-family: monospace;
}

.node-status {
  font-size: 0.65em;
  margin-top: 0.25em;
  font-weight: bold;
}

.node-status.success {
  color: #00b388;
}

.arch-connection {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15em;
}

.connection-arrow {
  font-size: 1.3em;
}

.connection-label {
  font-size: 0.65em;
  color: #666;
}

.connection-detail {
  font-size: 0.55em;
  color: #999;
  font-style: italic;
}

.connection-timer {
  font-size: 0.6em;
  color: #00b388;
  font-family: monospace;
  font-weight: bold;
}

.arch-connection.polling .connection-arrow {
  color: #7b5fff;
  animation: rotate 2s linear infinite;
}

.arch-connection.complete .connection-arrow {
  color: #00d9a0;
}

/* Benefit Cards */
.benefits-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.6em;
  margin: 0.7em 0;
}

.benefit-card {
  display: flex;
  gap: 0.6em;
  padding: 0.6em;
  border-radius: 6px;
  background: white;
  border-left: 3px solid #00b388;
  font-size: 0.75em;
}

.benefit-icon {
  font-size: 1.5em;
  flex-shrink: 0;
}

.benefit-content {
  flex: 1;
}

.benefit-title {
  font-weight: bold;
  margin-bottom: 0.15em;
  font-size: 0.9em;
  color: #00875a;
}

.benefit-detail {
  font-size: 0.8em;
  color: #666;
  line-height: 1.25;
}

/* Animations */
@keyframes phaseGrow {
  from {
    transform: scaleX(0);
    opacity: 0;
  }
  to {
    transform: scaleX(1);
    opacity: 1;
  }
}

@keyframes progressBar {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(100%);
  }
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
