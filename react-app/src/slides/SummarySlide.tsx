import React from 'react';
import { motion } from 'framer-motion';
import { SlideProps } from '../types';

const takeaways = [
  {
    title: 'Durable by Default',
    desc: 'Every operation is persisted in PostgreSQL. Service restarts, pod evictions — nothing is lost.',
    icon: '💾',
  },
  {
    title: 'Self-Healing',
    desc: 'Expired claims are automatically reclaimed. No manual intervention for transient failures.',
    icon: '🔄',
  },
  {
    title: 'Simple to Adopt',
    desc: 'Implement one Run function for workers, call SetupHandler for services. The framework handles the rest.',
    icon: '🚀',
  },
  {
    title: 'Production-Ready',
    desc: 'Auth, tracing, metrics, versioning, caching, multi-tenancy — all built-in and battle-tested.',
    icon: '🏭',
  },
];

export const SummarySlide: React.FC<SlideProps> = ({ isActive }) => {
  if (!isActive) return null;

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      padding: '60px 80px',
      gap: 40,
    }}>
      <motion.h2
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          fontSize: 40,
          fontWeight: 800,
          background: 'linear-gradient(135deg, #e2e8f0, #94a3b8)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          textAlign: 'center',
        }}
      >
        Key Takeaways
      </motion.h2>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 24,
        maxWidth: 800,
        width: '100%',
      }}>
        {takeaways.map((t, i) => (
          <motion.div
            key={t.title}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 + i * 0.15, type: 'spring' }}
            style={{
              background: '#1e293b',
              borderRadius: 16,
              padding: 28,
              border: '1px solid #334155',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 36, marginBottom: 12 }}>{t.icon}</div>
            <div style={{ fontSize: 18, fontWeight: 600, color: '#e2e8f0', marginBottom: 8 }}>
              {t.title}
            </div>
            <div style={{ fontSize: 14, color: '#94a3b8', lineHeight: 1.6 }}>
              {t.desc}
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
          marginTop: 16,
        }}
      >
        <div style={{
          padding: '14px 32px',
          background: 'linear-gradient(135deg, #3b82f620, #8b5cf620)',
          borderRadius: 12,
          border: '1px solid #3b82f630',
          fontSize: 16,
          color: '#93c5fd',
          fontWeight: 500,
        }}>
          Start using postgres-lro in your service today
        </div>
        <div style={{
          fontSize: 13,
          color: '#475569',
          fontFamily: 'monospace',
        }}>
          go get github.com/user/postgres-lro
        </div>
      </motion.div>
    </div>
  );
};
