import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './App.css';

import { TitleSlide } from './slides/TitleSlide';
import { ProblemSlide } from './slides/ProblemSlide';
import { ArchitectureSlide } from './slides/ArchitectureSlide';
import { LifecycleSlide } from './slides/LifecycleSlide';
import { ClaimMechanismSlide } from './slides/ClaimMechanismSlide';
import { StateMachineSlide } from './slides/StateMachineSlide';
import { FailureScenariosSlide } from './slides/FailureScenariosSlide';
import { DatabaseSchemaSlide } from './slides/DatabaseSchemaSlide';
import { FeaturesSlide } from './slides/FeaturesSlide';
import { ConsumerAPISlide } from './slides/ConsumerAPISlide';
import { SummarySlide } from './slides/SummarySlide';
import { SimulationSlide } from './slides/SimulationSlide';

const slides = [
  { title: 'postgres-lro', component: TitleSlide },
  { title: 'The Problem', component: ProblemSlide },
  { title: 'Architecture', component: ArchitectureSlide },
  { title: 'LRO Lifecycle', component: LifecycleSlide },
  { title: 'Claim Mechanism', component: ClaimMechanismSlide },
  { title: 'State Machine', component: StateMachineSlide },
  { title: 'Failure Scenarios', component: FailureScenariosSlide },
  { title: 'Live Simulation', component: SimulationSlide },
  { title: 'Database Schema', component: DatabaseSchemaSlide },
  { title: 'Built-in Features', component: FeaturesSlide },
  { title: 'How to Use It', component: ConsumerAPISlide },
  { title: 'Key Takeaways', component: SummarySlide },
];

function App() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [visited, setVisited] = useState<Set<number>>(new Set([0]));
  const [direction, setDirection] = useState(0);

  const goTo = useCallback((index: number) => {
    if (index < 0 || index >= slides.length) return;
    setDirection(index > currentSlide ? 1 : -1);
    setCurrentSlide(index);
    setVisited(prev => { const next = new Set(Array.from(prev)); next.add(index); return next; });
  }, [currentSlide]);

  const goNext = useCallback(() => goTo(currentSlide + 1), [currentSlide, goTo]);
  const goPrev = useCallback(() => goTo(currentSlide - 1), [currentSlide, goTo]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goNext, goPrev]);

  const SlideComponent = slides[currentSlide].component;
  const progress = ((currentSlide + 1) / slides.length) * 100;

  return (
    <div className="app">
      {/* Sidebar */}
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">postgres-lro</h1>
          <span className="sidebar-subtitle">Package Unpacked</span>
        </div>
        <nav className="sidebar-nav">
          {slides.map((slide, i) => (
            <button
              key={i}
              className={`nav-item ${i === currentSlide ? 'active' : ''}`}
              onClick={() => goTo(i)}
            >
              <span className={`nav-number ${
                i === currentSlide ? 'active' : visited.has(i) ? 'visited' : 'inactive'
              }`}>
                {visited.has(i) && i !== currentSlide ? '✓' : i + 1}
              </span>
              <span className="nav-label">{slide.title}</span>
            </button>
          ))}
        </nav>
        <div style={{
          padding: '16px 20px',
          borderTop: '1px solid #334155',
        }}>
          <div className="keyboard-hint">
            <span className="key-hint">
              <span className="key">←</span>
              <span className="key">→</span>
              navigate
            </span>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="main-content">
        <div className="slide-container">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={currentSlide}
              initial={{ opacity: 0, x: direction * 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -50 }}
              transition={{ duration: 0.3 }}
              style={{ height: '100%' }}
            >
              <SlideComponent isActive={true} />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom bar */}
        <div className="bottom-bar">
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <span className="slide-counter">
            {currentSlide + 1} / {slides.length}
          </span>
          <div className="nav-buttons">
            <button className="nav-btn" onClick={goPrev} disabled={currentSlide === 0}>
              Previous
            </button>
            <button className="nav-btn" onClick={goNext} disabled={currentSlide === slides.length - 1}>
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
