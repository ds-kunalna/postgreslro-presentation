---
layout: center
class: section-divider
---

# 3. The Foundation

### MLE Services Evolution Timeline (2022-2026)

---

## MLE Services Evolution

<ServicesTimeline />

---

<ProblemSection />

---

<SolutionSection />

---

## Architecture Overview

<ArchitectureOverview />

---

## LRO Flow - Step by Step

<FlowSteps />

---

## Flow Step 1 (Detailed)

### Client Request & Enqueue

**What happens:**

1. **Check cache:** Look for existing operation by `cache_key`
2. **If found:** Return existing operation ID immediately
3. **If not found:** Insert into `workitems_active` table
   - status: `queued`
   - Generate unique UUID
   - Store input data & metadata

<div class="text-center text-green-600 mt-4">

✅ Client gets immediate response with operation ID

</div>

---

## Flow Step 2

### Worker Claims Workitem

**Claim mechanism:**

- **Atomic UPDATE:** Set status to `running`
- **Claim ownership:** Set `claimed_by` to worker ID
- **Time limit:** Set `claimed_until` timestamp
- **Concurrency:** `FOR UPDATE SKIP LOCKED` prevents blocking
- **FIFO order:** Process oldest workitems first

<div class="text-center text-green-600 mt-4">

✅ PostgreSQL handles concurrency - multiple workers claim without blocking

</div>

---

## Flow Step 3

### Processing & Claim Renewal

**Parallel operations:**

**Main Thread:**
- Execute business logic
- Process compute request
- Generate result

**Background Goroutine:**
- Every N seconds (e.g., 5s)
- Call RefreshClaim()
- Extend `claimed_until`

<div class="text-center text-green-600 mt-4">

✅ Prevents workitem from being reclaimed during long computations

</div>

---

## Flow Step 4

### Release & Complete

**Two-table pattern:**

- **Active → Inactive:** Move workitem between tables atomically
- **Delete from active:** Remove from `workitems_active`
- **Insert to inactive:** Add to `workitems_inactive` with result
- **Store results:** Save output data and final status
- **Transaction safety:** All-or-nothing atomic operation

**Final status:**
- ✅ done
- ❌ failed
