import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SlideProps } from '../types';

// ─── Types ───────────────────────────────────────────────────────────

type ItemStatus = 'queued' | 'running' | 'done' | 'failed' | 'expired';

interface SimWorkItem {
  id: string;
  shortId: string;
  status: ItemStatus;
  createdAt: number;
  claimedBy: string | null;
  claimedUntil: number | null;
  claimedCount: number;
  progress: number; // 0-100
  processingDuration: number; // ms total
  table: 'active' | 'inactive';
  result: string | null;
  flashClaimed?: boolean;
  flashDone?: boolean;
  flashFailed?: boolean;
}

type WorkerStatus = 'idle' | 'claiming' | 'processing' | 'crashed' | 'releasing';

interface SimWorker {
  id: string;
  name: string;
  status: WorkerStatus;
  currentItemId: string | null;
  progress: number;
  claimRenewals: number;
  crashedAt: number | null;
}

interface LogEntry {
  id: number;
  time: string;
  actor: string;
  message: string;
  color: string;
  icon: string;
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
  return 8000 + Math.random() * 12000; // 8-20 seconds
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

// ─── Component ───────────────────────────────────────────────────────

export const SimulationSlide: React.FC<SlideProps> = ({ isActive }) => {
  const [items, setItems] = useState<SimWorkItem[]>([]);
  const [workers, setWorkers] = useState<SimWorker[]>([
    { id: 'w1', name: 'worker-pod-a1b2', status: 'idle', currentItemId: null, progress: 0, claimRenewals: 0, crashedAt: null },
    { id: 'w2', name: 'worker-pod-c3d4', status: 'idle', currentItemId: null, progress: 0, claimRenewals: 0, crashedAt: null },
    { id: 'w3', name: 'worker-pod-e5f6', status: 'idle', currentItemId: null, progress: 0, claimRenewals: 0, crashedAt: null },
  ]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [stats, setStats] = useState({ submitted: 0, completed: 0, failed: 0, crashed: 0 });

  const itemsRef = useRef(items);
  const workersRef = useRef(workers);
  const logsRef = useRef(logs);
  const statsRef = useRef(stats);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const logEndRef = useRef<HTMLDivElement>(null);

  itemsRef.current = items;
  workersRef.current = workers;
  logsRef.current = logs;
  statsRef.current = stats;

  const addLog = useCallback((actor: string, message: string, color: string, icon: string) => {
    logCounter++;
    const entry: LogEntry = { id: logCounter, time: shortTime(), actor, message, color, icon };
    setLogs(prev => [...prev.slice(-50), entry]);
  }, []);

  // ─── Submit a new request ──────────────────────────────────────────

  const submitRequest = useCallback(() => {
    const id = makeId();
    const shortId = id.substring(0, 8);
    const item: SimWorkItem = {
      id,
      shortId,
      status: 'queued',
      createdAt: Date.now(),
      claimedBy: null,
      claimedUntil: null,
      claimedCount: 0,
      progress: 0,
      processingDuration: randomDuration(),
      table: 'active',
      result: null,
    };
    setItems(prev => [...prev, item]);
    setStats(prev => ({ ...prev, submitted: prev.submitted + 1 }));
    addLog('Client', `Compute() → enqueued ${shortId}`, '#22c55e', '📥');
  }, [addLog]);

  // ─── Crash a worker ────────────────────────────────────────────────

  const crashWorker = useCallback((workerId: string) => {
    const w = workersRef.current.find(w => w.id === workerId);
    if (!w || w.status === 'crashed' || w.status === 'idle') return;

    const itemId = w.currentItemId;
    addLog(w.name, 'POD CRASHED! Claim will expire...', '#ef4444', '💥');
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
            ? { ...it, status: 'queued' as ItemStatus, claimedBy: null, claimedUntil: null, progress: 0, flashClaimed: false }
            : it
        ));
        addLog('System', `Claim expired on ${itemId.substring(0, 8)} — available for reclaim`, '#f97316', '⏰');
      }, 4000);

