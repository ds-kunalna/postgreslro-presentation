---
layout: center
class: section-divider
---

# 3. The Foundation

### MLE Services Evolution Timeline (2022-2026)

---

## Services Timeline: 2022

<div v-click>

**July 21, 2022**
- tooth-modeling-lro

</div>

<div v-click>

**September 28, 2022**
- cbctai-panoramic-curve-proposal-lro

</div>

---

## Services Timeline: 2023

<div v-click>

**April 19, 2023**
- di-orientation
- ⚠️ Removed Dec 9, 2025 → replaced by ai-scan-orientation-lro

</div>

<div v-click>

**June 27, 2023**
- margin-line-detection-lro

</div>

---

## Services Timeline: 2024

<div v-click>

**November 4, 2024**
- ai-scan-orientation-lro
- 🔄 Replaced di-orientation

</div>

<div v-click>

**December 2, 2024**
- cbct-segmentation-lro
- ↗️ Evolved to cbct-anatomy-segmentation (Feb 2, 2026)

</div>

---

## Services Timeline: 2025 (Part 1)

<div v-click>

**August 21, 2025**
- di-comparison

</div>

<div v-click>

**September 11, 2025**
- di-segmentation-lro

</div>

<div v-click>

**September 30, 2025**
- parl-detection

</div>

---

## Services Timeline: 2025 (Part 2)

<div v-click>

**October 9, 2025**
- parl

</div>

<div v-click>

**October 22, 2025**
- tooth-recognition

</div>

<div v-click>

**December 3, 2025**
- di-di-matching

</div>

---

## Services Timeline: 2026

<div v-click>

**February 2, 2026**
- cbct-anatomy-segmentation
- 🔄 Evolved from cbct-segmentation-lro

</div>

<div v-click>

**March 20, 2026**
- di-dx-matching-computation

</div>

<div v-click>

**April 10, 2026**
- cbct-panoramic-curve-proposal
- 🔄 Evolved from cbctai-panoramic-curve-proposal-lro

</div>

---

## The Complete Journey

<div class="flex gap-10 items-end justify-center my-6 h-64">
<div v-click class="flex flex-col items-center gap-2">
  <div class="w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-600 rounded-lg flex items-center justify-center text-white text-2xl font-bold">2</div>
  <div class="text-xs text-gray-600 font-bold">2022</div>
</div>

<div v-click class="flex flex-col items-center gap-2">
  <div class="w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-600 rounded-lg flex items-center justify-center text-white text-2xl font-bold">2</div>
  <div class="text-xs text-gray-600 font-bold">2023</div>
</div>

<div v-click class="flex flex-col items-center gap-2">
  <div class="w-16 h-24 bg-gradient-to-br from-pink-500 to-purple-600 rounded-lg flex items-center justify-center text-white text-2xl font-bold">3</div>
  <div class="text-xs text-gray-600 font-bold">2024</div>
</div>

<div v-click class="flex flex-col items-center gap-2">
  <div class="w-16 h-48 bg-gradient-to-br from-orange-400 to-pink-500 rounded-lg flex items-center justify-center text-white text-2xl font-bold">6</div>
  <div class="text-xs text-gray-600 font-bold">2025</div>
</div>

<div v-click class="flex flex-col items-center gap-2">
  <div class="w-16 h-24 bg-gradient-to-br from-yellow-300 to-orange-400 rounded-lg flex items-center justify-center text-white text-2xl font-bold">3</div>
  <div class="text-xs text-gray-600 font-bold">2026</div>
</div>
</div>

<div v-click class="mt-3 px-3 py-1.5 bg-blue-50 rounded-lg border-2 border-blue-500 text-xs">

**📈 16 services • 3 replacements/evolutions • 1 retirement**

<div v-click class="text-center text-gray-600 mt-0.5 text-xs">

This explosive growth and evolution drove the need for a robust, scalable framework

</div>

</div>

<div v-click class="mt-3 text-center">
  <div class="inline-block px-5 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-bold shadow-lg text-xs">
    → postgres-lro was born 🚀
  </div>
</div>

---

## The Problem vs The Solution

<TimelineComparison />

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
