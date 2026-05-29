import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SlideProps } from '../types';
import { ArchitectureMini } from '../components/ArchitectureMini';

// ─── Types ───────────────────────────────────────────────────────────

type ItemStatus = 'queued' | 'running' | 'done' | 'failed' | 'expired';

interface SimWorkItem {
  id: string;
  shortId: string;
  status: ItemStatus;
  createdAt: number;
  claimedBy: string | null;       // full technical name ("worker-pod-a1b2")
  claimedByLabel: string | null;  // simple display name ("Worker A")
  claimedUntil: number | null;
  claimedCount: number;
  progress: number; // 0-100
  processingDuration: number; // ms total
  table: 'active' | 'inactive';
  result: string | null;
  flashClaimed?: boolean;
  flashDone?: boolean;
}

type WorkerStatus = 'idle' | 'claiming' | 'processing' | 'crashed' | 'releasing';

interface SimWorker {
  id: string;
  label: string;        // simple ("Worker A")
  technical: string;    // pod name ("worker-pod-a1b2")
  status: WorkerStatus;
  currentItemId: string | null;
  progress: number;
  claimRenewals: number;
  crashedAt: number | null;
}

interface LogEntry {
  id: number;
  time: string;
  actorSimple: string;
  actorTechnical: string;
  color: string;
  icon: string;
  /** Plain-English message; shown when log mode = simple */
  messageSimple: string;
  /** Original technical message (Go API names, SQL clauses, full ids) */
  messageTechnical: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────

let itemCounter = 0;
let logCounter = 0;

function makeId(): string {
  itemCounter++;
  const hex = itemCounter.toString(16).padStart(4, '0');
  return `a${hex}b3d4-e5f6-7890-abcd-ef12345${hex}`;
}

function shortTime(): string {
  const d = new Date();
  return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function randomDuration(): number {
  return 8000 + Math.random() * 12000; // 8-20 seconds at 1× speed
}

// ─── Status colors ───────────────────────────────────────────────────

const statusColors: Record<string, string> = {
  queued: '#fbbf24',
  running: '#3b82f6',
  done: '#22c55e',
  failed: '#ef4444',
  expired: '#f97316',
};

const workerStatusColors: Record<string, string> = {
  idle: '#475569',
  claiming: '#fbbf24',
  processing: '#3b82f6',
  crashed: '#ef4444',
  releasing: '#22c55e',
};

const workerStatusLabel: Record<string, string> = {
  idle: 'Idle',
  claiming: 'Grabbing a job',
  processing: 'Working',
  crashed: '💥 Crashed',
  releasing: 'Finishing',
};

const initialWorkers: SimWorker[] = [
  { id: 'w1', label: 'Worker A', technical: 'worker-pod-a1b2', status: 'idle', currentItemId: null, progress: 0, claimRenewals: 0, crashedAt: null },
  { id: 'w2', label: 'Worker B', technical: 'worker-pod-c3d4', status: 'idle', currentItemId: null, progress: 0, claimRenewals: 0, crashedAt: null },
  { id: 'w3', label: 'Worker C', technical: 'worker-pod-e5f6', status: 'idle', currentItemId: null, progress: 0, claimRenewals: 0, crashedAt: null },
];

const kbdStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '1px 5px',
  margin: '0 2px',
  fontSize: 10,
  fontFamily: 'monospace',
  background: '#f8fafc',
  border: '1px solid #e2e8f0',
  borderRadius: 3,
  color: '#334155',
};

// ─── Component ───────────────────────────────────────────────────────

export const SimulationSlide: React.FC<SlideProps> = ({ isActive, goToSlide }) => {
  const [items, setItems] = useState<SimWorkItem[]>([]);
  const [workers, setWorkers] = useState<SimWorker[]>(initialWorkers);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [stats, setStats] = useState({ submitted: 0, completed: 0, failed: 0, crashed: 0 });
  const [isPaused, setIsPaused] = useState(false);
  const [simSpeed, setSimSpeed] = useState(1);
  const [logMode, setLogMode] = useState<'simple' | 'technical'>('simple');
  const [hasCrashed, setHasCrashed] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [zoomPulse, setZoomPulse] = useState(true);

  const itemsRef = useRef(items);
  const workersRef = useRef(workers);
  const isPausedRef = useRef(false);
  const simSpeedRef = useRef(1);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const logEndRef = useRef<HTMLDivElement>(null);

  itemsRef.current = items;
  workersRef.current = workers;
  isPausedRef.current = isPaused;
  simSpeedRef.current = simSpeed;

  const addLog = useCallback((
    actorSimple: string,
    actorTechnical: string,
    messageSimple: string,
    messageTechnical: string,
    color: string,
    icon: string,
  ) => {
    logCounter++;
    setLogs(prev => [...prev.slice(-50), {
      id: logCounter, time: shortTime(),
      actorSimple, actorTechnical, messageSimple, messageTechnical, color, icon,
    }]);
  }, []);

  // ─── Submit a new request ──────────────────────────────────────────

  const submitRequest = useCallback(() => {
    const id = makeId();
    const shortId = id.substring(0, 8);
    const item: SimWorkItem = {
      id, shortId,
      status: 'queued',
      createdAt: Date.now(),
      claimedBy: null,
      claimedByLabel: null,
      claimedUntil: null,
      claimedCount: 0,
      progress: 0,
      processingDuration: randomDuration(),
      table: 'active',
      result: null,
    };
    setItems(prev => [...prev, item]);
    setStats(prev => ({ ...prev, submitted: prev.submitted + 1 }));
    setHasSubmitted(true);
    addLog('Client', 'Client', `Submitted a new job (#${shortId})`, `Compute() → enqueued ${shortId}`, '#22c55e', '📥');
  }, [addLog]);

  const submitBurst = useCallback(() => {
    submitRequest();
    setTimeout(submitRequest, 100);
    setTimeout(submitRequest, 200);
  }, [submitRequest]);

  // ─── Crash a worker ────────────────────────────────────────────────

  const crashWorker = useCallback((workerId: string) => {
    const w = workersRef.current.find(w => w.id === workerId);
    if (!w || w.status === 'crashed' || w.status === 'idle') return;

    const itemId = w.currentItemId;
    setHasCrashed(true);
    addLog(w.label, w.technical, `${w.label} crashed!`, 'POD CRASHED! Claim will expire...', '#ef4444', '💥');
    setStats(prev => ({ ...prev, crashed: prev.crashed + 1 }));

    setWorkers(prev => prev.map(wk =>
      wk.id === workerId
        ? { ...wk, status: 'crashed' as WorkerStatus, currentItemId: null, progress: 0, crashedAt: Date.now() }
        : wk
    ));

    // Mark the item's claim as expired after a short delay (simulating claim expiry)
    if (itemId) {
      setTimeout(() => {
        setItems(prev => prev.map(it =>
          it.id === itemId && it.status === 'running'
            ? { ...it, status: 'queued' as ItemStatus, claimedBy: null, claimedByLabel: null, claimedUntil: null, progress: 0, flashClaimed: false }
            : it
        ));
        const short = itemId.substring(0, 8);
        addLog('System', 'System',
          `Job #${short} is back up for grabs — another worker can pick it up`,
          `Claim expired on ${short} — available for reclaim`,
          '#f97316', '⏰');
      }, 4000 / simSpeedRef.current);

      // Recover the worker after a bit
      setTimeout(() => {
        setWorkers(prev => prev.map(wk =>
          wk.id === workerId && wk.status === 'crashed'
            ? { ...wk, status: 'idle' as WorkerStatus, crashedAt: null, claimRenewals: 0 }
            : wk
        ));
        addLog(w.label, w.technical,
          `${w.label} came back online`,
          'Pod restarted, rejoining worker pool',
          '#22c55e', '🔄');
      }, 8000 / simSpeedRef.current);
    }
  }, [addLog]);

  // ─── Simulation tick (runs every 200ms / simSpeed) ─────────────────

  useEffect(() => {
    if (!isActive) return;

    const startTick = () => {
      if (tickRef.current) clearInterval(tickRef.current);
      const interval = 200 / simSpeedRef.current;
      tickRef.current = setInterval(() => {
        if (isPausedRef.current) return;

        const currentItems = itemsRef.current;
        const currentWorkers = workersRef.current;

        // Phase 1: Idle workers try to claim queued items
        const queuedItems = currentItems.filter(i => i.status === 'queued' && i.table === 'active');
        const idleWorkers = currentWorkers.filter(w => w.status === 'idle');

        if (queuedItems.length > 0 && idleWorkers.length > 0) {
          const item = queuedItems[0];
          const worker = idleWorkers[0];

          setWorkers(prev => prev.map(w =>
            w.id === worker.id
              ? { ...w, status: 'claiming' as WorkerStatus, currentItemId: item.id }
              : w
          ));

          setTimeout(() => {
            if (isPausedRef.current) return; // bailout if paused mid-claim
            setItems(prev => prev.map(i =>
              i.id === item.id && i.status === 'queued'
                ? {
                    ...i,
                    status: 'running' as ItemStatus,
                    claimedBy: worker.technical,
                    claimedByLabel: worker.label,
                    claimedUntil: Date.now() + 10000,
                    claimedCount: i.claimedCount + 1,
                    flashClaimed: true,
                  }
                : i
            ));
            setWorkers(prev => prev.map(w =>
              w.id === worker.id && w.currentItemId === item.id
                ? { ...w, status: 'processing' as WorkerStatus }
                : w
            ));
            addLog(worker.label, worker.technical,
              `${worker.label} grabbed job #${item.shortId}`,
              `Claimed ${item.shortId} (FOR UPDATE SKIP LOCKED)`,
              '#3b82f6', '🔒');

            setTimeout(() => {
              setItems(prev => prev.map(i =>
                i.id === item.id ? { ...i, flashClaimed: false } : i
              ));
            }, 1500 / simSpeedRef.current);
          }, 1200 / simSpeedRef.current);
        }

        // Phase 2: Processing workers advance progress
        currentWorkers.forEach(worker => {
          if (worker.status === 'processing' && worker.currentItemId) {
            const item = currentItems.find(i => i.id === worker.currentItemId);
            if (!item || item.status !== 'running') return;

            const increment = (interval / item.processingDuration) * 100;
            const newProgress = Math.min(item.progress + increment, 100);

            setItems(prev => prev.map(i =>
              i.id === item.id ? { ...i, progress: newProgress } : i
            ));
            setWorkers(prev => prev.map(w =>
              w.id === worker.id ? { ...w, progress: newProgress } : w
            ));

            // Heartbeat at ~40% and ~75%
            if (
              (item.progress < 40 && newProgress >= 40) ||
              (item.progress < 75 && newProgress >= 75)
            ) {
              setWorkers(prev => prev.map(w =>
                w.id === worker.id ? { ...w, claimRenewals: w.claimRenewals + 1 } : w
              ));
              setItems(prev => prev.map(i =>
                i.id === item.id ? { ...i, claimedUntil: Date.now() + 10000 } : i
              ));
              addLog(worker.label, worker.technical,
                `${worker.label} sent a heartbeat — still working on #${item.shortId}`,
                `RefreshClaim() on ${item.shortId} — heartbeat`,
                '#8b5cf6', '💓');
            }

            // Completion
            if (newProgress >= 100) {
              setWorkers(prev => prev.map(w =>
                w.id === worker.id
                  ? { ...w, status: 'releasing' as WorkerStatus }
                  : w
              ));
              addLog(worker.label, worker.technical,
                `${worker.label} finished #${item.shortId}, writing result`,
                `Processing complete for ${item.shortId}, releasing...`,
                '#22c55e', '✨');

              setTimeout(() => {
                setItems(prev => prev.map(i =>
                  i.id === item.id
                    ? {
                        ...i,
                        status: 'done' as ItemStatus,
                        table: 'inactive' as const,
                        result: '<Result>',
                        progress: 100,
                        flashDone: true,
                      }
                    : i
                ));
                setWorkers(prev => prev.map(w =>
                  w.id === worker.id
                    ? { ...w, status: 'idle' as WorkerStatus, currentItemId: null, progress: 0, claimRenewals: 0 }
                    : w
                ));
                setStats(prev => ({ ...prev, completed: prev.completed + 1 }));
                addLog(worker.label, worker.technical,
                  `${worker.label} marked #${item.shortId} done — result is stored`,
                  `ReleaseOnSuccess(${item.shortId}) → moved to inactive`,
                  '#22c55e', '✅');

                setTimeout(() => {
                  setItems(prev => prev.map(i =>
                    i.id === item.id ? { ...i, flashDone: false } : i
                  ));
                }, 2000 / simSpeedRef.current);
              }, 1500 / simSpeedRef.current);
            }
          }
        });
      }, interval);
    };

    startTick();
    return () => {
      if (tickRef.current) {
        clearInterval(tickRef.current);
        tickRef.current = null;
      }
    };
  }, [isActive, simSpeed, addLog]);

  // Auto-scroll logs
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Pre-seed when slide activates (so audience sees motion immediately)
  useEffect(() => {
    if (!isActive) return;
    const t = setTimeout(() => {
      submitRequest();
      setTimeout(submitRequest, 350);
    }, 400);
    return () => clearTimeout(t);
  // intentional: only fire on activation
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!isActive) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      const key = e.key;
      if (key === 'p' || key === 'P') {
        e.preventDefault();
        e.stopImmediatePropagation();
        setIsPaused(p => !p);
        return;
      }
      if (key === 's' || key === 'S') {
        e.preventDefault();
        e.stopImmediatePropagation();
        submitRequest();
        return;
      }
      if (key === 'b' || key === 'B') {
        e.preventDefault();
        e.stopImmediatePropagation();
        submitBurst();
        return;
      }
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true } as any);
  }, [isActive, submitRequest, submitBurst]);

  // Reset on deactivate
  useEffect(() => {
    if (!isActive) {
      setItems([]);
      setWorkers(initialWorkers);
      setLogs([]);
      setStats({ submitted: 0, completed: 0, failed: 0, crashed: 0 });
      setIsPaused(false);
      setHasCrashed(false);
      setHasSubmitted(false);
      itemCounter = 0;
      logCounter = 0;
    }
  }, [isActive]);

  // Zoom cue: pulse the mini-architecture briefly when the slide opens
  useEffect(() => {
    if (!isActive) return;
    setZoomPulse(true);
    const t = setTimeout(() => setZoomPulse(false), 1600);
    return () => clearTimeout(t);
  }, [isActive]);

  if (!isActive) return null;

  const activeItems = items.filter(i => i.table === 'active');
  const inactiveItems = items.filter(i => i.table === 'inactive');

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      padding: '20px 28px',
      gap: 10,
    }}>
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
          <div>
            <motion.h2
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0 }}
            >
              Sandbox — try it yourself
              <span style={{ fontSize: 12, color: '#22c55e', marginLeft: 10, fontFamily: 'monospace', fontWeight: 500 }}>
                · zoom out · everything, live
              </span>
            </motion.h2>
            <div style={{ fontSize: 12, color: '#334155', marginTop: 3 }}>
              You've seen each piece in isolation — now watch them all run together.
            </div>
          </div>
          <ArchitectureMini
            highlight={['client', 'handler', 'service', 'repository', 'postgres', 'worker']}
            pulse={zoomPulse}
            onClick={goToSlide ? () => goToSlide('Architecture') : undefined}
            caption="all of it"
            subcaption="live, end to end"
          />
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={submitRequest}
            title="Keyboard: S"
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              border: '2px solid #22c55e',
              background: '#22c55e20',
              color: '#22c55e',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 700,
              fontFamily: 'monospace',
            }}
          >
            + Submit job
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={submitBurst}
            title="Keyboard: B"
            style={{
              padding: '8px 14px',
              borderRadius: 8,
              border: '1px solid #3b82f6',
              background: '#3b82f620',
              color: '#2563eb',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
              fontFamily: 'monospace',
            }}
          >
            Burst ×3
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsPaused(p => !p)}
            title="Keyboard: P"
            style={{
              padding: '8px 14px',
              borderRadius: 8,
              border: `2px solid ${isPaused ? '#22c55e' : '#fbbf24'}`,
              background: isPaused ? '#22c55e20' : '#fbbf2420',
              color: isPaused ? '#22c55e' : '#fbbf24',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 700,
              fontFamily: 'monospace',
            }}
          >
            {isPaused ? '▶ Resume' : '❚❚ Pause'}
          </motion.button>

          {/* Speed control */}
          <div style={{
            display: 'flex',
            border: '1px solid #e2e8f0',
            borderRadius: 6,
            overflow: 'hidden',
          }}>
            {[0.5, 1, 2].map(s => (
              <button
                key={s}
                onClick={() => setSimSpeed(s)}
                style={{
                  padding: '6px 10px',
                  border: 'none',
                  background: simSpeed === s ? '#fbbf2420' : '#f8fafc',
                  color: simSpeed === s ? '#fbbf24' : '#475569',
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 700,
                  fontFamily: 'monospace',
                }}
              >
                {s}×
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stats bar */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        {[
          { label: 'Submitted', value: stats.submitted, color: '#475569' },
          { label: 'In queue', value: activeItems.filter(i => i.status === 'queued').length, color: '#fbbf24' },
          { label: 'Working', value: activeItems.filter(i => i.status === 'running').length, color: '#3b82f6' },
          { label: 'Done', value: stats.completed, color: '#22c55e' },
          { label: 'Crashes', value: stats.crashed, color: '#ef4444' },
        ].map(s => (
          <div key={s.label} style={{
            padding: '5px 12px',
            background: '#f8fafc',
            borderRadius: 8,
            border: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            gap: 7,
          }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: s.color }} />
            <span style={{ fontSize: 11, color: '#475569' }}>{s.label}</span>
            <span style={{ fontSize: 14, fontWeight: 700, color: s.color, fontFamily: 'monospace' }}>{s.value}</span>
          </div>
        ))}

        {isPaused && (
          <motion.span
            animate={{ opacity: [0.6, 1, 0.6] }}
            transition={{ repeat: Infinity, duration: 1.2 }}
            style={{
              fontSize: 11,
              color: '#fbbf24',
              fontFamily: 'monospace',
              fontWeight: 700,
              padding: '4px 12px',
              background: '#fbbf2415',
              borderRadius: 6,
              border: '1px solid #fbbf2440',
            }}
          >
            ❚❚ PAUSED
          </motion.span>
        )}

        <span style={{ marginLeft: 'auto', fontSize: 10, color: '#475569', fontFamily: 'monospace' }} title="Keyboard shortcuts">
          <kbd style={kbdStyle}>S</kbd> submit ·{' '}
          <kbd style={kbdStyle}>B</kbd> burst ·{' '}
          <kbd style={kbdStyle}>P</kbd> pause
        </span>
      </div>

      {/* Main layout: workers + tables + logs */}
      <div style={{ flex: 1, display: 'flex', gap: 10, minHeight: 0 }}>
        {/* Left column: Worker pool */}
        <div style={{ width: 220, display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0 }}>
          <div style={{
            fontSize: 11,
            fontWeight: 600,
            color: '#475569',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            padding: '0 4px',
          }}>
            Worker pool
          </div>
          {workers.map(worker => {
            const canCrash = worker.status === 'processing' || worker.status === 'claiming';
            return (
              <motion.div
                key={worker.id}
                layout
                style={{
                  background: '#f8fafc',
                  borderRadius: 10,
                  border: `1.5px solid ${workerStatusColors[worker.status]}50`,
                  padding: 12,
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                {canCrash && (
                  <motion.button
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    whileHover={{ scale: 1.15 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => crashWorker(worker.id)}
                    style={{
                      position: 'absolute',
                      top: 6,
                      right: 6,
                      width: 24,
                      height: 24,
                      borderRadius: 4,
                      border: '1px solid #ef4444',
                      background: '#ef444425',
                      color: '#ef4444',
                      cursor: 'pointer',
                      fontSize: 13,
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 2,
                    }}
                    title="Crash this worker"
                  >
                    ✕
                  </motion.button>
                )}

                {/* First-time crash hint */}
                {canCrash && !hasCrashed && (
                  <motion.div
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: [0.4, 1, 0.4], x: [10, 0, 10] }}
                    transition={{ repeat: Infinity, duration: 1.6 }}
                    style={{
                      position: 'absolute',
                      top: 5,
                      right: 36,
                      fontSize: 10,
                      color: '#ef4444',
                      fontFamily: 'monospace',
                      fontWeight: 700,
                      pointerEvents: 'none',
                    }}
                  >
                    crash me →
                  </motion.div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <motion.div
                    animate={{
                      background: workerStatusColors[worker.status],
                      boxShadow: worker.status === 'processing'
                        ? ['0 0 0 0 rgba(59, 130, 246, 0.4)', '0 0 0 6px rgba(59, 130, 246, 0)']
                        : worker.status === 'crashed'
                        ? '0 0 8px rgba(239, 68, 68, 0.5)'
                        : 'none',
                    }}
                    transition={{
                      boxShadow: worker.status === 'processing' ? { repeat: Infinity, duration: 1.2 } : {},
                    }}
                    style={{
                      width: 10, height: 10, borderRadius: '50%', flexShrink: 0,
                    }}
                  />
                  <span style={{
                    fontSize: 12,
                    fontFamily: 'monospace',
                    color: '#334155',
                    fontWeight: 700,
                  }}>
                    {logMode === 'simple' ? worker.label : worker.technical}
                  </span>
                </div>

                <div style={{
                  fontSize: 10,
                  color: workerStatusColors[worker.status],
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: worker.status === 'processing' ? 6 : 0,
                }}>
                  {workerStatusLabel[worker.status]}
                  {worker.claimRenewals > 0 && worker.status === 'processing' && (
                    <span style={{ color: '#8b5cf6', marginLeft: 6, textTransform: 'none' }}>
                      ♥ {worker.claimRenewals}
                    </span>
                  )}
                </div>

                {worker.status === 'processing' && (
                  <div style={{
                    width: '100%',
                    height: 5,
                    background: '#e2e8f0',
                    borderRadius: 2,
                    overflow: 'hidden',
                  }}>
                    <motion.div
                      animate={{ width: `${worker.progress}%` }}
                      transition={{ duration: 0.2 }}
                      style={{
                        height: '100%',
                        background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)',
                        borderRadius: 2,
                      }}
                    />
                  </div>
                )}

                {worker.currentItemId && worker.status === 'processing' && (
                  <div style={{
                    fontSize: 10,
                    color: '#475569',
                    fontFamily: 'monospace',
                    marginTop: 4,
                  }}>
                    → #{worker.currentItemId.substring(0, 8)} ({Math.round(worker.progress)}%)
                  </div>
                )}
              </motion.div>
            );
          })}

          {/* Caption */}
          <div style={{
            marginTop: 'auto',
            padding: 10,
            background: '#ffffff',
            borderRadius: 8,
            border: '1px solid #e2e8f0',
          }}>
            <div style={{ fontSize: 10, color: '#475569', lineHeight: 1.6 }}>
              Click <span style={{ color: '#ef4444', fontWeight: 700 }}>✕</span> on a working worker to crash it. Its claim will expire, another worker will pick the job up — no work lost.
            </div>
          </div>
        </div>

        {/* Center: Database tables */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
          {/* Active table */}
          <div style={{
            flex: 1,
            background: '#f8fafc',
            borderRadius: 10,
            border: '1px solid #e2e8f0',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
          }}>
            <div style={{
              padding: '8px 14px',
              background: '#ffffff',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexShrink: 0,
            }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#3b82f6' }} />
              <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#334155', fontWeight: 700 }}>
                workitems_active
              </span>
              <span style={{ fontSize: 10, color: '#475569' }}>· jobs not yet complete</span>
              <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#475569', marginLeft: 'auto' }}>
                {activeItems.length} row{activeItems.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div style={{ overflow: 'auto', flex: 1 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, fontFamily: 'monospace' }}>
                <thead>
                  <tr>
                    {['id', 'status', 'claimed_by', 'progress'].map(col => (
                      <th key={col} style={{
                        padding: '6px 10px',
                        textAlign: 'left',
                        color: '#475569',
                        fontWeight: 500,
                        borderBottom: '1px solid #e2e8f0',
                        fontSize: 10,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        position: 'sticky',
                        top: 0,
                        background: '#f8fafc',
                      }}>
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence>
                    {activeItems.map(item => (
                      <motion.tr
                        key={item.id}
                        initial={{ opacity: 0, backgroundColor: 'rgba(59, 130, 246, 0.3)' }}
                        animate={{
                          opacity: 1,
                          backgroundColor: item.flashClaimed
                            ? 'rgba(59, 130, 246, 0.2)'
                            : 'transparent',
                        }}
                        exit={{ opacity: 0, x: 30, transition: { duration: 0.3 } }}
                        layout
                      >
                        <td style={{ padding: '5px 10px', color: '#334155' }}>{item.shortId}…</td>
                        <td style={{ padding: '5px 10px' }}>
                          <span style={{
                            color: statusColors[item.status],
                            fontWeight: 700,
                          }}>
                            {item.status}
                          </span>
                        </td>
                        <td style={{ padding: '5px 10px', color: item.claimedBy ? '#2563eb' : '#475569' }}>
                          {item.claimedByLabel
                            ? (logMode === 'simple' ? item.claimedByLabel : item.claimedBy)
                            : '—'}
                        </td>
                        <td style={{ padding: '5px 10px' }}>
                          {item.status === 'running' ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <div style={{
                                width: 60,
                                height: 5,
                                background: '#e2e8f0',
                                borderRadius: 2,
                                overflow: 'hidden',
                              }}>
                                <div style={{
                                  width: `${item.progress}%`,
                                  height: '100%',
                                  background: '#3b82f6',
                                  borderRadius: 2,
                                  transition: 'width 0.2s',
                                }} />
                              </div>
                              <span style={{ color: '#475569', fontSize: 10 }}>
                                {Math.round(item.progress)}%
                              </span>
                            </div>
                          ) : (
                            <span style={{ color: '#475569' }}>—</span>
                          )}
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                  {activeItems.length === 0 && (
                    <tr>
                      <td colSpan={4} style={{ padding: '16px 10px', textAlign: 'center', color: '#e2e8f0', fontStyle: 'italic' }}>
                        No active jobs — click <strong style={{ color: '#22c55e' }}>+ Submit job</strong>{!hasSubmitted ? ' (or wait a moment, one is starting…)' : ''}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Inactive table */}
          <div style={{
            flex: 1,
            background: '#f8fafc',
            borderRadius: 10,
            border: '1px solid #e2e8f0',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
          }}>
            <div style={{
              padding: '8px 14px',
              background: '#ffffff',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexShrink: 0,
            }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e' }} />
              <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#334155', fontWeight: 700 }}>
                workitems_inactive
              </span>
              <span style={{ fontSize: 10, color: '#475569' }}>· finished, waiting to be polled</span>
              <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#475569', marginLeft: 'auto' }}>
                {inactiveItems.length} row{inactiveItems.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div style={{ overflow: 'auto', flex: 1 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, fontFamily: 'monospace' }}>
                <thead>
                  <tr>
                    {['id', 'status', 'finished_by', 'result'].map(col => (
                      <th key={col} style={{
                        padding: '6px 10px',
                        textAlign: 'left',
                        color: '#475569',
                        fontWeight: 500,
                        borderBottom: '1px solid #e2e8f0',
                        fontSize: 10,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        position: 'sticky',
                        top: 0,
                        background: '#f8fafc',
                      }}>
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence>
                    {inactiveItems.map(item => (
                      <motion.tr
                        key={item.id}
                        initial={{ opacity: 0, backgroundColor: 'rgba(34, 197, 94, 0.3)' }}
                        animate={{
                          opacity: 1,
                          backgroundColor: item.flashDone
                            ? 'rgba(34, 197, 94, 0.15)'
                            : 'transparent',
                        }}
                        layout
                      >
                        <td style={{ padding: '5px 10px', color: '#334155' }}>{item.shortId}…</td>
                        <td style={{ padding: '5px 10px' }}>
                          <span style={{ color: statusColors[item.status], fontWeight: 700 }}>
                            {item.status}
                          </span>
                        </td>
                        <td style={{ padding: '5px 10px', color: '#2563eb' }}>
                          {logMode === 'simple' ? item.claimedByLabel : item.claimedBy}
                        </td>
                        <td style={{ padding: '5px 10px', color: '#16a34a' }}>{item.result}</td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                  {inactiveItems.length === 0 && (
                    <tr>
                      <td colSpan={4} style={{ padding: '16px 10px', textAlign: 'center', color: '#e2e8f0', fontStyle: 'italic' }}>
                        Finished jobs land here. Their result is durable — the client can poll for it any time.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Event log */}
        <div style={{
          width: 300,
          background: '#ffffff',
          borderRadius: 10,
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
          minHeight: 0,
        }}>
          <div style={{
            padding: '8px 14px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            flexShrink: 0,
          }}>
            <span style={{ fontSize: 12 }}>📋</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#475569', fontFamily: 'monospace' }}>
              Event log
            </span>
            <div style={{ marginLeft: 'auto', display: 'flex', border: '1px solid #e2e8f0', borderRadius: 5, overflow: 'hidden' }}>
              {(['simple', 'technical'] as const).map(m => (
                <button
                  key={m}
                  onClick={() => setLogMode(m)}
                  style={{
                    padding: '3px 8px',
                    border: 'none',
                    background: logMode === m ? '#3b82f620' : '#f8fafc',
                    color: logMode === m ? '#2563eb' : '#475569',
                    cursor: 'pointer',
                    fontSize: 10,
                    fontWeight: 700,
                    fontFamily: 'monospace',
                  }}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div style={{
            flex: 1,
            overflow: 'auto',
            padding: '4px 0',
          }}>
            <AnimatePresence>
              {logs.map(log => (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, x: 10, height: 0 }}
                  animate={{ opacity: 1, x: 0, height: 'auto' }}
                  style={{
                    padding: '5px 12px',
                    borderBottom: '1px solid #f8fafc',
                    fontSize: 11,
                    lineHeight: 1.5,
                  }}
                >
                  <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start' }}>
                    <span style={{ fontSize: 13 }}>{log.icon}</span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div>
                        <span style={{ color: '#475569', fontSize: 10 }}>{log.time}</span>
                        <span style={{ color: log.color, fontWeight: 700, marginLeft: 5 }}>
                          {logMode === 'simple' ? log.actorSimple : log.actorTechnical}
                        </span>
                      </div>
                      <div style={{ color: '#334155', fontFamily: logMode === 'technical' ? 'monospace' : 'inherit', fontSize: 11, marginTop: 1 }}>
                        {logMode === 'simple' ? log.messageSimple : log.messageTechnical}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {logs.length === 0 && (
              <div style={{
                padding: 20,
                textAlign: 'center',
                color: '#e2e8f0',
                fontSize: 11,
                fontStyle: 'italic',
              }}>
                Events will appear here…
              </div>
            )}
            <div ref={logEndRef} />
          </div>
        </div>
      </div>
    </div>
  );
};