      // Recover the worker after a bit
      setTimeout(() => {
        setWorkers(prev => prev.map(wk =>
          wk.id === workerId && wk.status === 'crashed'
            ? { ...wk, status: 'idle' as WorkerStatus, crashedAt: null, claimRenewals: 0 }
            : wk
        ));
        addLog(w.name, 'Pod restarted, rejoining worker pool', '#22c55e', '🔄');
      }, 8000);
    }
  }, [addLog]);

  // ─── Simulation tick (runs every 200ms) ────────────────────────────

  useEffect(() => {
    if (!isActive) return;

    tickRef.current = setInterval(() => {
      const currentItems = itemsRef.current;
      const currentWorkers = workersRef.current;

      // Phase 1: Idle workers try to claim queued items
      const queuedItems = currentItems.filter(i => i.status === 'queued' && i.table === 'active');
      const idleWorkers = currentWorkers.filter(w => w.status === 'idle');

      if (queuedItems.length > 0 && idleWorkers.length > 0) {
        const item = queuedItems[0];
        const worker = idleWorkers[0];

        // Start claiming animation
        setWorkers(prev => prev.map(w =>
          w.id === worker.id
            ? { ...w, status: 'claiming' as WorkerStatus, currentItemId: item.id }
            : w
        ));

        // After a short delay, complete the claim
        setTimeout(() => {
          setItems(prev => prev.map(i =>
            i.id === item.id && i.status === 'queued'
              ? {
                  ...i,
                  status: 'running' as ItemStatus,
                  claimedBy: worker.name,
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
          addLog(worker.name, `Claimed ${item.shortId} (FOR UPDATE SKIP LOCKED)`, '#3b82f6', '🔒');

          // Clear flash after a moment
          setTimeout(() => {
            setItems(prev => prev.map(i =>
              i.id === item.id ? { ...i, flashClaimed: false } : i
            ));
          }, 1500);
        }, 1200);
      }

      // Phase 2: Processing workers advance progress
      currentWorkers.forEach(worker => {
        if (worker.status === 'processing' && worker.currentItemId) {
          const item = currentItems.find(i => i.id === worker.currentItemId);
          if (!item || item.status !== 'running') return;

          const increment = (200 / item.processingDuration) * 100;
          const newProgress = Math.min(item.progress + increment, 100);

          setItems(prev => prev.map(i =>
            i.id === item.id ? { ...i, progress: newProgress } : i
          ));
          setWorkers(prev => prev.map(w =>
            w.id === worker.id ? { ...w, progress: newProgress } : w
          ));

          // Claim renewal at ~40% and ~75%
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
            addLog(worker.name, `RefreshClaim() on ${item.shortId} — heartbeat`, '#8b5cf6', '💓');
          }

          // Completion
          if (newProgress >= 100) {
            setWorkers(prev => prev.map(w =>
              w.id === worker.id
                ? { ...w, status: 'releasing' as WorkerStatus }
                : w
            ));
            addLog(worker.name, `Processing complete for ${item.shortId}, releasing...`, '#22c55e', '✨');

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
              addLog(worker.name, `ReleaseOnSuccess(${item.shortId}) → moved to inactive`, '#22c55e', '✅');

              setTimeout(() => {
                setItems(prev => prev.map(i =>
                  i.id === item.id ? { ...i, flashDone: false } : i
                ));
              }, 2000);
            }, 1500);
          }
        }
      });
    }, 200);

    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [isActive, addLog]);

  // Auto-scroll logs
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Reset on deactivate
  useEffect(() => {
    if (!isActive) {
      setItems([]);
      setWorkers(prev => prev.map(w => ({
        ...w, status: 'idle' as WorkerStatus, currentItemId: null, progress: 0, claimRenewals: 0, crashedAt: null,
      })));
      setLogs([]);
      setStats({ submitted: 0, completed: 0, failed: 0, crashed: 0 });
      itemCounter = 0;
      logCounter = 0;
    }
  }, [isActive]);

  if (!isActive) return null;

  const activeItems = items.filter(i => i.table === 'active');
  const inactiveItems = items.filter(i => i.table === 'inactive');

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      padding: '20px 30px',
      gap: 12,
    }}>
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <motion.h2
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          style={{ fontSize: 26, fontWeight: 700, color: '#e2e8f0', margin: 0 }}
        >
          Live Simulation
        </motion.h2>

        <div style={{ display: 'flex', gap: 10 }}>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={submitRequest}
            style={{
              padding: '8px 20px',
              borderRadius: 8,
              border: '2px solid #22c55e',
              background: '#22c55e20',
              color: '#22c55e',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 700,
              fontFamily: 'monospace',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <span style={{ fontSize: 16 }}>+</span> Submit Request
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => { submitRequest(); setTimeout(submitRequest, 100); setTimeout(submitRequest, 200); }}
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              border: '1px solid #3b82f6',
              background: '#3b82f620',
              color: '#93c5fd',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 600,
              fontFamily: 'monospace',
            }}
          >
            Burst x3
          </motion.button>
        </div>
      </div>

      {/* Stats bar */}
      <div style={{ display: 'flex', gap: 16 }}>
        {[
          { label: 'Submitted', value: stats.submitted, color: '#94a3b8' },
          { label: 'In Queue', value: activeItems.filter(i => i.status === 'queued').length, color: '#fbbf24' },
          { label: 'Processing', value: activeItems.filter(i => i.status === 'running').length, color: '#3b82f6' },
          { label: 'Completed', value: stats.completed, color: '#22c55e' },
          { label: 'Crashes', value: stats.crashed, color: '#ef4444' },
        ].map(s => (
          <div key={s.label} style={{
            padding: '6px 14px',
            background: '#1e293b',
            borderRadius: 8,
            border: '1px solid #334155',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: s.color }} />
            <span style={{ fontSize: 11, color: '#64748b' }}>{s.label}</span>
            <span style={{ fontSize: 15, fontWeight: 700, color: s.color, fontFamily: 'monospace' }}>{s.value}</span>
          </div>
        ))}
      </div>

      {/* Main layout: workers + tables + logs */}
      <div style={{ flex: 1, display: 'flex', gap: 12, minHeight: 0 }}>
        {/* Left column: Worker pool */}
        <div style={{ width: 220, display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0 }}>
          <div style={{
            fontSize: 12,
            fontWeight: 600,
            color: '#64748b',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            padding: '0 4px',
          }}>
            Worker Pool
          </div>
          {workers.map(worker => (
            <motion.div
              key={worker.id}
              layout
              style={{
                background: '#1e293b',
                borderRadius: 10,
                border: `1px solid ${workerStatusColors[worker.status]}40`,
                padding: 12,
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {/* Crash button */}
              {(worker.status === 'processing' || worker.status === 'claiming') && (
                <motion.button
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => crashWorker(worker.id)}
                  style={{
                    position: 'absolute',
                    top: 6,
                    right: 6,
                    width: 22,
                    height: 22,
                    borderRadius: 4,
                    border: '1px solid #ef444450',
                    background: '#ef444420',
                    color: '#ef4444',
                    cursor: 'pointer',
                    fontSize: 11,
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
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    flexShrink: 0,
                  }}
                />
                <span style={{
                  fontSize: 11,
                  fontFamily: 'monospace',
                  color: '#cbd5e1',
                  fontWeight: 600,
                }}>
                  {worker.name}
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
                {worker.status === 'crashed' ? '💥 CRASHED' : worker.status}
                {worker.claimRenewals > 0 && worker.status === 'processing' && (
                  <span style={{ color: '#8b5cf6', marginLeft: 6, textTransform: 'none' }}>
                    ♥ {worker.claimRenewals}
                  </span>
                )}
              </div>

              {/* Progress bar */}
              {worker.status === 'processing' && (
                <div style={{
                  width: '100%',
                  height: 4,
                  background: '#334155',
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
                  color: '#64748b',
                  fontFamily: 'monospace',
                  marginTop: 4,
                }}>
                  → {worker.currentItemId.substring(0, 8)}... ({Math.round(worker.progress)}%)
                </div>
              )}
            </motion.div>
          ))}

          {/* Legend */}
          <div style={{
            marginTop: 'auto',
            padding: 10,
            background: '#0f172a',
            borderRadius: 8,
            border: '1px solid #334155',
          }}>
            <div style={{ fontSize: 10, color: '#475569', marginBottom: 6, fontWeight: 600 }}>
              CLICK ✕ TO CRASH
            </div>
            <div style={{ fontSize: 10, color: '#475569', lineHeight: 1.6 }}>
              Crashed worker's claim expires. Another worker reclaims the item automatically.
            </div>
          </div>
        </div>

        {/* Center: Database tables */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
          {/* Active table */}
          <div style={{
            flex: 1,
            background: '#1e293b',
            borderRadius: 10,
            border: '1px solid #334155',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}>
            <div style={{
              padding: '8px 14px',
              background: '#0f172a',
              borderBottom: '1px solid #334155',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexShrink: 0,
            }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#3b82f6' }} />
              <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#94a3b8', fontWeight: 600 }}>
                workitems_active
              </span>
              <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#475569', marginLeft: 'auto' }}>
                {activeItems.length} row{activeItems.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div style={{ overflow: 'auto', flex: 1 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, fontFamily: 'monospace' }}>
                <thead>
                  <tr>
                    {['id', 'status', 'claimed_by', 'progress', 'claimed_count'].map(col => (
                      <th key={col} style={{
                        padding: '6px 10px',
                        textAlign: 'left',
                        color: '#475569',
                        fontWeight: 500,
                        borderBottom: '1px solid #334155',
                        fontSize: 10,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        position: 'sticky',
                        top: 0,
                        background: '#1e293b',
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
                        <td style={{ padding: '5px 10px', color: '#cbd5e1' }}>{item.shortId}...</td>
                        <td style={{ padding: '5px 10px' }}>
                          <span style={{
                            color: statusColors[item.status],
                            fontWeight: 600,
                          }}>
                            {item.status}
                          </span>
                        </td>
                        <td style={{ padding: '5px 10px', color: item.claimedBy ? '#93c5fd' : '#475569' }}>
                          {item.claimedBy || '—'}
                        </td>
                        <td style={{ padding: '5px 10px' }}>
                          {item.status === 'running' ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <div style={{
                                width: 50,
                                height: 4,
                                background: '#334155',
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
                              <span style={{ color: '#64748b', fontSize: 10 }}>
                                {Math.round(item.progress)}%
                              </span>
                            </div>
                          ) : (
                            <span style={{ color: '#475569' }}>—</span>
                          )}
                        </td>
                        <td style={{ padding: '5px 10px', color: '#94a3b8' }}>{item.claimedCount}</td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                  {activeItems.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ padding: '16px 10px', textAlign: 'center', color: '#334155', fontStyle: 'italic' }}>
                        No active items — click "Submit Request"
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
            background: '#1e293b',
            borderRadius: 10,
            border: '1px solid #334155',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}>
            <div style={{
              padding: '8px 14px',
              background: '#0f172a',
              borderBottom: '1px solid #334155',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexShrink: 0,
            }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e' }} />
              <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#94a3b8', fontWeight: 600 }}>
                workitems_inactive
              </span>
              <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#475569', marginLeft: 'auto' }}>
                {inactiveItems.length} row{inactiveItems.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div style={{ overflow: 'auto', flex: 1 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, fontFamily: 'monospace' }}>
                <thead>
                  <tr>
                    {['id', 'status', 'claimed_by', 'result', 'claimed_count'].map(col => (
                      <th key={col} style={{
                        padding: '6px 10px',
                        textAlign: 'left',
                        color: '#475569',
                        fontWeight: 500,
                        borderBottom: '1px solid #334155',
                        fontSize: 10,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        position: 'sticky',
                        top: 0,
                        background: '#1e293b',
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
                        <td style={{ padding: '5px 10px', color: '#cbd5e1' }}>{item.shortId}...</td>
                        <td style={{ padding: '5px 10px' }}>
                          <span style={{ color: statusColors[item.status], fontWeight: 600 }}>
                            {item.status}
                          </span>
                        </td>
                        <td style={{ padding: '5px 10px', color: '#93c5fd' }}>{item.claimedBy}</td>
                        <td style={{ padding: '5px 10px', color: '#86efac' }}>{item.result}</td>
                        <td style={{ padding: '5px 10px', color: '#94a3b8' }}>{item.claimedCount}</td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                  {inactiveItems.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ padding: '16px 10px', textAlign: 'center', color: '#334155', fontStyle: 'italic' }}>
                        Completed items will appear here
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
          width: 280,
          background: '#0f172a',
          borderRadius: 10,
          border: '1px solid #334155',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
        }}>
          <div style={{
            padding: '8px 14px',
            borderBottom: '1px solid #334155',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            flexShrink: 0,
          }}>
            <span style={{ fontSize: 12 }}>📋</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', fontFamily: 'monospace' }}>
              Event Log
            </span>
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
                    padding: '4px 12px',
                    borderBottom: '1px solid #1e293b',
                    fontSize: 10,
                    lineHeight: 1.5,
                  }}
                >
                  <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                    <span>{log.icon}</span>
                    <div>
                      <span style={{ color: '#475569' }}>{log.time}</span>
                      <span style={{ color: log.color, fontWeight: 600, marginLeft: 4 }}>{log.actor}</span>
                      <div style={{ color: '#94a3b8', fontFamily: 'monospace' }}>{log.message}</div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {logs.length === 0 && (
              <div style={{
                padding: 20,
                textAlign: 'center',
                color: '#334155',
                fontSize: 11,
                fontStyle: 'italic',
              }}>
                Events will appear here...
              </div>
            )}
            <div ref={logEndRef} />
          </div>
        </div>
      </div>
    </div>
  );
};
