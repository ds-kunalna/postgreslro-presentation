---
layout: center
class: section-divider
---

# 7b. Advanced Features

### Production Patterns & Optimizations

---

## Multi-Service Orchestration

<OrchestrationFlow />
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
