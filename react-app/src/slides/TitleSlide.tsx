import React from 'react';
import { motion } from 'framer-motion';
import { SlideProps } from '../types';

export const TitleSlide: React.FC<SlideProps> = ({ isActive }) => {
  if (!isActive) return null;

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      gap: 32,
      padding: 40,
    }}>
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        style={{
          width: 120,
          height: 120,
          borderRadius: 24,
          background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 0 60px rgba(59, 130, 246, 0.3)',
        }}
      >
        <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
          <rect x="8" y="16" width="48" height="36" rx="4" stroke="white" strokeWidth="2.5" />
          <line x1="8" y1="28" x2="56" y2="28" stroke="white" strokeWidth="2" />
          <line x1="28" y1="28" x2="28" y2="52" stroke="white" strokeWidth="1.5" strokeOpacity="0.5" />
          <circle cx="18" cy="22" r="3" fill="#22c55e" />
          <circle cx="28" cy="22" r="3" fill="#fbbf24" />
          <circle cx="38" cy="22" r="3" fill="#ef4444" />
          <rect x="14" y="34" width="10" height="3" rx="1.5" fill="white" fillOpacity="0.6" />
          <rect x="14" y="41" width="10" height="3" rx="1.5" fill="white" fillOpacity="0.4" />
          <rect x="34" y="34" width="16" height="3" rx="1.5" fill="#3b82f6" fillOpacity="0.8" />
          <rect x="34" y="41" width="12" height="3" rx="1.5" fill="#22c55e" fillOpacity="0.8" />
        </svg>
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.6 }}
        style={{
          fontSize: 56,
          fontWeight: 800,
          background: 'linear-gradient(135deg, #e2e8f0, #94a3b8)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          textAlign: 'center',
          lineHeight: 1.2,
        }}
      >
        postgres-lro
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.6 }}
        style={{
          fontSize: 22,
          color: '#94a3b8',
          textAlign: 'center',
          maxWidth: 600,
          lineHeight: 1.5,
          fontWeight: 300,
        }}
      >
        A durable, distributed work queue for
        <span style={{ color: '#3b82f6', fontWeight: 600 }}> Long-Running Operations</span>
        {' '}backed by PostgreSQL
      </motion.p>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8, duration: 0.6 }}
        style={{
          display: 'flex',
          gap: 16,
          marginTop: 16,
        }}
      >
        {['Durable', 'Distributed', 'Fault-Tolerant', 'Observable'].map((tag, i) => (
          <motion.span
            key={tag}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.9 + i * 0.1 }}
            style={{
              padding: '6px 16px',
              borderRadius: 20,
              border: '1px solid #334155',
              background: '#1e293b',
              color: '#94a3b8',
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            {tag}
          </motion.span>
        ))}
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0] }}
        transition={{ delay: 1.5, duration: 2, repeat: Infinity }}
        style={{
          position: 'absolute',
          bottom: 60,
          fontSize: 14,
          color: '#475569',
        }}
      >
        Press arrow keys or click to navigate
      </motion.div>
    </div>
  );
};
