# postgres-lro-unpacked — Project Context

## What This Is

An interactive React visualization app for presenting the `postgres-lro` package to the department. Built as a "package unpacked" style presentation with animated slides, live simulations, and interactive controls.

**Source package**: `/Users/nikhil.mane/Desktop/projects/postgres-lro` — a Go framework for Long-Running Operations backed by PostgreSQL using a claim-based work queue pattern.

## Tech Stack

- React 18 + TypeScript (create-react-app)
- Framer Motion for animations
- No additional UI libraries — all custom components

## Project Structure

```
src/
├── App.tsx              # Main app — slide navigation, sidebar, keyboard controls
├── App.css              # Layout styles (sidebar, nav, bottom bar)
├── index.css            # Global styles (dark theme)
├── types.ts             # Shared types (WorkItem, SlideProps)
├── components/
│   ├── CodeBlock.tsx     # Syntax-highlighted code display
│   ├── DatabaseTable.tsx # Animated PostgreSQL table visualization
│   ├── FlowArrow.tsx     # SVG animated arrows
│   └── StatusBadge.tsx   # Colored status badges with pulse animation
└── slides/
    ├── TitleSlide.tsx           # 1. Animated intro
    ├── ProblemSlide.tsx         # 2. 4 problems postgres-lro solves
    ├── ArchitectureSlide.tsx    # 3. SVG diagram + animated data flow
    ├── LifecycleSlide.tsx       # 4. Live mini-simulation of LRO lifecycle
    ├── ClaimMechanismSlide.tsx  # 5. FOR UPDATE SKIP LOCKED race demo
    ├── StateMachineSlide.tsx    # 6. Interactive state machine with token
    ├── FailureScenariosSlide.tsx# 7. User-driven crash/retry/cache scenarios
    ├── SimulationSlide.tsx      # 8. Full live simulation dashboard
    ├── DatabaseSchemaSlide.tsx  # 9. Schema with lifecycle data preview
    ├── FeaturesSlide.tsx        # 10. 8 feature cards
    ├── ConsumerAPISlide.tsx     # 11. Tabbed code examples
    └── SummarySlide.tsx         # 12. Key takeaways
```

## Slide Order (12 slides)

1. **postgres-lro** — Title with animated tags
2. **The Problem** — Why you need this framework
3. **Architecture** — Interactive: "Run Flow" button sends animated dot through Client → Handler → Service → Repository → PostgreSQL → Worker → back. Components glow as data passes. Event log on right.
4. **LRO Lifecycle** — Interactive: "Submit Request" auto-progresses through enqueue → claim → process (with heartbeats) → release. Live database tables update. Progress bar and step indicators auto-advance.
5. **Claim Mechanism** — Interactive: "Run Claim Race" shows 3 workers competing for 3 items with FOR UPDATE SKIP LOCKED. SQL highlights follow execution. Workers lock, skip, and claim in sequence.
6. **State Machine** — Interactive: Glowing token on current state. Action buttons (Claim, Complete, Fail, Crash, Cancel) animate token along transition arrows. Transition history log.
7. **Failure Scenarios** — Interactive: 3 tabs (Crash, Max Retries, Cache). User triggers events with buttons. Crash: start processing → trigger claim expiry → watch recovery. Retries: watch 3 workers crash sequentially → expired. Cache: submit → duplicate → cache hits stack.
8. **Live Simulation** — Full dashboard: Submit/Burst buttons, 3 worker pods (crashable), live workitems_active/inactive tables, scrolling event log, stats bar.
9. **Database Schema** — Interactive: Lifecycle stage selector (Queued → Running → Heartbeat → Done → Failed). Shows actual column values at each stage with highlighted changed fields.
10. **Built-in Features** — 8 hoverable feature cards
11. **How to Use It** — Tabbed code: Service Setup, Worker Setup, Client Usage, Config
12. **Key Takeaways** — Summary cards + CTA

## Design Decisions

- **Dark theme** (#0f172a background) — optimized for projector/screen presentations
- **All interactions are user-triggered** — no auto-play, presenter controls the pace
- **Event logs on every interactive slide** — consistent pattern across all slides
- **Timings are presentation-paced** — deliberately slow (8-25s per flow) so presenter can narrate each step
- **Each slide resets state when navigated away** — no stale state between slides

## Key Timing Values

These were tuned for live presentation pace (not demo speed):

| Slide | Duration |
|-------|----------|
| Architecture flow | ~24s end-to-end |
| Lifecycle simulation | ~25s enqueue-to-done |
| Claim race | ~14s all 3 workers claim |
| State machine transition | 1.2s per transition |
| Failure crash scenario | crash at 5s, full recovery ~12s |
| Simulation processing | 8-20s per work item |

## Known Issues / Past Bugs

- **AnimatedParticle crash (fixed)**: `path[segIdx+1]` was undefined when `t >= 1`. Fixed by moving the `t >= 1` guard before array access and adding null checks on `p0`/`p1`.

## Future Enhancement Ideas (not yet built)

From discussion with user, ranked by impact:

1. ~~Live Simulation Mode~~ — DONE (slide 8)
2. **Interactive Worker Pool** — Drag-and-drop work items between workers
3. **Audience Quiz/Polls** — Interactive questions between slides
4. **Timeline Scrubber** — Draggable scrubber for failure scenarios
5. **Animated SQL Query Execution** — Step-by-step visual query planner
6. **"Build Your Own LRO" Wizard** — Fill form → generates Go boilerplate
7. **Before/After Comparison** — Manual approach vs framework approach
8. **Metrics Dashboard Mock** — Fake Datadog/Grafana with animated charts
9. **Presenter Mode** — Press P for speaker notes in separate window
10. **Fullscreen Mode** — Press F to hide sidebar for projector
11. **Dark/Light Theme Toggle** — For projectors that struggle with dark
12. **Particle Effects** — Flowing dots along architecture arrows

## How to Run

```bash
cd /Users/nikhil.mane/Desktop/projects/postgres-lro-unpacked
npm start
# Opens at http://localhost:3000
```

## Navigation

- Arrow keys (left/right) or spacebar to navigate
- Click sidebar items to jump to any slide
- Previous/Next buttons in bottom bar
