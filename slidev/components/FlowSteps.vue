<template>
  <div class="flow-steps-demo">
    <div class="step-selector">
      <button
        v-for="i in 4"
        :key="i"
        @click="currentStep = i"
        :class="{ active: currentStep === i }"
        class="step-button"
      >
        Step {{ i }}
      </button>
    </div>

    <transition name="fade" mode="out-in">
      <div :key="currentStep" class="step-content">
        <!-- Step 1: Client Request & Enqueue -->
        <div v-if="currentStep === 1" class="step">
          <h3 class="step-title success">Client Request & Enqueue</h3>

          <div class="flow-visualization">
            <div class="node client">
              <div class="icon">👤</div>
              <div class="label">Client</div>
            </div>

            <div class="connection">
              <div class="arrow">→</div>
              <div class="method">Compute()</div>
            </div>

            <div class="node lro">
              <div class="hexagon">
                <div class="label">LRO Service</div>
                <div class="tech">gRPC</div>
              </div>
              <div class="db-icon">
                <img src="https://www.postgresql.org/media/img/about/press/elephant.png" alt="PostgreSQL">
                <div>PostgreSQL</div>
              </div>
            </div>
          </div>

          <div class="what-happens">
            <h4>What happens:</h4>
            <ul>
              <li><strong>Check cache:</strong> Look for existing operation by <code>cache_key</code></li>
              <li><strong>If found:</strong> Return existing operation ID immediately</li>
              <li><strong>If not found:</strong> Insert into <code>workitems_active</code> table
                <ul>
                  <li>status: <code>queued</code></li>
                  <li>Generate unique UUID</li>
                  <li>Store input data & metadata</li>
                </ul>
              </li>
            </ul>
          </div>

          <p class="result success">✅ Client gets immediate response with operation ID</p>
        </div>

        <!-- Step 2: Worker Claims -->
        <div v-if="currentStep === 2" class="step">
          <h3 class="step-title success">Worker Claims Workitem</h3>

          <div class="flow-visualization">
            <div class="node lro">
              <div class="hexagon">
                <div class="label">LRO Service</div>
              </div>
              <div class="db-badge">PostgreSQL</div>
            </div>

            <div class="connection">
              <div class="arrow bidirectional">⇄</div>
              <div class="method">Claim()</div>
            </div>

            <div class="node worker">
              <div class="hexagon green">
                <div class="label">Worker Service</div>
              </div>
            </div>
          </div>

          <div class="what-happens">
            <h4>What happens:</h4>
            <ul>
              <li><strong>Worker polls:</strong> SELECT from <code>workitems_active WHERE status = 'queued'</code></li>
              <li><strong>Claim atomically:</strong> UPDATE sets:
                <ul>
                  <li>status: <code>running</code></li>
                  <li><code>claimed_at</code>: current timestamp</li>
                  <li><code>claimed_by</code>: worker ID</li>
                  <li><code>claim_expires_at</code>: current time + 60 seconds</li>
                </ul>
              </li>
              <li><strong>Version check:</strong> Only claim if worker version matches requirements</li>
            </ul>
          </div>

          <p class="result success">✅ Worker has exclusive lock on work item for 60 seconds</p>
        </div>

        <!-- Step 3: Processing with Claim Renewal -->
        <div v-if="currentStep === 3" class="step">
          <h3 class="step-title success">Processing with Claim Renewal</h3>

          <div class="flow-visualization">
            <div class="node worker processing">
              <div class="hexagon green">
                <div class="label">Worker Service</div>
                <div class="status">Processing...</div>
              </div>
              <div class="heartbeat-indicator">
                <div class="pulse"></div>
                <div>Heartbeat every 30s</div>
              </div>
            </div>
          </div>

          <div class="what-happens">
            <h4>What happens:</h4>
            <ul>
              <li><strong>Execute task:</strong> Worker calls compute handler with input data</li>
              <li><strong>Claim renewal:</strong> Background goroutine extends <code>claim_expires_at</code> every 30 seconds</li>
              <li><strong>Heartbeat:</strong> Keeps claim alive while processing</li>
              <li><strong>If worker crashes:</strong> Claim expires automatically, another worker can claim</li>
            </ul>
          </div>

          <p class="result success">✅ Work item stays locked while being processed</p>
        </div>

        <!-- Step 4: Release -->
        <div v-if="currentStep === 4" class="step">
          <h3 class="step-title success">Release & Complete</h3>

          <div class="flow-visualization">
            <div class="node worker">
              <div class="hexagon green">
                <div class="label">Worker Service</div>
              </div>
            </div>

            <div class="connection">
              <div class="arrow">→</div>
              <div class="method">Release()</div>
            </div>

            <div class="node lro">
              <div class="hexagon">
                <div class="label">LRO Service</div>
              </div>
              <div class="db-badge">PostgreSQL</div>
            </div>
          </div>

          <div class="what-happens">
            <h4>What happens:</h4>
            <ul>
              <li><strong>On success:</strong>
                <ul>
                  <li>Move from <code>workitems_active</code> → <code>workitems_inactive</code></li>
                  <li>Set status: <code>done</code></li>
                  <li>Store result data</li>
                </ul>
              </li>
              <li><strong>On failure:</strong>
                <ul>
                  <li>Set status: <code>failed</code></li>
                  <li>Store error details</li>
                  <li>Increment <code>claimed_count</code></li>
                </ul>
              </li>
              <li><strong>Cleanup:</strong> Clear claim fields, stop heartbeat</li>
            </ul>
          </div>

          <p class="result success">✅ Operation complete, client can retrieve result</p>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const currentStep = ref(1)
