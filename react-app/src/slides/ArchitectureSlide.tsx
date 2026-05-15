import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SlideProps } from '../types';

// ─── Waypoints for data flow paths ──────────────────────────────────

// Compute path: Client → Handler → Service → Repository → PostgreSQL
const computePath = [
  { x: 160, y: 200 },  // exit Client
  { x: 230, y: 200 },  // enter Service (skip handler visually, goes through)
  { x: 310, y: 242 },  // exit Service bottom
  { x: 310, y: 290 },  // enter Repository
  { x: 392, y: 330 },  // exit Repository
  { x: 500, y: 310 },  // enter PostgreSQL
];

// Claim path: PostgreSQL → Worker
const claimPath = [
  { x: 590, y: 260 },  // exit PostgreSQL top-right
  { x: 680, y: 220 },  // mid
  { x: 740, y: 200 },  // enter Worker
];

// Release path: Worker → PostgreSQL
const releasePath = [
  { x: 740, y: 220 },  // exit Worker bottom
  { x: 680, y: 280 },  // mid
  { x: 590, y: 310 },  // enter PostgreSQL
];

// Response path: PostgreSQL → Repository → Service → Client
const responsePath = [
  { x: 500, y: 310 },
  { x: 392, y: 330 },
  { x: 310, y: 290 },
  { x: 310, y: 242 },
  { x: 230, y: 200 },
  { x: 160, y: 200 },
];

interface Particle {
  id: number;
  path: { x: number; y: number }[];
  color: string;
  label: string;
  startTime: number;
  duration: number;
}

interface FlowEvent {
  id: number;
  time: string;
  label: string;
  color: string;
  icon: string;
}

let particleId = 0;
let eventId = 0;

// ─── Static Box ─────────────────────────────────────────────────────

const Box: React.FC<{
  label: string; sublabel?: string; color: string;
  x: number; y: number; w: number; h: number; delay: number;
  icon?: string; glowing?: boolean;
}> = ({ label, sublabel, color, x, y, w, h, delay, icon, glowing }) => (
  <motion.g
    initial={{ opacity: 0, scale: 0.8 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ delay, duration: 0.4, type: 'spring' }}
  >
    {glowing && (
      <motion.rect
        x={x - 3} y={y - 3} width={w + 6} height={h + 6}
        rx="14" ry="14" fill="none" stroke={color}
        strokeWidth="2"
        animate={{ opacity: [0.3, 0.8, 0.3], strokeWidth: [1, 3, 1] }}
        transition={{ repeat: Infinity, duration: 1.5 }}
      />
    )}
    <rect x={x} y={y} width={w} height={h} rx="12" ry="12"
      fill={`${color}15`} stroke={color} strokeWidth="2" />
    {icon && (
      <text x={x + w / 2} y={y + 28} textAnchor="middle" fontSize="20" fill={color}>{icon}</text>
    )}
    <text x={x + w / 2} y={y + (icon ? 50 : h / 2 - 4)} textAnchor="middle"
      fill={color} fontSize="14" fontWeight="600" fontFamily="Inter, sans-serif">{label}</text>
    {sublabel && (
      <text x={x + w / 2} y={y + (icon ? 68 : h / 2 + 16)} textAnchor="middle"
        fill={`${color}99`} fontSize="11" fontFamily="Inter, sans-serif">{sublabel}</text>
    )}
  </motion.g>
);

const StaticArrow: React.FC<{
  x1: number; y1: number; x2: number; y2: number;
  label?: string; delay: number; color?: string;
}> = ({ x1, y1, x2, y2, label, delay, color = '#475569' }) => {
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const hl = 8;
  return (
    <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay, duration: 0.3 }}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth="1.5" strokeDasharray="4 3" />
      <polygon
        points={`${x2},${y2} ${x2 - hl * Math.cos(angle - 0.4)},${y2 - hl * Math.sin(angle - 0.4)} ${x2 - hl * Math.cos(angle + 0.4)},${y2 - hl * Math.sin(angle + 0.4)}`}
        fill={color} />
      {label && (
        <text x={midX} y={midY - 8} textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="monospace">{label}</text>
      )}
    </motion.g>
  );
};

