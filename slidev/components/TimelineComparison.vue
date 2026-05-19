<template>
  <div class="timeline-comparison">
    <div class="comparison-section">
      <h3 class="error-title">🔴 Traditional Synchronous Approach ❌</h3>
      <div class="timeline-container">
        <div class="timeline-row">
          <div class="timeline-label">Synchronous:</div>
          <div class="timeline-bar blocking"></div>
          <span class="timeout-icon">⚠️</span>
        </div>
        <div class="timeline-annotations">
          <span>← Request sent</span>
          <span>Client waiting... waiting... waiting...</span>
          <span>TIMEOUT! →</span>
        </div>
      </div>

      <div class="flow-diagram" style="margin-top: 20px;">
        <div class="flow-node client">Client</div>
        <div class="flow-arrow">→</div>
        <div class="flow-node error">
          Service<br/><small>Blocked...</small>
          <div class="spinner"></div>
        </div>
        <div class="flow-arrow error-arrow">⚠️</div>
        <div class="flow-node error">Timeout<br/>Error</div>
      </div>

      <h4>Key Issues:</h4>
      <ul class="issues-list">
        <li v-for="(issue, i) in syncIssues" :key="i" v-click class="error-item">
          ❌ {{ issue }}
        </li>
      </ul>
    </div>

    <div class="divider"></div>

    <div class="comparison-section">
      <h3 class="success-title">🟢 Postgres LRO Approach ✅</h3>
      <div class="timeline-container">
        <div class="timeline-row">
          <div class="timeline-label">Asynchronous:</div>
          <div class="timeline-bar async">
            <div class="timeline-segment instant">Instant</div>
            <div class="timeline-segment queue">Queued</div>
            <div class="timeline-segment processing">Worker Processing</div>
            <div class="timeline-segment complete">✓ Done</div>
          </div>
        </div>
        <div class="timeline-annotations">
          <span>↑ Returns immediately</span>
          <span>↑ Client can poll</span>
          <span>↑ Processing happens async</span>
          <span>↑ Result ready</span>
        </div>
      </div>

      <h4>Benefits:</h4>
      <ul class="benefits-list">
        <li v-for="(benefit, i) in asyncBenefits" :key="i" v-click class="success-item">
          ✅ {{ benefit }}
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
const syncIssues = [
  'HTTP timeouts (30-60 seconds typical)',
  'No way to check progress',
  'Server resources blocked during processing',
  'No retry mechanism if worker crashes',
  'Vertical scaling only (bigger machines)'
]

const asyncBenefits = [
  'Instant response with operation handle',
  'Client can poll for status',
  'Horizontal scaling (add workers)',
  'Automatic retry on failure',
  'Complete operation history'
]
</script>

<style scoped>
.timeline-comparison {
  display: flex;
  flex-direction: column;
  gap: 40px;
  margin: 2em 0;
}

.comparison-section {
  padding: 20px;
  border-radius: 12px;
}

.error-title {
  color: #FF4B4B;
  margin-bottom: 20px;
}

.success-title {
  color: #00B388;
  margin-bottom: 20px;
}

.timeline-container {
  margin: 20px 0;
}

.timeline-row {
  display: flex;
  align-items: center;
  gap: 15px;
}

.timeline-label {
  min-width: 150px;
  font-weight: bold;
  font-size: 0.9em;
}

.timeline-bar {
  flex: 1;
  height: 40px;
  border-radius: 8px;
  position: relative;
  overflow: hidden;
}

.timeline-bar.blocking {
  background: linear-gradient(90deg, #FF4B4B 0%, #FF6B6B 100%);
  animation: timelineBlocking 3s ease-in-out infinite;
}

.timeline-bar.async {
  background: linear-gradient(90deg, #00B388 0%, #00D9A0 100%);
  display: flex;
}

.timeline-segment {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 0.65em;
  font-weight: bold;
  border-right: 2px solid rgba(255,255,255,0.3);
  padding: 0 4px;
}

.timeline-segment.instant {
  width: 15%;
  background: rgba(0, 179, 136, 0.9);
  animation: timelineInstant 0.5s ease-out forwards;
}

.timeline-segment.queue {
  width: 20%;
  background: rgba(0, 102, 255, 0.8);
}

.timeline-segment.processing {
  width: 45%;
  background: rgba(123, 95, 255, 0.8);
  animation: timelineProcess 2s ease-in-out 0.5s forwards;
}

.timeline-segment.complete {
  width: 20%;
  background: rgba(0, 217, 160, 0.9);
  opacity: 0;
  animation: timelineComplete 0.5s ease-out 2.5s forwards;
}

.timeout-icon {
  font-size: 2em;
}

.timeline-annotations {
  margin: 10px 0 10px 150px;
  display: flex;
  gap: 30px;
  font-size: 0.75em;
  color: #666;
}

.flow-diagram {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}

.spinner {
  width: 30px;
  height: 30px;
  border: 3px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 10px auto 0;
}

.error-arrow {
  color: #FF4B4B !important;
}

.divider {
  height: 2px;
  background: linear-gradient(90deg, transparent 0%, #ccc 50%, transparent 100%);
  margin: 20px 0;
}

.issues-list,
.benefits-list {
  list-style: none;
  padding: 0;
  margin: 8px 0;
  font-size: 0.85em;
  line-height: 1.4;
}

.error-item {
  color: #FF4B4B;
  margin: 5px 0;
}

.success-item {
  color: #00B388;
  margin: 5px 0;
}

@keyframes timelineBlocking {
  0% {
    opacity: 0.5;
  }
  50% {
    opacity: 1;
    box-shadow: 0 0 20px rgba(255, 75, 75, 0.6);
  }
  100% {
    opacity: 0.9;
  }
}

@keyframes timelineInstant {
  from {
    width: 0;
    opacity: 0;
  }
  to {
    width: 15%;
    opacity: 1;
  }
}

@keyframes timelineProcess {
  0% {
    width: 0;
  }
  100% {
    width: 45%;
  }
}

@keyframes timelineComplete {
  from {
    opacity: 0;
    width: 0;
  }
  to {
    opacity: 1;
    width: 20%;
  }
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
