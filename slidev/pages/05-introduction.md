---
layout: center
class: section-divider
---

# 5. Introduction

### The Challenge of Long-Running Operations

---

## What are Long-Running Operations?

<FeatureGrid :features="[
  {
    icon: '🎯',
    title: 'What is an LRO?',
    points: [
      'API pattern for operations taking >10 seconds',
      'Returns immediately with a promise token',
      'Client polls for completion status'
    ]
  },
  {
    icon: '⏱️',
    title: 'When to use?',
    points: [
      'AI/ML inference (30s - 5min)',
      'Video/image processing',
      'Batch processing tasks'
    ]
  },
  {
    icon: '✅',
    title: 'Key Benefits',
    points: [
      'Non-blocking client',
      'Scalable processing',
      'Progress tracking',
      'Fault tolerance'
    ]
  }
]" />

---

## LRO Analogy: Restaurant Ordering

<RestaurantAnalogy />

---

## The Google LRO Standard (AIP-151)

<div class="text-sm">

Core fields returned by all LRO operations:

</div>

<FeatureGrid :features="[
  {
    icon: '🔑',
    title: 'done (boolean)',
    points: [
      'Indicates if operation has completed',
      'false = in progress',
      'true = finished (success or failure)'
    ]
  },
  {
    icon: '🏷️',
    title: 'name (string)',
    points: [
      'Unique identifier for polling/tracking',
      'Format: operations/{uuid}',
      'Used in all API calls'
    ]
  },
  {
    icon: '✅',
    title: 'response',
    points: [
      'Final result when operation succeeds',
      'Type defined by operation_info annotation',
      'Only present when done=true and no error'
    ]
  },
  {
    icon: '⚠️',
    title: 'error',
    points: [
      'Error details if operation fails',
      'google.rpc.Status format',
      'Only present when done=true and failed'
    ]
  }
]" />

---

## Standard LRO API Endpoints

<div class="mt-4">

<FeatureGrid :features="[
  {
    icon: '🔍',
    title: 'GetOperation',
    points: [
      'Retrieve current status of an operation',
      'Main polling endpoint'
    ]
  },
  {
    icon: '📋',
    title: 'ListOperations',
    points: [
      'Query/filter operations',
      'Supports pagination'
    ]
  },
  {
    icon: '🗑️',
    title: 'DeleteOperation',
    points: [
      'Remove a completed operation',
      'Cleanup after success/failure'
    ]
  },
  {
    icon: '🚫',
    title: 'CancelOperation',
    points: [
      'Request cancellation',
      'For in-progress operations'
    ]
  },
  {
    icon: '⏳',
    title: 'WaitOperation',
    points: [
      'Synchronously block until completion',
      'Alternative to polling'
    ]
  }
]" />

</div>

---

## What is Postgres LRO?

A **Go library** providing production-grade infrastructure for managing asynchronous, long-running operations using PostgreSQL.

<div class="grid grid-cols-2 gap-6 mt-8">

<div class="p-6 bg-gray-50 rounded-lg">

### 🎯 Purpose

Enable AI/computation services to handle time-intensive operations without blocking

</div>

<div class="p-6 bg-gray-50 rounded-lg">

### ⚙️ Backend

PostgreSQL-powered work queue with complete state management

</div>

<div class="p-6 bg-gray-50 rounded-lg">

### 📊 Production Use

Powers parl, pcp, tooth-recognition, ai-scan-orientation, margin-line-detection

</div>

</div>
