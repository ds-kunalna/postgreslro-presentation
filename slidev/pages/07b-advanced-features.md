---
layout: center
class: section-divider
---

# 7b. Advanced Features

### Production Patterns & Optimizations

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



## Garbage Collection

<GarbageCollectionSweep />

**Three-Tier Cleanup** (runs every 24 hours):

| Tier | Target | Threshold | SQL DELETE |
|------|--------|-----------|------------|
| **1** | Terminal statuses (failed, canceled, expired) | > 30 days | Always active |
| **2** | Soft-deleted (status=deleted) | > 24 hours | Always active |
| **3** | All remaining (including done) | > 30 days | **Only if persistence disabled** |

**Age Color Gradient**: < 7d (green) → 7-14d (lime) → 14-21d (yellow) → 21-28d (orange) → > 28d (red)
