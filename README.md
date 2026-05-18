# postgres-lro Presentation

A comprehensive presentation about the postgres-lro framework - a production-grade Go library for managing asynchronous, long-running operations using PostgreSQL as a work queue.

## Presentation Formats

This repository contains two presentation formats:

1. **HTML Slides** (`slides/postgres-lro-slides.html`) - Traditional reveal.js-style presentation
2. **React App** (`react-app/`) - Interactive presentation with animated components

## How to Open

### HTML Slides

To open the HTML presentation in your browser:

```bash
open slides/postgres-lro-slides.html
```

### React App

To run the interactive React presentation:

```bash
cd react-app
npm install
npm start
```

The presentation will open at `http://localhost:3000`

## Presentation Content

The presentation covers the following sections:

1. **Title & Introduction** - Overview of postgres-lro
2. **The Problem** - Challenges with synchronous long-running operations
3. **Architecture** - System design and components
4. **LRO Lifecycle** - How operations flow through the system
5. **Claim Mechanism** - Race-free work claiming with PostgreSQL
6. **State Machine** - Operation states and transitions
7. **Failure Scenarios** - Error handling and recovery
8. **Database Schema** - Table structures and lifecycle stages
9. **DSFlow** - Service scaffolding tool for rapid development
   - What DSFlow is and why it matters
   - 3-step workflow (Config → Generate → Deploy)
   - Generated artifacts (21 files)
   - Real-world example: CBCT anatomy segmentation
   - Getting started guide
10. **Built-in Features** - Caching, versioning, tracing, metrics, etc.
11. **How to Use It** - Consumer API and implementation patterns
12. **Summary** - Key takeaways

## DSFlow Integration

Section 9 explains how **DSFlow** accelerates postgres-lro service development by generating complete services from YAML configuration:

- **Speed**: Minutes vs. days to bootstrap a new service
- **Consistency**: Same battle-tested patterns across all teams
- **Completeness**: Service code + infrastructure + tests + CI/CD
- **Customizable**: Generated code is yours to edit

### What DSFlow Generates

From a single `dsflow.yaml` configuration file, DSFlow generates **21 files**:

**Service Code (10 files):**
- gRPC API definitions (proto files)
- Service entry point and handlers
- Client library
- Integration tests
- Dockerfile and README

**Infrastructure (11 files):**
- Kubernetes manifests (base + per-region overlays)
- Terraform definitions (database, queues, secrets)
- Cloud build configuration
- Makefile with build targets
- Backstage metadata

All generated code is tightly integrated with the postgres-lro library, including `lro.SetupHandler()`, `lro.StartLROService()`, and `lro.ComputeOptions{}`.

### Real Example

The CBCT anatomy segmentation service was bootstrapped using DSFlow:
- **Without DSFlow**: 2-3 days of manual setup
- **With DSFlow**: ~2 hours (15x faster)
- Zero configuration errors
- Deployed to 4 regions (d2, s2, r1, r2)
- GPU-enabled worker pods
- Full test coverage

## Related Repositories

- **postgres-lro library**: Core framework implementation
- **dscore-dsflow**: Service scaffolding CLI tool (currently in alpha)

## Presentation Tips

- Use arrow keys (← →) or spacebar to navigate slides
- Press 'f' for fullscreen mode
- The presentation is optimized for 1920x1080 resolution
- Dark background sections (#0f172a) are used for code-heavy slides
- Fragment reveals show content progressively - advance through them with arrow keys

## Target Audience

This presentation is designed for a mixed audience:
- **Engineers**: Technical implementation details, code examples, architecture patterns
- **Management**: Value propositions, productivity gains, ROI metrics
