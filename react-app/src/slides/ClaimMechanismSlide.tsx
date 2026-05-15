import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SlideProps } from '../types';
import { CodeBlock } from '../components/CodeBlock';

// ─── Types ───────────────────────────────────────────────────────────

interface QueueItem {
  id: string;
  status: 'queued' | 'locked' | 'claimed';
  claimedBy: string | null;
}

interface RaceWorker {
  id: string;
  name: string;
  color: string;
  state: 'waiting' | 'scanning' | 'locking' | 'claimed' | 'skipped';
  targetItem: string | null;
  message: string;
}

interface RaceEvent {
  id: number;
  worker: string;
  color: string;
  message: string;
  icon: string;
}

let raceEventId = 0;

const claimSQL = `-- The magic: FOR UPDATE SKIP LOCKED
UPDATE workitems_active
SET status     = 'running',
    claimed_at = NOW(),
    claimed_count = claimed_count + 1,
    claimed_until = NOW() + interval '300s',
    claimed_by = $worker_id
WHERE id = (
  SELECT id FROM workitems_active
  WHERE expires_at > NOW()
    AND (
      status = 'queued'
      OR (status = 'running'
          AND NOW() > claimed_until
          AND claimed_count < $max_retries)
    )
  ORDER BY created_at ASC
  FOR UPDATE SKIP LOCKED
  LIMIT 1
)
RETURNING *;`;

