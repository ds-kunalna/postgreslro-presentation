<template>
  <div class="architecture-overview">
    <div class="arch-flow">
      <!-- Client -->
      <div class="arch-node client">
        <div class="node-icon">👤</div>
        <div class="node-label">Client</div>
      </div>

      <div class="connection">
        <div class="arrow">→</div>
        <div class="protocol">HTTP/gRPC</div>
      </div>

      <!-- LRO Service -->
      <div class="arch-node lro-service">
        <div class="node-hexagon">
          <div class="node-label">LRO Service</div>
          <div class="node-tech">gRPC</div>
        </div>
        <div class="database-badge">
          <img src="https://www.postgresql.org/media/img/about/press/elephant.png" alt="PostgreSQL" class="postgres-logo">
          <div class="db-label">PostgreSQL</div>
        </div>
      </div>

      <div class="connection">
        <div class="arrow bidirectional">⇄</div>
        <div class="protocol">gRPC</div>
      </div>

      <!-- Worker Service -->
      <div class="arch-node worker-service">
        <div class="node-hexagon green">
          <div class="node-label">Worker Service</div>
          <div class="node-tech">gRPC</div>
        </div>
        <div class="shared-db-note">
          ↑ shares same DB
        </div>
      </div>
    </div>

    <p class="description">
      Asynchronous task processing using PostgreSQL as a work queue
    </p>
  </div>
</template>

<style scoped>
.architecture-overview {
  margin: 30px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.arch-flow {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 35px;
  flex-wrap: wrap;
}

.arch-node {
  text-align: center;
  animation: fadeInScale 0.6s ease-out forwards;
}

.arch-node.client .node-icon {
  font-size: 1.8em;
  margin-bottom: 8px;
}

.arch-node.client {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 20px 28px;
  border-radius: 12px;
  box-shadow: 0 4px 15px rgba(0,0,0,0.2);
  min-width: 100px;
}

.node-label {
  font-weight: bold;
  font-size: 0.95em;
}

.connection {
  text-align: center;
}

.arrow {
  font-size: 1.8em;
  color: #666;
}

.arrow.bidirectional {
  animation: arrowPulse 2s ease-in-out infinite;
}

.protocol {
  font-size: 0.65em;
  color: #666;
  margin-top: 3px;
}

.node-hexagon {
  clip-path: polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%);
  background: linear-gradient(135deg, #0066FF 0%, #004BB5 100%);
  color: white;
  padding: 28px 38px;
  box-shadow: 0 4px 15px rgba(0,102,255,0.3);
  min-width: 150px;
}

.node-hexagon.green {
  background: linear-gradient(135deg, #28a745 0%, #1e7e34 100%);
  box-shadow: 0 4px 15px rgba(40,167,69,0.3);
}

.node-tech {
  font-size: 0.7em;
  opacity: 0.9;
  margin-top: 4px;
  background: rgba(255,255,255,0.2);
  padding: 2px 7px;
  border-radius: 4px;
  display: inline-block;
}

.database-badge {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.postgres-logo {
  height: 42px;
  width: auto;
  background: white;
  padding: 8px;
  border-radius: 8px;
  box-shadow: 0 2px 6px rgba(0,0,0,0.1);
}

.db-label {
  font-size: 0.7em;
  color: #336791;
  font-weight: bold;
  margin-top: 4px;
}

.shared-db-note {
  margin-top: 12px;
  font-size: 0.75em;
  color: #666;
  font-style: italic;
}

.description {
  text-align: center;
  margin-top: 35px;
  font-size: 1em;
  color: #666;
}

@keyframes fadeInScale {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
  to {
    opacity: 1;
    transform: scale(1);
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
