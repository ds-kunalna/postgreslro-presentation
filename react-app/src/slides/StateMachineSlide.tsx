import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SlideProps } from '../types';

// ─── State positions ─────────────────────────────────────────────────

interface StateNode {
  id: string;
  label: string;
  x: number;
  y: number;
  color: string;
  description: string;
  terminal: boolean;
}

interface Transition {
  from: string;
  to: string;
  label: string;
  curved?: number;
}

const states: StateNode[] = [
  { id: 'queued', label: 'QUEUED', x: 140, y: 180, color: '#fbbf24', description: 'Work item inserted, waiting for a worker to claim it', terminal: false },
  { id: 'running', label: 'RUNNING', x: 420, y: 180, color: '#3b82f6', description: 'Claimed by a worker, actively being processed with periodic heartbeats', terminal: false },
  { id: 'done', label: 'DONE', x: 700, y: 80, color: '#22c55e', description: 'Successfully completed, result stored in output_data', terminal: true },
  { id: 'failed', label: 'FAILED', x: 700, y: 180, color: '#ef4444', description: 'Worker reported an error, error details stored', terminal: true },
  { id: 'canceled', label: 'CANCELED', x: 700, y: 280, color: '#a855f7', description: 'Client called CancelOperation() before completion', terminal: true },
  { id: 'expired', label: 'EXPIRED', x: 420, y: 330, color: '#f97316', description: 'Exceeded MAX_CLAIM_RETRIES or DEFAULT_LRO_LIFETIME', terminal: true },
];

const transitions: Transition[] = [
  { from: 'queued', to: 'running', label: 'ClaimWorkItem()' },
  { from: 'running', to: 'done', label: 'ReleaseOnSuccess()' },
  { from: 'running', to: 'failed', label: 'ReleaseOnError()' },
  { from: 'running', to: 'canceled', label: 'CancelOperation()' },
  { from: 'running', to: 'queued', label: 'Claim expires', curved: -70 },
  { from: 'running', to: 'expired', label: 'Max retries' },
  { from: 'queued', to: 'expired', label: 'Lifetime exceeded', curved: 50 },
];

// Actions the user can trigger from each state
const availableActions: Record<string, { label: string; icon: string; target: string; color: string; desc: string }[]> = {
  queued: [
    { label: 'Claim', icon: '🔒', target: 'running', color: '#3b82f6', desc: 'Worker claims this item' },
    { label: 'Expire', icon: '⏰', target: 'expired', color: '#f97316', desc: 'Lifetime exceeded' },
  ],
  running: [
    { label: 'Complete', icon: '✅', target: 'done', color: '#22c55e', desc: 'Task succeeds' },
    { label: 'Fail', icon: '❌', target: 'failed', color: '#ef4444', desc: 'Task errors' },
    { label: 'Cancel', icon: '🚫', target: 'canceled', color: '#a855f7', desc: 'Client cancels' },
    { label: 'Crash', icon: '💥', target: 'queued', color: '#fbbf24', desc: 'Claim expires → reclaim' },
    { label: 'Exhaust', icon: '⚠️', target: 'expired', color: '#f97316', desc: 'Max retries hit' },
  ],
};

interface HistoryEntry {
  id: number;
  from: string;
  to: string;
  action: string;
  icon: string;
  color: string;
}

let historyId = 0;

