---
layout: center
class: section-divider
---

# 5. Core Concepts

### Foundations of the LRO Framework

---

## 1. Operations

A **Long-Running Operation** represents an asynchronous task:

- **Unique identifier** (UUID)
- **Current status** (queued, running, done, failed, etc.)
- **Input data** (serialized request)
- **Output data** (result or error)
- **Metadata** (tracing context, account ID, timestamps)

---

## 2. Work Items

Internal representation in PostgreSQL with **two-table pattern**:

<div class="grid grid-cols-2 gap-8 mt-8">

<div class="p-6 bg-gray-50 rounded-lg">

### 📥 Active Table

**Hot table** for queued/running items

- Small, fast
- Optimized for claims
- Frequent INSERT/DELETE

</div>

<div class="p-6 bg-gray-50 rounded-lg">

### 📦 Inactive Table

**Archive** for completed/failed items

- Large, historical
- Optimized for queries

</div>

</div>

<div class="text-sm text-gray-600 mt-6">

*Why two tables? Keeps claim queries fast by avoiding index bloat from thousands of completed operations.*

</div>

---

## 3. Workers

Autonomous processes that execute tasks:

<div v-click>

### Step 1: Poll
- Poll for unclaimed work items

</div>

<div v-click>

### Step 2: Claim
- Claim item exclusively for fixed duration

</div>

<div v-click>

### Step 3: Process
- Process task with claim renewal

</div>

<div v-click>

### Step 4: Release
- Release on success or error

</div>

---

## Queue Processing Animation

<QueueVisualization />

---

## Worker Claiming Race

<WorkerRace />

---

## 4. Claims

A **claim** is a time-bound exclusive lock on a work item:

- **Duration-based:** Worker claims for X seconds (e.g., 60s)
- **Renewable:** Background goroutine extends claim while processing
- **Auto-expiring:** If worker crashes, claim expires automatically
- **Prevents duplicates:** Only one worker processes each item
