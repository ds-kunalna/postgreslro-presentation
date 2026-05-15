import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SlideProps } from '../types';

// ─── Schema data ─────────────────────────────────────────────────────

interface Column {
  name: string;
  type: string;
  description: string;
  highlight?: boolean;
}

const activeColumns: Column[] = [
  { name: 'id', type: 'uuid PK', description: 'Unique operation identifier', highlight: true },
  { name: 'status', type: 'workitem_status', description: 'queued | running | done | failed | canceled', highlight: true },
  { name: 'created_at', type: 'timestamp', description: 'When the item was enqueued' },
  { name: 'compute_request', type: 'bytea', description: 'Serialized protobuf request' },
  { name: 'metadata_jsonb', type: 'jsonb', description: 'Tracer context, account_id, remote_dev' },
  { name: 'claimed_at', type: 'timestamp', description: 'When a worker claimed this item' },
  { name: 'claimed_count', type: 'integer', description: 'How many times claimed (retry tracking)', highlight: true },
  { name: 'claimed_until', type: 'timestamp', description: 'Claim expiry — heartbeat extends this', highlight: true },
  { name: 'claimed_by', type: 'text', description: 'Worker ID holding the claim', highlight: true },
  { name: 'expires_at', type: 'timestamp', description: 'When item expires from queue entirely' },
  { name: 'cache_key', type: 'text', description: 'Optional deduplication key' },
  { name: 'version', type: 'text', description: 'Resolved worker semantic version' },
];

const inactiveColumns: Column[] = [
  { name: 'id', type: 'uuid PK', description: 'Same ID from active table' },
  { name: 'status', type: 'workitem_status', description: 'done | failed | canceled | expired | deleted', highlight: true },
  { name: 'output_data', type: 'bytea', description: 'Serialized result or error protobuf', highlight: true },
  { name: 'finished_at', type: 'timestamp', description: 'When the item completed', highlight: true },
  { name: 'deleted_at', type: 'timestamp', description: 'For soft-delete tracking' },
  { name: 'created_at', type: 'timestamp', description: 'When the item was enqueued' },
  { name: 'compute_request', type: 'bytea', description: 'Serialized protobuf request' },
  { name: 'metadata_jsonb', type: 'jsonb', description: 'Tracer context, account_id, remote_dev' },
  { name: 'cache_key', type: 'text', description: 'Optional deduplication key' },
  { name: 'version', type: 'text', description: 'Resolved worker semantic version' },
];

// ─── Sample data at each lifecycle stage ─────────────────────────────

interface SampleRow {
  [key: string]: string;
}

const lifecycleStages: { label: string; color: string; icon: string; activeRow: SampleRow | null; inactiveRow: SampleRow | null; highlight: string[] }[] = [
  {
    label: 'Queued',
    color: '#fbbf24',
    icon: '📥',
    activeRow: {
      id: 'a1b2c3d4...', status: 'queued', created_at: '10:30:01',
      compute_request: '<bytes>', metadata_jsonb: '{"trace":...}',
      claimed_at: 'NULL', claimed_count: '0', claimed_until: 'NULL',
      claimed_by: 'NULL', expires_at: '2024-04-16', cache_key: 'hash-x7f',
      version: '1.2.0',
    },
    inactiveRow: null,
    highlight: ['status', 'claimed_by', 'claimed_count'],
  },
  {
    label: 'Running',
    color: '#3b82f6',
    icon: '🔒',
    activeRow: {
      id: 'a1b2c3d4...', status: 'running', created_at: '10:30:01',
      compute_request: '<bytes>', metadata_jsonb: '{"trace":...}',
      claimed_at: '10:30:05', claimed_count: '1', claimed_until: '10:35:05',
      claimed_by: 'worker-pod-7x9k', expires_at: '2024-04-16', cache_key: 'hash-x7f',
      version: '1.2.0',
    },
    inactiveRow: null,
    highlight: ['status', 'claimed_at', 'claimed_until', 'claimed_by', 'claimed_count'],
  },
  {
    label: 'Heartbeat',
    color: '#8b5cf6',
    icon: '💓',
    activeRow: {
      id: 'a1b2c3d4...', status: 'running', created_at: '10:30:01',
      compute_request: '<bytes>', metadata_jsonb: '{"trace":...}',
      claimed_at: '10:30:05', claimed_count: '1', claimed_until: '10:37:35',
      claimed_by: 'worker-pod-7x9k', expires_at: '2024-04-16', cache_key: 'hash-x7f',
      version: '1.2.0',
    },
    inactiveRow: null,
    highlight: ['claimed_until'],
  },
  {
    label: 'Done',
    color: '#22c55e',
    icon: '✅',
    activeRow: null,
    inactiveRow: {
      id: 'a1b2c3d4...', status: 'done', created_at: '10:30:01',
      compute_request: '<bytes>', metadata_jsonb: '{"trace":...}',
      output_data: '<Result>', finished_at: '10:32:18',
      deleted_at: 'NULL', cache_key: 'hash-x7f', version: '1.2.0',
    },
    highlight: ['status', 'output_data', 'finished_at'],
  },
  {
    label: 'Failed',
    color: '#ef4444',
    icon: '❌',
    activeRow: null,
    inactiveRow: {
      id: 'a1b2c3d4...', status: 'failed', created_at: '10:30:01',
      compute_request: '<bytes>', metadata_jsonb: '{"trace":...}',
      output_data: '<ErrorStatus>', finished_at: '10:31:45',
      deleted_at: 'NULL', cache_key: 'hash-x7f', version: '1.2.0',
    },
    highlight: ['status', 'output_data'],
  },
];