export const StateMachineSlide: React.FC<SlideProps> = ({ isActive }) => {
  const [currentState, setCurrentState] = useState('queued');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [animatingTransition, setAnimatingTransition] = useState<string | null>(null);
  const [transitionCount, setTransitionCount] = useState(0);

  const stateMap = Object.fromEntries(states.map(s => [s.id, s]));
  const currentNode = stateMap[currentState];
  const actions = availableActions[currentState] || [];

  const handleAction = (action: typeof actions[0]) => {
    historyId++;
    setHistory(prev => [...prev.slice(-10), {
      id: historyId,
      from: currentState,
      to: action.target,
      action: action.label,
      icon: action.icon,
      color: action.color,
    }]);
    setAnimatingTransition(`${currentState}-${action.target}`);
    setTransitionCount(prev => prev + 1);

    setTimeout(() => {
      setCurrentState(action.target);
      setAnimatingTransition(null);
    }, 1200);
  };

  const reset = () => {
    setCurrentState('queued');
    setHistory([]);
    setAnimatingTransition(null);
    setTransitionCount(0);
    historyId = 0;
  };

  useEffect(() => {
    if (!isActive) reset();
  // eslint-disable-next-line react-hooks/exhaustive-deps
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
          Status State Machine
        </motion.h2>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: '#475569', fontFamily: 'monospace' }}>
            transitions: {transitionCount}
          </span>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={reset}
            style={{
              padding: '6px 14px',
              borderRadius: 6,
              border: '1px solid #334155',
              background: '#1e293b',
              color: '#94a3b8',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            Reset
          </motion.button>
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', gap: 16, minHeight: 0 }}>
        {/* SVG State Machine */}
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <svg width="820" height="380" viewBox="0 0 820 380">
            {/* Transitions */}
            {transitions.map((t, i) => {
              const from = stateMap[t.from];
              const to = stateMap[t.to];
              if (!from || !to) return null;

              const dx = to.x - from.x;
              const dy = to.y - from.y;
              const len = Math.sqrt(dx * dx + dy * dy);
              const ux = dx / len;
              const uy = dy / len;
              const sx = from.x + ux * 55;
              const sy = from.y + uy * 28;
              const ex = to.x - ux * 55;
              const ey = to.y - uy * 28;
              const midX = (sx + ex) / 2;
              const midY = (sy + ey) / 2;

              const isActive = animatingTransition === `${t.from}-${t.to}`;
              const path = t.curved
                ? `M ${sx} ${sy} Q ${midX + (t.curved * -uy)} ${midY + (t.curved * ux)} ${ex} ${ey}`
                : `M ${sx} ${sy} L ${ex} ${ey}`;
              const labelX = t.curved ? midX + (t.curved * -uy * 0.4) : midX;
              const labelY = t.curved ? midY + (t.curved * ux * 0.4) - 10 : midY - 12;

              return (
                <g key={i}>
                  <defs>
                    <marker id={`arr-${i}`} markerWidth="8" markerHeight="8" refX="7" refY="4"
                      orient="auto" markerUnits="strokeWidth">
                      <polygon points="0,0 8,4 0,8" fill={isActive ? '#e2e8f0' : '#475569'} />
                    </marker>
                  </defs>
                  <path d={path} fill="none"
                    stroke={isActive ? '#e2e8f0' : '#475569'}
                    strokeWidth={isActive ? 2.5 : 1.5}
                    strokeDasharray={isActive ? '0' : '4 3'}
                    markerEnd={`url(#arr-${i})`}
                    style={{ transition: 'stroke 0.3s, stroke-width 0.3s' }}
                  />
                  {isActive && (
                    <motion.circle
                      r={5}
                      fill="#fbbf24"
                      initial={{ offsetDistance: '0%' }}
                      animate={{ offsetDistance: '100%' }}
                      style={{ offsetPath: `path('${path}')` } as any}
                      transition={{ duration: 1.0 }}
                    />
                  )}
                  <text x={labelX} y={labelY} textAnchor="middle"
                    fill={isActive ? '#e2e8f0' : '#64748b'}
                    fontSize="10" fontFamily="monospace"
                    style={{ transition: 'fill 0.3s' }}>
                    {t.label}
                  </text>
                </g>
              );
            })}

            {/* State nodes */}
            {states.map((state) => {
              const isCurrent = state.id === currentState;
              return (
                <motion.g key={state.id}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.1, type: 'spring' }}
                >
                  {/* Glow ring for current state */}
                  {isCurrent && (
                    <motion.rect
                      x={state.x - 56} y={state.y - 30}
                      width={112} height={60}
                      rx="16" ry="16"
                      fill="none" stroke={state.color}
                      animate={{
                        strokeWidth: [1.5, 3, 1.5],
                        opacity: [0.3, 0.7, 0.3],
                      }}
                      transition={{ repeat: Infinity, duration: 1.5 }}
                    />
                  )}
                  <rect
                    x={state.x - 50} y={state.y - 25}
                    width={100} height={50}
                    rx="12" ry="12"
                    fill={isCurrent ? `${state.color}30` : `${state.color}10`}
                    stroke={state.color}
                    strokeWidth={isCurrent ? 2.5 : 1.5}
                    style={{ transition: 'fill 0.3s, stroke-width 0.3s' }}
                  />
                  <circle cx={state.x - 30} cy={state.y} r={4}
                    fill={state.color}
                    opacity={isCurrent ? 1 : 0.5}
                  />
                  <text x={state.x + 4} y={state.y + 5} textAnchor="middle"
                    fill={state.color} fontSize="13" fontWeight="700" fontFamily="monospace">
                    {state.label}
                  </text>
                  {/* "current" badge */}
                  {isCurrent && (
                    <motion.g
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                    >
                      <rect x={state.x - 20} y={state.y - 40} width={40} height={16}
                        rx="4" fill={state.color} />
                      <text x={state.x} y={state.y - 28} textAnchor="middle"
                        fill="#0f172a" fontSize="9" fontWeight="700" fontFamily="monospace">
                        HERE
                      </text>
                    </motion.g>
                  )}
                  {/* Terminal badge */}
                  {state.terminal && (
                    <text x={state.x} y={state.y + 40} textAnchor="middle"
                      fill="#475569" fontSize="9" fontFamily="monospace">
                      (terminal)
                    </text>
                  )}
                </motion.g>
              );
            })}
          </svg>
        </div>

        {/* Right panel: Actions + History */}
        <div style={{ width: 260, display: 'flex', flexDirection: 'column', gap: 12, flexShrink: 0 }}>
          {/* Current state info */}
          <div style={{
            background: `${currentNode.color}15`,
            border: `1px solid ${currentNode.color}40`,
            borderRadius: 10,
            padding: 14,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <motion.div
                animate={{ boxShadow: [`0 0 0 0 ${currentNode.color}40`, `0 0 0 6px transparent`] }}
                transition={{ repeat: Infinity, duration: 1.2 }}
                style={{ width: 10, height: 10, borderRadius: '50%', background: currentNode.color }}
              />
              <span style={{ fontSize: 16, fontWeight: 700, color: currentNode.color, fontFamily: 'monospace' }}>
                {currentNode.label}
              </span>
            </div>
            <p style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.5, margin: 0 }}>
              {currentNode.description}
            </p>
          </div>

          {/* Action buttons */}
          {actions.length > 0 ? (
            <div style={{
              background: '#1e293b',
              borderRadius: 10,
              border: '1px solid #334155',
              padding: 12,
            }}>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.05em' }}>
                Trigger Transition
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {actions.map(action => (
                  <motion.button
                    key={action.label}
                    whileHover={{ scale: 1.02, backgroundColor: `${action.color}20` }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleAction(action)}
                    disabled={animatingTransition !== null}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      border: `1px solid ${action.color}40`,
                      background: `${action.color}10`,
                      color: action.color,
                      cursor: animatingTransition ? 'not-allowed' : 'pointer',
                      fontSize: 12,
                      fontWeight: 600,
                      fontFamily: 'monospace',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      textAlign: 'left',
                      opacity: animatingTransition ? 0.5 : 1,
                    }}
                  >
                    <span style={{ fontSize: 14 }}>{action.icon}</span>
                    <div>
                      <div>{action.label}</div>
                      <div style={{ fontSize: 10, color: '#64748b', fontWeight: 400 }}>{action.desc}</div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>
          ) : (
            <div style={{
              background: '#1e293b',
              borderRadius: 10,
              border: '1px solid #334155',
              padding: 16,
              textAlign: 'center',
            }}>
              <div style={{ fontSize: 13, color: '#64748b', marginBottom: 8 }}>
                Terminal state reached
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={reset}
                style={{
                  padding: '8px 16px',
                  borderRadius: 8,
                  border: '2px solid #3b82f6',
                  background: '#3b82f620',
                  color: '#93c5fd',
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 700,
                  fontFamily: 'monospace',
                }}
              >
                ↺ Start Over
              </motion.button>
            </div>
          )}

          {/* Transition history */}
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
              padding: '8px 12px',
              borderBottom: '1px solid #334155',
              fontSize: 11,
              color: '#64748b',
              fontWeight: 600,
              textTransform: 'uppercase',
            }}>
              Transition History
            </div>
            <div style={{ flex: 1, overflow: 'auto', padding: '4px 0' }}>
              <AnimatePresence>
                {history.map(h => (
                  <motion.div
                    key={h.id}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    style={{
                      padding: '6px 12px',
                      borderBottom: '1px solid #1e293b',
                      fontSize: 11,
                    }}
                  >
                    <span>{h.icon}</span>
                    <span style={{ color: stateMap[h.from]?.color || '#94a3b8', fontWeight: 600, fontFamily: 'monospace', marginLeft: 6 }}>
                      {h.from}
                    </span>
                    <span style={{ color: '#475569', margin: '0 6px' }}>→</span>
                    <span style={{ color: stateMap[h.to]?.color || '#94a3b8', fontWeight: 600, fontFamily: 'monospace' }}>
                      {h.to}
                    </span>
                    <span style={{ color: '#475569', marginLeft: 6, fontSize: 10 }}>({h.action})</span>
                  </motion.div>
                ))}
              </AnimatePresence>
              {history.length === 0 && (
                <div style={{ padding: 16, textAlign: 'center', color: '#334155', fontSize: 11, fontStyle: 'italic' }}>
                  Click an action to transition
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
