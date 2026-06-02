---
layout: center
class: section-divider
---

# 10. Usage Patterns

### How to Build with Postgres LRO

---
style: "--code-font-size: 0.8em; --code-line-height: 1.3; --code-padding: 0.5rem"
---

## Service Implementation: Setup

<<< @/snippets/service-setup.go go

---
style: "--code-font-size: 0.8em; --code-line-height: 1.3; --code-padding: 0.5rem"
---

## Service: Compute Request Handler

<<< @/snippets/service-handler.go go

---
style: "--code-font-size: 0.8em; --code-line-height: 0.71; --code-padding: 0.5rem"
---

## Worker Implementation

<<< @/snippets/worker-implementation.go go
