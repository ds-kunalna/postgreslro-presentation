import React from 'react';
import { motion } from 'framer-motion';
import { SlideProps } from '../types';

const problems = [
  {
    icon: '⏱',
    title: 'Long-Running Tasks',
    desc: 'AI computations, image processing, data pipelines — tasks that take minutes to hours',
    color: '#f97316',
  },
  {
    icon: '💥',
    title: 'Service Crashes',
    desc: 'What happens to in-flight work when a pod restarts or a node goes down?',
    color: '#ef4444',
  },
  {
    icon: '🔄',
    title: 'Duplicate Work',
    desc: 'Multiple requests for the same computation — wasting expensive resources',
    color: '#a855f7',
  },
  {
    icon: '📈',
    title: 'Scaling Workers',
    desc: 'How do multiple workers safely process items without stepping on each other?',
    color: '#3b82f6',
  },
];

export const ProblemSlide: React.FC<SlideProps> = ({ isActive }) => {
  if (!isActive) return null;

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      padding: '60px 80px',
      gap: 40,
    }}>
      <motion.h2
        initial={{ opacity: 0, x: -30 }}
        animate={{ opacity: 1, x: 0 }}
        style={{
          fontSize: 36,
          fontWeight: 700,
          color: '#e2e8f0',
        }}
      >
        The Problem
      </motion.h2>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        style={{
          fontSize: 18,
          color: '#94a3b8',
          maxWidth: 700,
          lineHeight: 1.6,
        }}
      >
        When your service needs to run tasks that take more than a few seconds,
        a simple request-response pattern breaks down. You need something more robust.
      </motion.p>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 24,
        flex: 1,
      }}>
        {problems.map((p, i) => (
          <motion.div
            key={p.title}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 + i * 0.15 }}
            style={{
              background: '#1e293b',
              borderRadius: 16,
              padding: 28,
              border: '1px solid #334155',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 28 }}>{p.icon}</span>
              <span style={{
                fontSize: 18,
                fontWeight: 600,
                color: p.color,
              }}>
                {p.title}
              </span>
            </div>
            <p style={{
              fontSize: 14,
              color: '#94a3b8',
              lineHeight: 1.6,
              margin: 0,
            }}>
              {p.desc}
            </p>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        style={{
          padding: '16px 24px',
          background: 'linear-gradient(135deg, #3b82f610, #8b5cf610)',
          borderRadius: 12,
          border: '1px solid #3b82f630',
          fontSize: 16,
          color: '#93c5fd',
          fontWeight: 500,
          textAlign: 'center',
        }}
      >
        postgres-lro solves all of these with a single, battle-tested framework
      </motion.div>
    </div>
  );
};
