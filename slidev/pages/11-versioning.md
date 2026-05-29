---
layout: center
class: section-divider
---

# 11. Versioning

### Version Management & Compatibility

---

## Why Versioning?

**The Problem:** How do you safely evolve workers while keeping service availability and result correctness?

<FeatureGrid :features="[
  {
    icon: '📌',
    title: 'Version Pinning',
    points: [
      'Version resolved at enqueue time',
      'Stored on the work item',
      'Only matching workers can claim it'
    ]
  },
  {
    icon: '💓',
    title: 'Heartbeat Registration',
    points: [
      'Workers report version on every Claim/Refresh',
      'No external registry needed',
      'TTL-based expiry (configurable)'
    ]
  },
  {
    icon: '🎯',
    title: 'Constraint Resolution',
    points: [
      'Clients specify semver constraints',
      '4 match modes (AT_LEAST, EXACT, ...)',
      'Always picks the maximum match'
    ]
  }
]" />

---

## Version Resolution

Click a match mode to see how the constraint filters active versions and picks the **maximum** match:

<VersionResolution />

---

## Rolling Deployment

<RollingDeployment />

---

## Version-Scoped Caching

**Cache key = input hash + resolved version**

<div class="grid grid-cols-2 gap-8 mt-6">

<div class="p-6 bg-green-50 rounded-lg border-2 border-green-400 text-center">

### Cache Hit

Same input + **same version**

Returns existing operation

</div>

<div class="p-6 bg-red-50 rounded-lg border-2 border-red-400 text-center">

### Cache Miss

Same input + **different version**

Creates new work item

</div>

</div>

<div class="mt-4 p-3 bg-amber-50 rounded-lg border border-amber-300 text-sm text-center">

Deploying a new worker version effectively <strong>invalidates the cache</strong> — results from different versions are not interchangeable.

</div>
