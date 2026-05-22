---
layout: center
class: section-divider
---

# 7. Major Features

### Production-Ready Capabilities

---

## Feature Overview

| Feature | Business Value | Technical Implementation |
|---------|---------------|-------------------------|
| Work Item Management | Reliable task processing | Enqueue, claim, process, release |
| Status Tracking | Complete visibility | 7-state lifecycle |
| Worker Versioning | Safe gradual rollouts | Semantic versions + selection strategies |
| Graceful Shutdown | Zero lost work | Context propagation + claim renewal |
| Error Handling | Fault tolerance | Retry limits + exhaustion tracking |
| Heartbeats | Worker health monitoring | Claim renewal + readiness checks |
| Caching | Cost optimization | Request-level deduplication |

---

## Status Tracking: 7-State Lifecycle

<StateTransition />

<div class="mt-8">

**Available States:**
- **PENDING** → Initial state (queued)
- **IN_PROGRESS** → Worker processing (running)
- **COMPLETED** → Success ✓
- **FAILED** → Error ✗
- **CANCELED** → Explicit cancellation
- **EXPIRED** → Timeout ⏱
- **DELETED** → Soft delete

</div>

<div class="mt-6 p-4 bg-blue-50 rounded-lg text-sm">

**🔄 Automatic Transitions:** PENDING → IN_PROGRESS (worker claims) → COMPLETED/FAILED (task completes)

**⏰ Timeout Transitions:** If worker crashes, claim expires → IN_PROGRESS → EXPIRED

</div>

---

## Worker Versioning

**Business Value:** Safe deployment of new model versions without breaking existing operations

### Version Selection Strategies:

| Strategy | Use Case | Example |
|----------|----------|---------|
| `MOST_RECENT` | Default behavior | Use latest available |
| `AT_LEAST` | Require minimum version | v2.0.0+, accepts v2.1.5 |
| `AT_LEAST_EXACT_MAJOR` | Breaking changes isolation | v1.x only, blocks v2.x |
| `AT_LEAST_EXACT_MINOR` | Minor version constraint | v1.2.x only |
| `EXACT` | Testing/reproducibility | Only v1.2.3 |

---

## Graceful Shutdown

**Business Value:** Zero-downtime deployments, no lost work during updates

<<< @/snippets/graceful-shutdown.txt

**Technical Key:** Detached context allows tasks to complete independently of shutdown signal.

---

## Error Handling & Retry

**Business Value:** Automatic recovery from transient failures

### Multi-Level Error Handling:

- **Task errors:** Converted to gRPC status, operation marked FAILED
- **Worker crashes:** Claim expires, item automatically reclaimed
- **Retry tracking:** `claimed_count` increments on each attempt
- **Exhaustion limit:** After MAX_CLAIM_RETRIES (default: 3), marked EXHAUSTED

<<< @/snippets/error-retry.txt

---

## Heartbeat & Claim Renewal

**Business Value:** Keep workers alive and prevent duplicate processing

<HeartbeatVisualization />

**How It Works:**
- Worker sends periodic heartbeat to extend claim duration
- If worker crashes, heartbeat stops and claim expires
- Another worker can then claim the orphaned work item
- Ensures work items are never lost

---

## Request Caching

**Business Value:** Avoid redundant computation, reduce costs (especially GPU operations)

### How It Works:

1. Client specifies `CacheKey` in compute options (e.g., hash of input params)
2. System checks active + inactive tables for matching cache key
3. If found:
   - **Status = DONE:** Return existing operation ID
   - **Status = FAILED:** Depends on `ForceRetryOnError` flag
4. If not found: Create new operation

**Example:** Multiple users request same CT scan analysis → only computed once

---

## Remote Dev Support

**Business Value:** Multiple developers can safely use shared dev database

<<< @/snippets/remote-dev-diagram.txt

<<< @/snippets/remote-dev-env.sh bash