// ─── Animated particle on a path ────────────────────────────────────

const AnimatedParticle: React.FC<{ particle: Particle; now: number }> = ({ particle, now }) => {
  const elapsed = now - particle.startTime;
  const t = Math.min(elapsed / particle.duration, 1);
  const path = particle.path;

  if (t >= 1 || path.length < 2) return null;

  // Interpolate along path segments
  const totalLen = path.length - 1;
  const segFloat = t * totalLen;
  const segIdx = Math.max(0, Math.min(Math.floor(segFloat), totalLen - 1));
  const segT = segFloat - segIdx;

  const p0 = path[segIdx];
  const p1 = path[segIdx + 1];
  if (!p0 || !p1) return null;
  const cx = p0.x + (p1.x - p0.x) * segT;
  const cy = p0.y + (p1.y - p0.y) * segT;

  return (
    <g>
      {/* Glow */}
      <circle cx={cx} cy={cy} r={12} fill={particle.color} opacity={0.15} />
      <circle cx={cx} cy={cy} r={7} fill={particle.color} opacity={0.4} />
      <circle cx={cx} cy={cy} r={4} fill={particle.color} />
      {/* Trail */}
      {t > 0.05 && (
        <line
          x1={p0.x + (p1.x - p0.x) * Math.max(segT - 0.3, 0)}
          y1={p0.y + (p1.y - p0.y) * Math.max(segT - 0.3, 0)}
          x2={cx} y2={cy}
          stroke={particle.color} strokeWidth="2" opacity={0.3}
        />
      )}
      {/* Label */}
      <text x={cx} y={cy - 16} textAnchor="middle" fill={particle.color}
        fontSize="10" fontWeight="600" fontFamily="monospace">
        {particle.label}
      </text>
    </g>
  );
};

// ─── Main Slide ─────────────────────────────────────────────────────

type FlowPhase = 'idle' | 'compute' | 'stored' | 'claiming' | 'processing' | 'releasing' | 'responding' | 'done';

