<template>
  <div class="timeline-comparison">
    <!-- PROBLEM: Synchronous Approach -->
    <div class="comparison-section problem-section">
      <h3 class="section-title error-title">
        <span class="badge error-badge">PROBLEM</span>
        Traditional Synchronous Approach
      </h3>

      <!-- Visual Timeline -->
      <div class="timeline-visual">
        <div class="timeline-track">
          <div class="sync-request-pulse"></div>
          <div class="sync-blocking-bar"></div>
          <div class="timeout-explosion">💥</div>
        </div>
        <div class="timeline-labels">
          <span class="label-start">Request sent</span>
          <span class="label-middle">Connection blocked...</span>
          <span class="label-end">TIMEOUT!</span>
        </div>
      </div>

      <!-- Architecture Flow -->
      <div class="arch-flow">
        <div class="arch-node client-node">
          <div class="node-icon">👤</div>
          <div class="node-label">Client</div>
          <div class="node-status waiting">Waiting...</div>
        </div>

        <div class="arch-connection blocking">
          <div class="connection-arrow">→</div>
          <div class="connection-label">HTTP Request</div>
          <div class="connection-timer">30s... 45s... 60s...</div>
        </div>

        <div class="arch-node server-node blocking">
          <div class="node-icon">🖥️</div>
          <div class="node-label">Server</div>
          <div class="node-status">
            <div class="blocking-spinner"></div>
            <span>Thread Blocked</span>
          </div>
        </div>

        <div class="arch-connection error">
          <div class="connection-arrow">⚠️</div>
        </div>

        <div class="arch-node error-node">
          <div class="node-icon">❌</div>
          <div class="node-label">Timeout Error</div>
        </div>
      </div>

      <!-- Key Issues -->
      <div class="issues-grid">
        <div v-for="(issue, i) in syncIssues" :key="i" v-click class="issue-card">
          <span class="issue-icon">{{ issue.icon }}</span>
          <div class="issue-content">
            <div class="issue-title">{{ issue.title }}</div>
            <div class="issue-detail">{{ issue.detail }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- SOLUTION: Async LRO Approach -->
    <div class="comparison-section solution-section">
      <h3 class="section-title success-title">
        <span class="badge success-badge">SOLUTION</span>
        Postgres LRO: Async Work Queue Pattern
      </h3>

      <!-- Visual Timeline -->
      <div class="timeline-visual">
        <div class="timeline-track async">
          <div class="async-phase instant">
            <div class="phase-content">Enqueue</div>
            <div class="phase-time">~10ms</div>
          </div>
          <div class="async-phase queued">
            <div class="phase-content">Queued</div>
            <div class="phase-icon">📥</div>
          </div>
          <div class="async-phase claimed">
            <div class="phase-content">Claimed</div>
            <div class="phase-icon">🔒</div>
          </div>
          <div class="async-phase processing">
            <div class="phase-content">Processing</div>
            <div class="phase-progress"></div>
          </div>
          <div class="async-phase done">
            <div class="phase-content">Done</div>
            <div class="phase-icon">✓</div>
          </div>
        </div>
        <div class="timeline-labels async">
          <span>Client freed immediately</span>
          <span>Worker picks up</span>
          <span>Result persisted</span>
        </div>
      </div>

      <!-- Architecture Flow -->
      <div class="arch-flow async-flow">
        <div class="arch-node client-node">
          <div class="node-icon">👤</div>
          <div class="node-label">Client</div>
          <div class="node-status success">Got UUID!</div>
        </div>

        <div class="arch-connection instant">
          <div class="connection-arrow">→</div>
          <div class="connection-label">Enqueue</div>
          <div class="connection-timer">~10ms</div>
        </div>

        <div class="arch-node db-node">
          <div class="node-icon">🗄️</div>
          <div class="node-label">PostgreSQL</div>
          <div class="node-detail">workitems_active</div>
        </div>

        <div class="arch-connection polling">
          <div class="connection-arrow">⟳</div>
          <div class="connection-label">Long Poll + Claim</div>
        </div>

        <div class="arch-node worker-node">
          <div class="node-icon">⚙️</div>
          <div class="node-label">Worker Pool</div>
          <div class="node-detail">Horizontal scaling</div>
        </div>

        <div class="arch-connection complete">
          <div class="connection-arrow">✓</div>
          <div class="connection-label">Release to inactive</div>
        </div>

        <div class="arch-node result-node">
          <div class="node-icon">📊</div>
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
  </div>
</template>

<script setup lang="ts">
const syncIssues = [
  {
    icon: '⏱️',
    title: 'HTTP Timeouts',
    detail: 'Typical 30-60s limits kill long operations'
  },
  {
    icon: '🚫',
    title: 'No Progress Tracking',
    detail: 'Client has zero visibility into execution'
  },
  {
    icon: '🔒',
    title: 'Resource Blocking',
    detail: 'Server threads locked during entire computation'
  },
  {
    icon: '💔',
    title: 'No Fault Tolerance',
    detail: 'Worker crash = lost work, no retry'
  },
  {
    icon: '📈',
    title: 'Vertical Scaling Only',
    detail: 'Must buy bigger machines, not add workers'
  }
]

const asyncBenefits = [
  {
    icon: '⚡',
    title: 'Instant Response',
    detail: 'Client gets UUID in ~10ms, never blocks'
  },
  {
    icon: '🔍',
    title: 'Full Observability',
    detail: 'Poll status, track progress, query history'
  },
  {
    icon: '↔️',
    title: 'Horizontal Scaling',
    detail: 'Add workers on demand, PostgreSQL handles coordination'
  },
  {
    icon: '🔄',
    title: 'Automatic Retry',
    detail: 'Claims expire, work requeued on failure'
  },
  {
    icon: '📦',
    title: 'Two-Table Pattern',
    detail: 'Active table stays small and fast, inactive archives history'
  },
  {
    icon: '🎯',
    title: 'Atomic Operations',
    detail: 'FOR UPDATE SKIP LOCKED prevents duplicate processing'
  }
]
</script>

<style scoped>
.timeline-comparison {
  display: flex;
  flex-direction: column;
  gap: 1.2em;
  margin: 0.5em 0;
  font-size: 0.85em;
}

.comparison-section {
  padding: 0.8em;
  border-radius: 8px;
  border: 2px solid;
}

.problem-section {
  background: linear-gradient(135deg, #fff5f5 0%, #ffe8e8 100%);
  border-color: #ff4b4b;
}

.solution-section {
  background: linear-gradient(135deg, #f0fdf9 0%, #e6f7f1 100%);
  border-color: #00b388;
}

.section-title {
  font-size: 1em;
  font-weight: bold;
  margin-bottom: 0.6em;
  display: flex;
  align-items: center;
  gap: 0.5em;
}

.error-title {
  color: #d32f2f;
}

.success-title {
  color: #00875a;
}

.badge {
  font-size: 0.6em;
  padding: 0.3em 0.6em;
  border-radius: 4px;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.error-badge {
  background: #ff4b4b;
  color: white;
}

.success-badge {
  background: #00b388;
  color: white;
}

/* Timeline Visual */
.timeline-visual {
  margin: 0.6em 0;
}

.timeline-track {
  height: 40px;
  background: white;
  border-radius: 6px;
  position: relative;
  overflow: hidden;
  border: 2px solid #e0e0e0;
  display: flex;
  align-items: center;
}

/* Sync Timeline */
.sync-request-pulse {
  position: absolute;
  left: 5%;
  width: 20px;
  height: 20px;
  background: #ff4b4b;
  border-radius: 50%;
  animation: pulse 2s ease-in-out infinite;
}

.sync-blocking-bar {
  position: absolute;
  left: 5%;
  width: 85%;
  height: 100%;
  background: repeating-linear-gradient(
    90deg,
    #ff6b6b,
    #ff6b6b 10px,
    #ff8787 10px,
    #ff8787 20px
  );
  animation: blockingShift 2s linear infinite;
}

.timeout-explosion {
  position: absolute;
  right: 5%;
  font-size: 1.6em;
  animation: explode 2s ease-in-out infinite;
}

/* Async Timeline */
.timeline-track.async {
  display: flex;
  padding: 0;
  border-color: #00b388;
}

.async-phase {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-size: 0.5em;
  font-weight: bold;
  border-right: 2px solid rgba(255, 255, 255, 0.6);
  position: relative;
  overflow: hidden;
}

.async-phase.instant {
  width: 12%;
  background: #00b388;
  color: white;
  animation: phaseGrow 0.5s ease-out;
}

.async-phase.queued {
  width: 20%;
  background: #0066ff;
  color: white;
  animation: phaseGrow 0.5s ease-out 0.5s backwards;
}

.async-phase.claimed {
  width: 15%;
  background: #7b5fff;
  color: white;
  animation: phaseGrow 0.5s ease-out 1s backwards;
}

.async-phase.processing {
  width: 33%;
  background: #9f7aea;
  color: white;
  animation: phaseGrow 1s ease-out 1.5s backwards;
}

.async-phase.done {
  width: 20%;
  background: #00d9a0;
  color: white;
  animation: phaseGrow 0.5s ease-out 2.5s backwards;
}

.phase-content {
  font-size: 1.1em;
  margin-bottom: 0.2em;
}

.phase-icon {
  font-size: 1.3em;
}

.phase-time {
  font-size: 0.8em;
  opacity: 0.9;
}

.phase-progress {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 4px;
  background: rgba(255, 255, 255, 0.4);
  animation: progressBar 2s ease-in-out infinite;
}

.timeline-labels {
  display: flex;
  justify-content: space-between;
  margin-top: 0.5em;
  font-size: 0.65em;
  color: #666;
  gap: 1em;
}

.timeline-labels.async {
  justify-content: space-around;
}

/* Architecture Flow */
.arch-flow {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.6em;
  margin: 0.8em 0;
  flex-wrap: wrap;
  font-size: 0.7em;
}

.async-flow {
  gap: 0.4em;
}

.arch-node {
  padding: 0.6em;
  border-radius: 6px;
  background: white;
  border: 2px solid;
  min-width: 70px;
  text-align: center;
}

.client-node {
  border-color: #0066ff;
}

.server-node {
  border-color: #ff6b6b;
}

.server-node.blocking {
  animation: blockingPulse 2s ease-in-out infinite;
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

.error-node {
  border-color: #ff4b4b;
  background: #fff5f5;
}

.node-icon {
  font-size: 1.5em;
  margin-bottom: 0.1em;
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
  font-size: 0.7em;
  margin-top: 0.3em;
  color: #666;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.3em;
}

.node-status.waiting {
  color: #ff6b6b;
  font-weight: bold;
}

.node-status.success {
  color: #00b388;
  font-weight: bold;
}

.blocking-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid rgba(255, 107, 107, 0.3);
  border-top-color: #ff4b4b;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.arch-connection {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2em;
}

.connection-arrow {
  font-size: 1.3em;
}

.connection-label {
  font-size: 0.7em;
  color: #666;
}

.connection-timer {
  font-size: 0.65em;
  color: #999;
  font-family: monospace;
}

.arch-connection.blocking .connection-arrow {
  color: #ff4b4b;
  animation: arrowPulse 1s ease-in-out infinite;
}

.arch-connection.instant .connection-timer {
  color: #00b388;
  font-weight: bold;
}

.arch-connection.polling .connection-arrow {
  color: #7b5fff;
  animation: rotate 2s linear infinite;
}

.arch-connection.complete .connection-arrow {
  color: #00d9a0;
}

.arch-connection.error .connection-arrow {
  color: #ff4b4b;
  font-size: 1.6em;
}

/* Issue & Benefit Cards */
.issues-grid,
.benefits-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.5em;
  margin: 0.6em 0;
}

.issue-card,
.benefit-card {
  display: flex;
  gap: 0.5em;
  padding: 0.5em;
  border-radius: 5px;
  background: white;
  border-left: 3px solid;
  font-size: 0.7em;
}

.issue-card {
  border-color: #ff4b4b;
}

.benefit-card {
  border-color: #00b388;
}

.issue-icon,
.benefit-icon {
  font-size: 1.4em;
  flex-shrink: 0;
}

.issue-content,
.benefit-content {
  flex: 1;
}

.issue-title,
.benefit-title {
  font-weight: bold;
  margin-bottom: 0.2em;
  font-size: 0.95em;
}

.issue-title {
  color: #d32f2f;
}

.benefit-title {
  color: #00875a;
}

.issue-detail,
.benefit-detail {
  font-size: 0.85em;
  color: #666;
  line-height: 1.3;
}

/* Animations */
@keyframes pulse {
  0%, 100% {
    transform: scale(1);
    opacity: 1;
  }
  50% {
    transform: scale(1.5);
    opacity: 0.5;
  }
}

@keyframes blockingShift {
  0% {
    background-position: 0 0;
  }
  100% {
    background-position: 40px 0;
  }
}

@keyframes explode {
  0%, 80%, 100% {
    transform: scale(1);
    opacity: 1;
  }
  90% {
    transform: scale(1.3);
    opacity: 0.7;
  }
}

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

@keyframes blockingPulse {
  0%, 100% {
    box-shadow: 0 0 0 rgba(255, 107, 107, 0);
  }
  50% {
    box-shadow: 0 0 20px rgba(255, 107, 107, 0.6);
  }
}

@keyframes arrowPulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.3;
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

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