// ─── Component ───────────────────────────────────────────────────────

export const DatabaseSchemaSlide: React.FC<SlideProps> = ({ isActive }) => {
  const [selectedStage, setSelectedStage] = useState(0);
  const [hoveredCol, setHoveredCol] = useState<string | null>(null);

  useEffect(() => {
    if (!isActive) setSelectedStage(0);
  }, [isActive]);

  if (!isActive) return null;

  const stage = lifecycleStages[selectedStage];

  const renderTable = (
    title: string,
    columns: Column[],
    row: SampleRow | null,
    color: string,
    highlightFields: string[],
  ) => (
    <div style={{
      flex: 1,
      background: '#1e293b',
      borderRadius: 10,
      border: `1px solid ${color}30`,
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
    }}>
      <div style={{
        padding: '8px 14px',
        background: `${color}08`,
        borderBottom: `1px solid ${color}20`,
        display: 'flex',
        alignItems: 'center',
        gap: 6,
      }}>
        <span style={{ fontSize: 14 }}>🐘</span>
        <span style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color }}>
          {title}
        </span>
        <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#475569', marginLeft: 'auto' }}>
          {row ? '1 row' : '0 rows'}
        </span>
      </div>
      <div style={{ flex: 1, overflow: 'auto', padding: '4px 0' }}>
        {columns.map((col, i) => {
          const isHighlighted = highlightFields.includes(col.name);
          const value = row ? row[col.name] : null;
          const changed = isHighlighted && row;

          return (
            <motion.div
              key={col.name}
              onMouseEnter={() => setHoveredCol(col.name)}
              onMouseLeave={() => setHoveredCol(null)}
              animate={{
                backgroundColor: changed ? `${stage.color}10` : hoveredCol === col.name ? '#ffffff06' : 'transparent',
              }}
              style={{
                display: 'grid',
                gridTemplateColumns: '120px 100px 1fr',
                padding: '4px 14px',
                cursor: 'pointer',
                transition: 'background 0.2s',
                borderLeft: changed ? `3px solid ${stage.color}` : '3px solid transparent',
              }}
            >
              <span style={{
                fontFamily: 'monospace',
                fontSize: 11,
                color: col.highlight ? color : '#cbd5e1',
                fontWeight: col.highlight ? 600 : 400,
              }}>
                {col.name}
              </span>
              <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#475569' }}>
                {col.type}
              </span>
              {row ? (
                <motion.span
                  key={`${col.name}-${value}`}
                  initial={changed ? { color: stage.color } : {}}
                  animate={{ color: changed ? stage.color : '#64748b' }}
                  transition={{ duration: 1 }}
                  style={{ fontFamily: 'monospace', fontSize: 11, fontWeight: changed ? 600 : 400 }}
                >
                  {value}
                </motion.span>
              ) : (
                <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#334155', fontStyle: 'italic' }}>
                  {hoveredCol === col.name ? col.description : '—'}
                </span>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      padding: '30px 40px',
      gap: 14,
    }}>
      {/* Header */}
      <motion.h2
        initial={{ opacity: 0, x: -30 }}
        animate={{ opacity: 1, x: 0 }}
        style={{ fontSize: 30, fontWeight: 700, color: '#e2e8f0', margin: 0 }}
      >
        Database Schema
      </motion.h2>

      {/* Lifecycle stage selector */}
      <div style={{
        display: 'flex',
        gap: 6,
        alignItems: 'center',
        padding: '8px 14px',
        background: '#1e293b',
        borderRadius: 10,
        border: '1px solid #334155',
      }}>
        <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', marginRight: 8 }}>
          View data at:
        </span>
        {lifecycleStages.map((s, i) => (
          <React.Fragment key={s.label}>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setSelectedStage(i)}
              style={{
                padding: '6px 14px',
                borderRadius: 8,
                border: i === selectedStage ? `2px solid ${s.color}` : '1px solid #334155',
                background: i === selectedStage ? `${s.color}20` : 'transparent',
                color: i === selectedStage ? s.color : '#64748b',
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600,
                fontFamily: 'monospace',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <span style={{ fontSize: 13 }}>{s.icon}</span>
              {s.label}
            </motion.button>
            {i < lifecycleStages.length - 1 && (
              <div style={{
                width: 16,
                height: 1,
                background: i < selectedStage ? s.color : '#334155',
                transition: 'background 0.3s',
              }} />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Tables */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedStage}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.25 }}
          style={{ flex: 1, display: 'flex', gap: 16, minHeight: 0 }}
        >
          {renderTable('workitems_active', activeColumns, stage.activeRow, '#3b82f6', stage.highlight)}
          {renderTable('workitems_inactive', inactiveColumns, stage.inactiveRow, '#22c55e', stage.highlight)}
        </motion.div>
      </AnimatePresence>

      {/* Bottom info */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        style={{
          display: 'flex',
          gap: 16,
          justifyContent: 'center',
        }}
      >
        {[
          { label: 'worker_versions', desc: 'Tracks active worker semantic versions', icon: '🏷️' },
          { label: 'workitem_inputresources', desc: 'Links items to storage for cleanup', icon: '☁️' },
        ].map((t, i) => (
          <div key={i} style={{
            padding: '8px 16px',
            background: '#1e293b',
            borderRadius: 8,
            border: '1px solid #334155',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <span style={{ fontSize: 14 }}>{t.icon}</span>
            <div>
              <code style={{ fontSize: 12, color: '#f97316' }}>{t.label}</code>
              <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>{t.desc}</div>
            </div>
          </div>
        ))}
      </motion.div>
    </div>
  );
};