export const ClaimMechanismSlide: React.FC<SlideProps> = ({ isActive }) => {
  const [queueItems, setQueueItems] = useState<QueueItem[]>([
    { id: 'item-001', status: 'queued', claimedBy: null },
    { id: 'item-002', status: 'queued', claimedBy: null },
    { id: 'item-003', status: 'queued', claimedBy: null },
  ]);
  const [workers, setWorkers] = useState<RaceWorker[]>([
    { id: 'w1', name: 'worker-A', color: '#22c55e', state: 'waiting', targetItem: null, message: 'Idle — waiting to claim' },
    { id: 'w2', name: 'worker-B', color: '#3b82f6', state: 'waiting', targetItem: null, message: 'Idle — waiting to claim' },
    { id: 'w3', name: 'worker-C', color: '#f43f5e', state: 'waiting', targetItem: null, message: 'Idle — waiting to claim' },
  ]);
  const [events, setEvents] = useState<RaceEvent[]>([]);
  const [racing, setRacing] = useState(false);
  const [highlightLine, setHighlightLine] = useState<number[]>([]);

  const addEvent = useCallback((worker: string, color: string, message: string, icon: string) => {
    raceEventId++;
    setEvents(prev => [...prev.slice(-15), { id: raceEventId, worker, color, message, icon }]);
  }, []);

  const runRace = useCallback(() => {
    if (racing) return;
    setRacing(true);

    // Reset
    setQueueItems([
      { id: 'item-001', status: 'queued', claimedBy: null },
      { id: 'item-002', status: 'queued', claimedBy: null },
      { id: 'item-003', status: 'queued', claimedBy: null },
    ]);
    setWorkers(prev => prev.map(w => ({ ...w, state: 'waiting' as const, targetItem: null, message: 'Starting claim race...' })));
    setEvents([]);
    raceEventId = 0;

    // Step 1: All workers start scanning
    setTimeout(() => {
      setHighlightLine([10, 11, 12, 13, 14, 15, 16]);
      setWorkers(prev => prev.map(w => ({ ...w, state: 'scanning' as const, message: 'SELECT id FROM workitems_active WHERE status=queued...' })));
      addEvent('All workers', '#94a3b8', 'Begin concurrent SELECT scan', '🔍');
    }, 1000);

    // Step 2: Worker A locks item-001
    setTimeout(() => {
      setHighlightLine([17]);
      setWorkers(prev => prev.map(w =>
        w.id === 'w1' ? { ...w, state: 'locking' as const, targetItem: 'item-001', message: 'FOR UPDATE → locking item-001' } : w
      ));
      setQueueItems(prev => prev.map(i => i.id === 'item-001' ? { ...i, status: 'locked' } : i));
      addEvent('worker-A', '#22c55e', 'FOR UPDATE locks item-001 (row lock acquired)', '🔒');
    }, 3000);

    // Step 3: Worker B tries item-001, sees lock, SKIP LOCKED to item-002
    setTimeout(() => {
      setHighlightLine([17, 18]);
      setWorkers(prev => prev.map(w =>
        w.id === 'w2' ? { ...w, state: 'locking' as const, targetItem: 'item-001', message: 'item-001 locked! SKIP LOCKED → trying item-002' } : w
      ));
      addEvent('worker-B', '#3b82f6', 'item-001 locked → SKIP LOCKED → moving to item-002', '⏭️');
    }, 5000);

    setTimeout(() => {
      setWorkers(prev => prev.map(w =>
        w.id === 'w2' ? { ...w, targetItem: 'item-002', message: 'FOR UPDATE → locking item-002' } : w
      ));
      setQueueItems(prev => prev.map(i => i.id === 'item-002' ? { ...i, status: 'locked' } : i));
      addEvent('worker-B', '#3b82f6', 'FOR UPDATE locks item-002 (row lock acquired)', '🔒');
    }, 7000);

    // Step 4: Worker C skips both, gets item-003
    setTimeout(() => {
      setWorkers(prev => prev.map(w =>
        w.id === 'w3' ? { ...w, state: 'locking' as const, targetItem: 'item-001', message: 'item-001 locked! item-002 locked! SKIP LOCKED → item-003' } : w
      ));
      addEvent('worker-C', '#f43f5e', 'item-001 locked, item-002 locked → SKIP LOCKED → item-003', '⏭️');
    }, 9000);

    setTimeout(() => {
      setWorkers(prev => prev.map(w =>
        w.id === 'w3' ? { ...w, targetItem: 'item-003', message: 'FOR UPDATE → locking item-003' } : w
      ));
      setQueueItems(prev => prev.map(i => i.id === 'item-003' ? { ...i, status: 'locked' } : i));
      addEvent('worker-C', '#f43f5e', 'FOR UPDATE locks item-003 (row lock acquired)', '🔒');
    }, 11000);

    // Step 5: All workers commit their claims
    setTimeout(() => {
      setHighlightLine([2, 3, 4, 5, 6, 7]);
      setWorkers(prev => prev.map(w => ({
        ...w,
        state: 'claimed' as const,
        message: `CLAIMED ${w.id === 'w1' ? 'item-001' : w.id === 'w2' ? 'item-002' : 'item-003'}!`,
      })));
      setQueueItems([
        { id: 'item-001', status: 'claimed', claimedBy: 'worker-A' },
        { id: 'item-002', status: 'claimed', claimedBy: 'worker-B' },
        { id: 'item-003', status: 'claimed', claimedBy: 'worker-C' },
      ]);
      addEvent('All workers', '#22c55e', 'UPDATE SET status=running — all claims committed!', '✅');
      addEvent('System', '#fbbf24', 'Zero conflicts, zero waits, zero deadlocks', '🎯');
      setRacing(false);
    }, 13500);
  }, [racing, addEvent]);

  useEffect(() => {
    if (!isActive) {
      setRacing(false);
      setHighlightLine([]);
      setQueueItems([
        { id: 'item-001', status: 'queued', claimedBy: null },
        { id: 'item-002', status: 'queued', claimedBy: null },
        { id: 'item-003', status: 'queued', claimedBy: null },
      ]);
      setWorkers(prev => prev.map(w => ({ ...w, state: 'waiting' as const, targetItem: null, message: 'Idle — waiting to claim' })));
      setEvents([]);
      raceEventId = 0;
    }
  }, [isActive]);

  if (!isActive) return null;

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      padding: '30px 40px',
      gap: 12,
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <motion.h2
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          style={{ fontSize: 30, fontWeight: 700, color: '#e2e8f0', margin: 0 }}
        >
          The Claim Mechanism
        </motion.h2>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={runRace}
          disabled={racing}
          style={{
            padding: '8px 20px',
            borderRadius: 8,
            border: '2px solid #fbbf24',
            background: racing ? '#334155' : '#fbbf2420',
            color: racing ? '#64748b' : '#fbbf24',
            cursor: racing ? 'not-allowed' : 'pointer',
            fontSize: 13,
            fontWeight: 700,
            fontFamily: 'monospace',
          }}
        >
          {racing ? '● Race running...' : '▶ Run Claim Race'}
        </motion.button>
      </div>

      <div style={{ flex: 1, display: 'flex', gap: 16, minHeight: 0 }}>
        {/* Left: SQL */}
        <div style={{ flex: 1, overflow: 'auto' }}>
          <CodeBlock
            code={claimSQL}
            language="sql"
            title="repository.go — ClaimWorkItem"
            highlightLines={highlightLine}
            fontSize={11}
          />
        </div>

        {/* Right: Race visualization */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Queue items */}
          <div style={{
            background: '#1e293b',
            borderRadius: 10,
            border: '1px solid #334155',
            padding: 14,
          }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', marginBottom: 10, letterSpacing: '0.05em' }}>
              Work Items Queue
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              {queueItems.map(item => (
                <motion.div
                  key={item.id}
                  layout
                  animate={{
                    borderColor: item.status === 'locked' ? '#fbbf24' :
                                item.status === 'claimed' ? '#22c55e' : '#334155',
                    background: item.status === 'locked' ? '#fbbf2415' :
                               item.status === 'claimed' ? '#22c55e15' : '#0f172a',
                  }}
                  style={{
                    flex: 1,
                    padding: 12,
                    borderRadius: 8,
                    border: '2px solid',
                    textAlign: 'center',
                    transition: 'border-color 0.3s, background 0.3s',
                  }}
                >
                  <div style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: '#cbd5e1' }}>
                    {item.id}
                  </div>
                  <div style={{
                    fontSize: 11,
                    fontWeight: 600,
                    fontFamily: 'monospace',
                    marginTop: 4,
                    color: item.status === 'queued' ? '#fbbf24' :
                           item.status === 'locked' ? '#f97316' :
                           '#22c55e',
                  }}>
                    {item.status === 'locked' && '🔒 '}{item.status.toUpperCase()}
                  </div>
                  {item.claimedBy && (
                    <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>
                      → {item.claimedBy}
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </div>

          {/* Workers */}
          <div style={{
            background: '#1e293b',
            borderRadius: 10,
            border: '1px solid #334155',
            padding: 14,
          }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', marginBottom: 10, letterSpacing: '0.05em' }}>
              Concurrent Workers
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {workers.map(worker => (
                <motion.div
                  key={worker.id}
                  layout
                  animate={{
                    borderColor: worker.state === 'claimed' ? `${worker.color}60` :
                                worker.state === 'locking' ? '#fbbf2460' : '#33415580',
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 12px',
                    background: '#0f172a',
                    borderRadius: 8,
                    border: '1px solid',
                    transition: 'border-color 0.3s',
                  }}
                >
                  <motion.div
                    animate={{
                      background: worker.state === 'claimed' ? worker.color :
                                 worker.state === 'scanning' ? '#fbbf24' :
                                 worker.state === 'locking' ? '#f97316' :
                                 '#475569',
                      boxShadow: worker.state === 'scanning' || worker.state === 'locking'
                        ? [`0 0 0 0 ${worker.color}40`, `0 0 0 5px transparent`]
                        : 'none',
                    }}
                    transition={{
                      boxShadow: (worker.state === 'scanning' || worker.state === 'locking') ? { repeat: Infinity, duration: 0.6 } : {},
                    }}
                    style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0 }}
                  />
                  <span style={{
                    fontSize: 12,
                    fontFamily: 'monospace',
                    fontWeight: 700,
                    color: worker.color,
                    minWidth: 80,
                  }}>
                    {worker.name}
                  </span>
                  <span style={{ fontSize: 11, color: '#94a3b8', fontFamily: 'monospace', flex: 1 }}>
                    {worker.message}
                  </span>
                  {worker.state === 'claimed' && (
                    <span style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: '#22c55e',
                      background: '#22c55e15',
                      padding: '2px 8px',
                      borderRadius: 4,
                    }}>
                      CLAIMED
                    </span>
                  )}
                </motion.div>
              ))}
            </div>
          </div>

          {/* Event log */}
          <div style={{
            flex: 1,
            background: '#0f172a',
            borderRadius: 10,
            border: '1px solid #334155',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}>
            <div style={{
              padding: '6px 12px',
              borderBottom: '1px solid #334155',
              fontSize: 11,
              fontWeight: 600,
              color: '#64748b',
              textTransform: 'uppercase',
            }}>
              Race Events
            </div>
            <div style={{ flex: 1, overflow: 'auto', padding: '2px 0' }}>
              <AnimatePresence>
                {events.map(ev => (
                  <motion.div
                    key={ev.id}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    style={{
                      padding: '4px 12px',
                      borderBottom: '1px solid #1e293b',
                      fontSize: 10,
                      display: 'flex',
                      gap: 6,
                      alignItems: 'flex-start',
                    }}
                  >
                    <span>{ev.icon}</span>
                    <span style={{ color: ev.color, fontWeight: 600, fontFamily: 'monospace' }}>{ev.worker}</span>
                    <span style={{ color: '#94a3b8' }}>{ev.message}</span>
                  </motion.div>
                ))}
              </AnimatePresence>
              {events.length === 0 && (
                <div style={{ padding: 16, textAlign: 'center', color: '#334155', fontSize: 11, fontStyle: 'italic' }}>
                  Click "Run Claim Race" to see FOR UPDATE SKIP LOCKED in action
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
