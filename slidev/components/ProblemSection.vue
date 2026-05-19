<template>
  <div class="problem-section">
    <h3 class="section-title">
      <span class="badge error-badge">PROBLEM</span>
      Traditional Synchronous Approach
    </h3>

    <!-- Visual Timeline -->
    <div class="timeline-visual">
      <div class="timeline-track">
        <div class="sync-request-pulse"></div>
        <div class="sync-blocking-bar"></div>
        <div class="timeout-explosion">✗</div>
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
        <div class="node-label">Client</div>
        <div class="node-status waiting">Waiting...</div>
      </div>

      <div class="arch-connection blocking">
        <div class="connection-arrow">→</div>
        <div class="connection-label">HTTP Request</div>
        <div class="connection-timer">30s... 45s... 60s...</div>
      </div>

      <div class="arch-node server-node blocking">
        <div class="node-label">Server</div>
        <div class="node-status">
          <div class="blocking-spinner"></div>
          <span>Thread Blocked</span>
        </div>
      </div>

      <div class="arch-connection error">
        <div class="connection-arrow">→</div>
      </div>

      <div class="arch-node error-node">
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
</template>

<script setup lang="ts">
const syncIssues = [
  {
    icon: '⧖',
    title: 'HTTP Timeouts',
    detail: 'Typical 30-60s limits kill long operations'
  },
  {
    icon: '○',
    title: 'No Progress Tracking',
    detail: 'Client has zero visibility into execution'
  },
  {
    icon: '⊗',
    title: 'Resource Blocking',
    detail: 'Server threads locked during entire computation'
  },
  {
    icon: '✗',
    title: 'No Fault Tolerance',
    detail: 'Worker crash = lost work, no retry'
  },
  {
    icon: '↑',
    title: 'Vertical Scaling Only',
    detail: 'Must buy bigger machines, not add workers'
  }
]
</script>

<style scoped>
.problem-section {
  padding: 0.6em;
  border-radius: 10px;
  border: 2px solid #ff4b4b;
  background: linear-gradient(135deg, #fff5f5 0%, #ffe8e8 100%);
  font-size: 0.95em;
}

.section-title {
  font-size: 0.9em;
  font-weight: bold;
  margin-bottom: 0.8em;
  display: flex;
  align-items: center;
  gap: 0.4em;
  color: #d32f2f;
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

/* Timeline Visual */
.timeline-visual {
  margin: 0.6em 0;
}

.timeline-track {
  height: 45px;
  background: white;
  border-radius: 8px;
  position: relative;
  overflow: hidden;
  border: 2px solid #e0e0e0;
  display: flex;
  align-items: center;
}

.sync-request-pulse {
  position: absolute;
  left: 5%;
  width: 16px;
  height: 16px;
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
  font-size: 1.5em;
  animation: explode 2s ease-in-out infinite;
}

.timeline-labels {
  display: flex;
  justify-content: space-between;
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
  gap: 0.7em;
  margin: 0.8em 0;
  flex-wrap: wrap;
  font-size: 0.8em;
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

.server-node {
  border-color: #ff6b6b;
}

.server-node.blocking {
  animation: blockingPulse 2s ease-in-out infinite;
}

.error-node {
  border-color: #ff4b4b;
  background: #fff5f5;
}

.node-icon {
  font-size: 1.8em;
  margin-bottom: 0.2em;
}

.node-label {
  font-weight: bold;
  font-size: 0.9em;
  margin-bottom: 0.2em;
}

.node-status {
  font-size: 0.7em;
  margin-top: 0.25em;
  color: #666;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25em;
}

.node-status.waiting {
  color: #ff6b6b;
  font-weight: bold;
}

.blocking-spinner {
  width: 18px;
  height: 18px;
  border: 2px solid rgba(255, 107, 107, 0.3);
  border-top-color: #ff4b4b;
  border-radius: 50%;
  animation: spin 1s linear infinite;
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

.arch-connection.error .connection-arrow {
  color: #ff4b4b;
  font-size: 1.6em;
}

/* Issue Cards */
.issues-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.6em;
  margin: 0.7em 0;
}

.issue-card {
  display: flex;
  gap: 0.6em;
  padding: 0.6em;
  border-radius: 6px;
  background: white;
  border-left: 3px solid #ff4b4b;
  font-size: 0.75em;
}

.issue-icon {
  font-size: 1.5em;
  flex-shrink: 0;
}

.issue-content {
  flex: 1;
}

.issue-title {
  font-weight: bold;
  margin-bottom: 0.15em;
  font-size: 0.9em;
  color: #d32f2f;
}

.issue-detail {
  font-size: 0.8em;
  color: #666;
  line-height: 1.25;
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

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
