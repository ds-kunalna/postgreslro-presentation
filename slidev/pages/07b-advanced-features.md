---
layout: center
class: section-divider
---

# 7b. Advanced Features

### Production Patterns & Optimizations

---

## Cache loookup

<CacheFlow />

---

## Error Recovery Paths

<ErrorPaths />

**Seven Operation States**: queued, running, done, failed, canceled, expired, deleted

**Key Triggers**:
- Worker crash → claim expires → **expired** status
- Max retries (3) → **failed** status (retriable with `RetryOnError`)
- User cancels → **canceled** status
- Lifetime exceeded → **expired** status

---

## Multi-Service Orchestration

<OrchestrationFlow />

**Real Production Flow**: parl-detection + parl-detection-worker

**Key Stages**:
1. Client → parl-detection (LRO Service)
2. Enqueue → **ASYNC boundary** (operation ID returned immediately)
3. Worker claims → starts heartbeat
4. Fetch metadata (dcm-storage) → blob URL (blob-storage)
5. Compute (parl-detection-compute ML Service)
6. Release → workitems_inactive (status=done)

---

## Dual Expiration Timers

<DualTimerCountdown />

**Two Independent Timers**:
- **claimed_until**: 7s default, **renewable** via heartbeat
- **expires_at**: 240h (10 days) default, **non-renewable**

**Key Insight**: Claim timer extends indefinitely (while processing), but operation timer is absolute limit.

**Why Both?**
- Claim timer prevents duplicate processing (short window)
- Operation timer ensures eventual cleanup (long window)

---

## Worker Heartbeat

<WorkerHeartbeat />

**Claim Renewal Mechanism**:
- Worker sends `RefreshClaim()` every **5 seconds**
- Each heartbeat extends `claimed_until` by **+7 seconds**
- If worker crashes, heartbeat stops → claim expires → another worker can reclaim

**SQL**: `UPDATE workitems_active SET claimed_until = claimed_until + INTERVAL '7 seconds' WHERE id = $1`

---

## Garbage Collection

<GarbageCollectionSweep />

**Three-Tier Cleanup** (runs every 24 hours):

| Tier | Target | Threshold | SQL DELETE |
|------|--------|-----------|------------|
| **1** | Terminal statuses (failed, canceled, expired) | > 30 days | Always active |
| **2** | Soft-deleted (status=deleted) | > 24 hours | Always active |
| **3** | All remaining (including done) | > 30 days | **Only if persistence disabled** |

**Age Color Gradient**: < 7d (green) → 7-14d (lime) → 14-21d (yellow) → 21-28d (orange) → > 28d (red)
