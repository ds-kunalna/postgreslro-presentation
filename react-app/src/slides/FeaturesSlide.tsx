import React from 'react';
import { motion } from 'framer-motion';
import { SlideProps } from '../types';

const features = [
  {
    icon: '🔄',
    title: 'Caching / Deduplication',
    desc: 'Identical requests (same cache_key) return cached results instead of recomputing. Supports force-retry on errors.',
    color: '#fbbf24',
  },
  {
    icon: '🏷️',
    title: 'Semantic Versioning',
    desc: 'Workers register versions (e.g. 1.2.3). Requests can target AT_LEAST, EXACT, or MOST_RECENT versions.',
    color: '#3b82f6',
  },
  {
    icon: '🔭',
    title: 'Distributed Tracing',
    desc: 'Tracer context is stored in metadata_jsonb, propagated from client → service → worker. Datadog integration built-in.',
    color: '#8b5cf6',
  },
  {
    icon: '📊',
    title: 'Metrics & Observability',
    desc: 'Async StatsD metrics: release counts, processing durations, queue latency, success/failure rates.',
    color: '#06b6d4',
  },
  {
    icon: '🧹',
    title: 'Automatic Cleanup',
    desc: 'Background routines: expire stale items, garbage collect old records (30d failed, 24h deleted).',
    color: '#22c55e',
  },
  {
    icon: '🔐',
    title: 'Auth & Multi-tenancy',
    desc: 'Service-to-service and user auth. Remote dev isolation for separate worker pools per developer.',
    color: '#f43f5e',
  },
  {
    icon: '🪝',
    title: 'Lifecycle Hooks',
    desc: 'OnBeforeRelease / OnAfterRelease hooks for custom validation, side effects, and notifications.',
    color: '#f97316',
  },
  {
    icon: '☁️',
    title: 'Storage Notifications',
    desc: 'Listen for storage deletion events to clean up associated work items and blobs automatically.',
    color: '#a855f7',
  },
];

export const FeaturesSlide: React.FC<SlideProps> = ({ isActive }) => {
  if (!isActive) return null;

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      padding: '40px 60px',
      gap: 24,
    }}>
      <motion.h2
        initial={{ opacity: 0, x: -30 }}
        animate={{ opacity: 1, x: 0 }}
        style={{ fontSize: 32, fontWeight: 700, color: '#e2e8f0' }}
      >
        Built-in Features
      </motion.h2>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 16,
        flex: 1,
        overflow: 'auto',
      }}>
        {features.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + i * 0.08 }}
            whileHover={{
              scale: 1.02,
              borderColor: `${f.color}60`,
            }}
            style={{
              background: '#1e293b',
              borderRadius: 12,
              padding: 20,
              border: '1px solid #334155',
              cursor: 'default',
              transition: 'border-color 0.2s',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{ fontSize: 22 }}>{f.icon}</span>
              <span style={{ fontSize: 15, fontWeight: 600, color: f.color }}>
                {f.title}
              </span>
            </div>
            <p style={{
              fontSize: 13,
              color: '#94a3b8',
              lineHeight: 1.6,
              margin: 0,
            }}>
              {f.desc}
            </p>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