export const ArchitectureSlide: React.FC<SlideProps> = ({ isActive }) => {
  const [particles, setParticles] = useState<Particle[]>([]);
  const [now, setNow] = useState(Date.now());
  const [events, setEvents] = useState<FlowEvent[]>([]);
  const [phase, setPhase] = useState<FlowPhase>('idle');
  const [glowing, setGlowing] = useState<string[]>([]);
  const rafRef = useRef<number>(0);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  // Animation loop
  useEffect(() => {
    if (!isActive) return;
    const tick = () => {
      setNow(Date.now());
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [isActive]);

  const addEvent = useCallback((label: string, color: string, icon: string) => {
    eventId++;
    const time = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setEvents(prev => [...prev.slice(-12), { id: eventId, time, label, color, icon }]);
  }, []);

  const addParticle = useCallback((path: { x: number; y: number }[], color: string, label: string, duration: number) => {
    particleId++;
    setParticles(prev => [...prev, { id: particleId, path, color, label, startTime: Date.now(), duration }]);
  }, []);

  // Clean up finished particles
  useEffect(() => {
    setParticles(prev => prev.filter(p => now - p.startTime < p.duration + 100));
  }, [now]);

  // ─── Run full flow sequence ─────────────────────────────────────

  const runFlow = useCallback(() => {
    if (phaseRef.current !== 'idle' && phaseRef.current !== 'done') return;

    // Phase 1: Compute request → PostgreSQL
    setPhase('compute');
    setGlowing(['client']);
    addEvent('Client calls Compute(request)', '#22c55e', '📥');
    addParticle(computePath, '#22c55e', 'Compute()', 3500);

    setTimeout(() => {
      setGlowing(['service', 'repository']);
      addEvent('Handler validates → Service processes → Repository inserts', '#8b5cf6', '⚙️');
    }, 1800);

    setTimeout(() => {
      setPhase('stored');
      setGlowing(['postgres']);
      addEvent('Work item stored in workitems_active (status: queued)', '#06b6d4', '🐘');
    }, 4000);

    // Phase 2: Worker claims
    setTimeout(() => {
      setPhase('claiming');
      setGlowing(['postgres', 'worker']);
      addEvent('Worker polls → ClaimWorkItem(FOR UPDATE SKIP LOCKED)', '#f43f5e', '🔒');
      addParticle(claimPath, '#f43f5e', 'Claim', 2500);
    }, 6500);

    setTimeout(() => {
      setPhase('processing');
      setGlowing(['worker']);
      addEvent('Worker processing... RefreshClaim() heartbeat', '#f43f5e', '💓');
    }, 9500);

    // Phase 3: Worker releases
    setTimeout(() => {
      setPhase('releasing');
      addEvent('Processing complete → ReleaseOnSuccess()', '#22c55e', '✅');
      addParticle(releasePath, '#22c55e', 'Release', 2500);
      setGlowing(['worker', 'postgres']);
    }, 14000);

    setTimeout(() => {
      setGlowing(['postgres']);
      addEvent('Item moved: workitems_active → workitems_inactive', '#06b6d4', '📦');
    }, 17000);

    // Phase 4: Response back to client
    setTimeout(() => {
      setPhase('responding');
      addEvent('Client calls GetOperation() → result returned', '#22c55e', '📤');
      addParticle(responsePath, '#93c5fd', 'Result', 3500);
      setGlowing(['postgres', 'service', 'client']);
    }, 19500);

    setTimeout(() => {
      setPhase('done');
      setGlowing([]);
      addEvent('Flow complete! Operation done.', '#22c55e', '🎉');
    }, 23500);
  }, [addEvent, addParticle]);

  // Reset on deactivate
  useEffect(() => {
    if (!isActive) {
      setParticles([]);
      setEvents([]);
      setPhase('idle');
      setGlowing([]);
      particleId = 0;
      eventId = 0;
    }
  }, [isActive]);

  if (!isActive) return null;

  const isGlowing = (name: string) => glowing.includes(name);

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
          Architecture Overview
        </motion.h2>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {phase !== 'idle' && phase !== 'done' && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ repeat: Infinity, duration: 1 }}
              style={{
                fontSize: 12,
                color: '#fbbf24',
                fontFamily: 'monospace',
                fontWeight: 600,
                padding: '4px 12px',
                background: '#fbbf2415',
                borderRadius: 6,
                border: '1px solid #fbbf2430',
              }}
            >
              {phase === 'compute' ? 'Enqueueing...' :
               phase === 'stored' ? 'Stored in DB' :
               phase === 'claiming' ? 'Worker claiming...' :
               phase === 'processing' ? 'Processing...' :
               phase === 'releasing' ? 'Releasing result...' :
               'Returning result...'}
            </motion.span>
          )}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={runFlow}
            disabled={phase !== 'idle' && phase !== 'done'}
            style={{
              padding: '8px 20px',
              borderRadius: 8,
              border: '2px solid #22c55e',
              background: phase !== 'idle' && phase !== 'done' ? '#334155' : '#22c55e20',
              color: phase !== 'idle' && phase !== 'done' ? '#64748b' : '#22c55e',
              cursor: phase !== 'idle' && phase !== 'done' ? 'not-allowed' : 'pointer',
              fontSize: 13,
              fontWeight: 700,
              fontFamily: 'monospace',
            }}
          >
            {phase === 'idle' ? '▶ Run Flow' : phase === 'done' ? '▶ Run Again' : '● Running...'}
          </motion.button>
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', gap: 16, minHeight: 0 }}>
        {/* SVG Diagram */}
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <svg width="900" height="400" viewBox="0 0 900 400">
            {/* Module outlines */}
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
              <rect x={200} y={10} width={220} height={370} rx="16"
                fill="none" stroke="#334155" strokeWidth="1" strokeDasharray="6 4" />
              <text x={310} y={395} textAnchor="middle" fill="#475569" fontSize="12"
                fontFamily="monospace" fontWeight="600">lro module</text>
            </motion.g>
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}>
              <rect x={720} y={130} width={170} height={130} rx="16"
                fill="none" stroke="#334155" strokeWidth="1" strokeDasharray="6 4" />
              <text x={805} y={275} textAnchor="middle" fill="#475569" fontSize="12"
                fontFamily="monospace" fontWeight="600">worker module</text>
            </motion.g>

            {/* Boxes */}
            <Box label="Client" sublabel="Your gRPC service" color="#22c55e"
              x={20} y={160} w={140} h={80} delay={0.1} icon="📱" glowing={isGlowing('client')} />
            <Box label="Handler" sublabel="gRPC API layer" color="#3b82f6"
              x={230} y={25} w={160} h={75} delay={0.15} icon="🔌" glowing={isGlowing('handler')} />
            <Box label="Service" sublabel="Business logic" color="#8b5cf6"
              x={230} y={155} w={160} h={75} delay={0.2} icon="⚙️" glowing={isGlowing('service')} />
            <Box label="Repository" sublabel="SQL queries" color="#f97316"
              x={230} y={280} w={160} h={75} delay={0.25} icon="📦" glowing={isGlowing('repository')} />
            <Box label="PostgreSQL" sublabel="workitems_active / _inactive" color="#06b6d4"
              x={500} y={250} w={180} h={100} delay={0.3} icon="🐘" glowing={isGlowing('postgres')} />
            <Box label="Worker" sublabel="Poll, Claim, Process" color="#f43f5e"
              x={740} y={150} w={140} h={85} delay={0.35} icon="🔧" glowing={isGlowing('worker')} />

            {/* Static arrows */}
            <StaticArrow x1={160} y1={200} x2={228} y2={200} label="Compute()" delay={0.4} color="#22c55e" />
            <StaticArrow x1={310} y1={102} x2={310} y2={153} label="" delay={0.45} color="#3b82f6" />
            <StaticArrow x1={310} y1={232} x2={310} y2={278} label="" delay={0.5} color="#8b5cf6" />
            <StaticArrow x1={392} y1={318} x2={498} y2={300} label="SQL" delay={0.55} color="#f97316" />
            <StaticArrow x1={590} y1={260} x2={740} y2={210} label="ClaimWorkItem" delay={0.6} color="#f43f5e" />
            <StaticArrow x1={740} y1={220} x2={682} y2={300} label="Release" delay={0.65} color="#06b6d4" />

            {/* Animated particles */}
            {particles.map(p => (
              <AnimatedParticle key={p.id} particle={p} now={now} />
            ))}
          </svg>
        </div>

        {/* Event log */}
        <div style={{
          width: 260,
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
          }}>
            <span style={{ fontSize: 12 }}>📋</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', fontFamily: 'monospace' }}>
              Flow Events
            </span>
          </div>
          <div style={{ flex: 1, overflow: 'auto', padding: '4px 0' }}>
            <AnimatePresence>
              {events.map(ev => (
                <motion.div
                  key={ev.id}
                  initial={{ opacity: 0, x: 10, height: 0 }}
                  animate={{ opacity: 1, x: 0, height: 'auto' }}
                  style={{
                    padding: '6px 12px',
                    borderBottom: '1px solid #1e293b',
                  }}
                >
                  <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                    <span style={{ fontSize: 12, flexShrink: 0 }}>{ev.icon}</span>
                    <div>
                      <span style={{ fontSize: 10, color: '#475569', fontFamily: 'monospace' }}>{ev.time}</span>
                      <div style={{ fontSize: 11, color: ev.color, lineHeight: 1.4, marginTop: 2 }}>{ev.label}</div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {events.length === 0 && (
              <div style={{ padding: 20, textAlign: 'center', color: '#334155', fontSize: 11, fontStyle: 'italic' }}>
                Click "Run Flow" to see data move through the architecture
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom info cards */}
      <div style={{ display: 'flex', gap: 16, justifyContent: 'center' }}>
        {[
          { label: 'Two Go modules', desc: 'lro (service) + worker' },
          { label: 'gRPC API', desc: 'google.longrunning.Operations' },
          { label: 'PostgreSQL backend', desc: 'Durable, transactional storage' },
        ].map((item, i) => (
          <div key={i} style={{
            padding: '10px 18px',
            background: '#1e293b',
            borderRadius: 10,
            border: '1px solid #334155',
            textAlign: 'center',
          }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>{item.label}</div>
            <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{item.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