</script>

<style scoped>
.flow-steps-demo {
  margin: 2em 0;
}

.step-selector {
  display: flex;
  gap: 10px;
  justify-content: center;
  margin-bottom: 30px;
}

.step-button {
  padding: 10px 20px;
  border-radius: 6px;
  border: 2px solid var(--ds-blue);
  background: white;
  color: var(--ds-blue);
  font-weight: bold;
  cursor: pointer;
  transition: all 0.2s;
}

.step-button:hover {
  background: #E3F2FD;
}

.step-button.active {
  background: var(--ds-blue);
  color: white;
}

.step-content {
  min-height: 500px;
}

.step-title {
  color: var(--ds-green);
  text-align: center;
  margin-bottom: 20px;
}

.flow-visualization {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  margin: 30px 0;
  flex-wrap: wrap;
}

.node {
  text-align: center;
}

.node.client {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 20px 30px;
  border-radius: 12px;
  box-shadow: 0 4px 15px rgba(0,0,0,0.2);
}

.node .icon {
  font-size: 1.8em;
  margin-bottom: 5px;
}

.node .label {
  font-weight: bold;
}

.hexagon {
  clip-path: polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%);
  background: linear-gradient(135deg, #0066FF 0%, #004BB5 100%);
  color: white;
  padding: 25px 35px;
  box-shadow: 0 4px 15px rgba(0,102,255,0.3);
  min-width: 140px;
}

.hexagon.green {
  background: linear-gradient(135deg, #28a745 0%, #1e7e34 100%);
  box-shadow: 0 4px 15px rgba(40,167,69,0.3);
}

.tech {
  font-size: 0.6em;
  opacity: 0.9;
  margin-top: 4px;
  background: rgba(255,255,255,0.2);
  padding: 2px 6px;
  border-radius: 4px;
  display: inline-block;
}

.status {
  font-size: 0.7em;
  margin-top: 5px;
  animation: pulse 2s ease-in-out infinite;
}

.db-icon {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  font-size: 0.65em;
  color: #336791;
  font-weight: bold;
}

.db-icon img {
  height: 38px;
  background: white;
  padding: 6px;
  border-radius: 6px;
  box-shadow: 0 2px 6px rgba(0,0,0,0.1);
  margin-bottom: 4px;
}

.db-badge {
  margin-top: 10px;
  font-size: 0.7em;
  color: #336791;
  font-weight: bold;
}

.connection {
  text-align: center;
}

.arrow {
  font-size: 1.8em;
  color: var(--ds-blue);
}

.arrow.bidirectional {
  animation: arrowPulse 2s ease-in-out infinite;
}

.method {
  font-size: 0.65em;
  color: #666;
  margin-top: 3px;
}

.heartbeat-indicator {
  margin-top: 10px;
  text-align: center;
  font-size: 0.7em;
  color: var(--ds-green);
}

.pulse {
  width: 20px;
  height: 20px;
  background: var(--ds-green);
  border-radius: 50%;
  margin: 0 auto 5px;
  animation: heartbeatPulse 1.5s ease-in-out infinite;
}

.processing {
  animation: processingGlow 2s ease-in-out infinite;
}

.what-happens {
  background: #f8f9fa;
  padding: 12px 16px;
  border-radius: 8px;
  margin: 15px auto;
  max-width: 700px;
}

.what-happens h4 {
  margin-top: 0;
  margin-bottom: 8px;
  font-size: 0.85em;
}

.what-happens ul {
  font-size: 0.72em;
  line-height: 1.5;
  margin-bottom: 0;
}

.what-happens code {
  background: #e9ecef;
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 0.95em;
}

.result {
  text-align: center;
  font-size: 0.85em;
  margin-top: 15px;
  font-weight: bold;
}

.result.success {
  color: var(--ds-green);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.6;
  }
}

@keyframes heartbeatPulse {
  0%, 100% {
    transform: scale(1);
    box-shadow: 0 0 5px rgba(0, 179, 136, 0.3);
  }
  50% {
    transform: scale(1.3);
    box-shadow: 0 0 20px rgba(0, 179, 136, 0.8);
  }
}

@keyframes processingGlow {
  0%, 100% {
    box-shadow: 0 4px 15px rgba(40,167,69,0.3);
  }
  50% {
    box-shadow: 0 4px 30px rgba(40,167,69,0.7);
  }
}

@keyframes arrowPulse {
  0%, 100% {
    opacity: 0.6;
  }
  50% {
    opacity: 1;
    transform: scale(1.2);
  }
}
</style>
