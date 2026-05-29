import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { SlideProps } from '../types';
import { ArchitectureMini } from '../components/ArchitectureMini';
import { CodeBlock } from '../components/CodeBlock';

/**
 * Slide 2 — "the service stack"
 *
 * A reference slide that introduces newcomers to what they actually get when
 * they import the postgres-lro Go package: three layers (Handler, Service,
 * Repository) that ship inside the package, plus how the consumer wires each
 * one up. Static layout (no animation) — three stacked cards, each with a
 * plain-English explanation and an optional code peek.
 */

// ─── Per-layer data ─────────────────────────────────────────────────

type LayerId = 'handler' | 'service' | 'repository';

interface Layer {
  id: LayerId;
  icon: string;
  name: string;
  filePath: string;
  tagline: string;
  color: string;          // matches Architecture slide colors
  whatItDoes: string[];   // 2-4 plain-English bullets
  howYouUseIt: string[];  // 2-3 integration bullets
  code: string;           // Go-flavored code peek
  codeTitle: string;
  crossRef: { text: string; targetSlide?: string };
}

const LAYERS: Layer[] = [
  {
    id: 'handler',
    icon: '🔌',
    name: 'Handler',
    filePath: 'lro/handler.go',
    tagline: 'the gRPC entry point — receives RPC calls from your clients',
    color: '#3b82f6',
    whatItDoes: [
      'Implements the standard google.longrunning.Operations gRPC interface',
      'Receives Compute(), GetOperation(), CancelOperation(), and friends',
      'Validates auth, delegates to Service, returns the Operation handle to the client',
    ],
    howYouUseIt: [
      'You register it on your gRPC server with one line of setup code',
      'Optionally provide hooks (e.g. OnAfterReleaseOnSuccess) for custom behavior',
    ],
    code: `// in your gRPC server setup
handler := lro.NewHandler(service, &lro.HandlerConfig{
    Hooks: &lro.HandlerHooks{
        OnAfterReleaseOnSuccess: myCustomCallback,
    },
})

// register the standard longrunning.Operations interface
longrunningpb.RegisterOperationsServer(grpcServer, handler)`,
    codeTitle: 'wiring the Handler into your gRPC server',
    crossRef: {
      text: 'standard gRPC pattern — no surprises if you have built gRPC services before',
    },
  },
  {
    id: 'service',
    icon: '⚙️',
    name: 'Service',
    filePath: 'lro/service.go',
    tagline: 'orchestrates the LRO lifecycle — where your business logic plugs in',
    color: '#8b5cf6',
    whatItDoes: [
      'Converts an incoming Compute() request into a work item',
      'Handles cache-key deduplication — same request, same Operation handle',
      'Talks to the Repository for persistence',
      'Tracks worker versions so the right workers pick up the right jobs',
    ],
    howYouUseIt: [
      'You provide a request validator and a result unmarshaller specific to your domain',
      'You wire it to the Repository and your blob storage',
    ],
    code: `// in your application setup
service := lro.NewService(&lro.ServiceConfig{
    Repository:  repo,
    BlobStorage: blobStorage,

    // your domain-specific validation:
    ValidateRequest: func(req *anypb.Any) error {
        var r MyComputeRequest
        if err := req.UnmarshalTo(&r); err != nil { return err }
        return r.Validate()
    },

    // turn the worker's raw output back into your typed result:
    UnmarshalResult: func(data []byte) (*anypb.Any, error) { ... },
})`,
    codeTitle: 'building the Service with your domain hooks',
    crossRef: {
      text: 'talks to the Repository for storage — see the Database Schema slide for what gets stored',
      targetSlide: 'Database Schema',
    },
  },
  {
    id: 'repository',
    icon: '📦',
    name: 'Repository',
    filePath: 'lro/repository.go',
    tagline: 'owns all the SQL — you call methods, never write a query',
    color: '#f97316',
    whatItDoes: [
      'Provides a Go API over the workitems_active and workitems_inactive Postgres tables',
      'Methods cover the whole lifecycle: EnqueueWorkItem, ClaimWorkItem, RefreshClaim, ReleaseWorkItem, CancelOperation',
      'This is where FOR UPDATE SKIP LOCKED lives — the trick that lets workers race without colliding',
    ],
    howYouUseIt: [
      'You point it at your Postgres connection during setup; the package owns the schema',
      'Migrations live in lro/dbmigrations/ — you run them as part of your deploy',
    ],
    code: `// during setup
repo := &lro.Repository{}
if err := repo.NewRepository(ctx, cfg); err != nil { return err }

// from then on, you call methods like:
//   repo.EnqueueWorkItem(ctx, ...)        — handler enqueues a new request
//   repo.ClaimWorkItem(ctx, workerID, ...) — worker grabs the next job (FOR UPDATE SKIP LOCKED)
//   repo.RefreshClaim(ctx, item, ...)      — worker sends a heartbeat
//   repo.ReleaseWorkItem(ctx, item, ...)   — worker finishes and writes the result`,
    codeTitle: 'using the Repository',
    crossRef: {
      text: 'see the Claim Mechanism slide for FOR UPDATE SKIP LOCKED in action',
      targetSlide: 'Claim Mechanism',
    },
  },
];

// ─── Single layer card ──────────────────────────────────────────────

const LayerCard: React.FC<{
  layer: Layer;
  isOpen: boolean;
  onToggleCode: () => void;
  goToSlide?: (target: number | string) => void;
}> = ({ layer, isOpen, onToggleCode, goToSlide }) => {
  const { color } = layer;
  const cardRef = useRef<HTMLDivElement | null>(null);

  // When this card's code panel opens, scroll it into view so the audience
  // (and the presenter) doesn't have to hunt for the newly-revealed code.
  useEffect(() => {
    if (!isOpen) return;
    // Defer to next frame so the panel has rendered with its real height first.
    const raf = requestAnimationFrame(() => {
      cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    return () => cancelAnimationFrame(raf);
  }, [isOpen]);

  return (
    <div
      ref={cardRef}
      style={{
        background: '#ffffff',
        border: `1px solid ${color}40`,
        borderRadius: 12,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Colored header bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        padding: '14px 20px',
        background: `${color}12`,
        borderBottom: `1px solid ${color}30`,
      }}>
        <span style={{ fontSize: 28 }}>{layer.icon}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 22, fontWeight: 800, color, fontFamily: 'monospace' }}>
              {layer.name}
            </span>
            <span style={{ fontSize: 13, color: '#475569', fontFamily: 'monospace' }}>
              {layer.filePath}
            </span>
          </div>
          <div style={{ fontSize: 14, color: '#334155', marginTop: 2 }}>
            {layer.tagline}
          </div>
        </div>
      </div>

      {/* Bullets row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 0,
      }}>
        <div style={{
          padding: '14px 20px',
          borderRight: `1px solid ${color}20`,
        }}>
          <div style={{
            fontSize: 12,
            fontWeight: 800,
            color,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            marginBottom: 8,
            fontFamily: 'monospace',
          }}>
            what it does
          </div>
          <ul style={{ margin: 0, paddingLeft: 20, color: '#0f172a', fontSize: 14, lineHeight: 1.55 }}>
            {layer.whatItDoes.map((b, i) => (
              <li key={i} style={{ marginBottom: 4 }}>{b}</li>
            ))}
          </ul>
        </div>
        <div style={{
          padding: '14px 20px',
        }}>
          <div style={{
            fontSize: 12,
            fontWeight: 800,
            color,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            marginBottom: 8,
            fontFamily: 'monospace',
          }}>
            how you use it
          </div>
          <ul style={{ margin: 0, paddingLeft: 20, color: '#0f172a', fontSize: 14, lineHeight: 1.55 }}>
            {layer.howYouUseIt.map((b, i) => (
              <li key={i} style={{ marginBottom: 4 }}>{b}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Footer: code toggle + cross-reference */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 20px',
        background: '#f8fafc',
        borderTop: `1px solid ${color}20`,
      }}>
        <button
          onClick={onToggleCode}
          style={{
            padding: '6px 14px',
            borderRadius: 6,
            border: `1.5px solid ${color}`,
            background: isOpen ? `${color}15` : '#ffffff',
            color: color,
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 700,
            fontFamily: 'monospace',
            flexShrink: 0,
          }}
        >
          {isOpen ? '▾ hide code' : '▸ show code'}
        </button>
        <span style={{ fontSize: 13, color: '#475569', fontStyle: 'italic' }}>
          {layer.crossRef.targetSlide && goToSlide ? (
            <>
              {layer.crossRef.text}
              {' · '}
              <button
                onClick={() => goToSlide(layer.crossRef.targetSlide!)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  fontSize: 13,
                  fontWeight: 700,
                  textDecoration: 'underline',
                }}
              >
                jump to {layer.crossRef.targetSlide.toLowerCase()} →
              </button>
            </>
          ) : (
            layer.crossRef.text
          )}
        </span>
      </div>

      {/* Code peek — plain conditional render, no height animation
          (the AnimatePresence variant occasionally clipped the inner code
          while the height: 0 → auto interpolated). */}
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.15 }}
          style={{
            borderTop: `1px solid ${color}20`,
            background: '#f8fafc',
            padding: 14,
            // Cap height so a long snippet gets an internal scrollbar instead
            // of pushing the card below the viewport.
            maxHeight: 320,
            overflow: 'auto',
          }}
        >
          <CodeBlock
            code={layer.code}
            language="go"
            title={layer.codeTitle}
            highlightLines={[]}
            fontSize={13}
          />
        </motion.div>
      )}
    </div>
  );
};

// ─── Main slide ─────────────────────────────────────────────────────

export const ServiceStackSlide: React.FC<SlideProps> = ({ isActive, goToSlide }) => {
  const [openCard, setOpenCard] = useState<LayerId | null>(null);
  const [zoomPulse, setZoomPulse] = useState(true);

  useEffect(() => {
    if (!isActive) return;
    setZoomPulse(true);
    const t = setTimeout(() => setZoomPulse(false), 1600);
    return () => clearTimeout(t);
  }, [isActive]);

  useEffect(() => {
    if (!isActive) setOpenCard(null);
  }, [isActive]);

  if (!isActive) return null;

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      padding: '24px 36px',
      gap: 12,
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
          <div>
            <motion.h2
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', margin: 0 }}
            >
              the service stack
              <span style={{ fontSize: 15, color: '#8b5cf6', marginLeft: 12, fontFamily: 'monospace', fontWeight: 600 }}>
                · zoom in · what your code wires up
              </span>
            </motion.h2>
            <div style={{ fontSize: 13, color: '#475569', marginTop: 4 }}>
              postgres-lro ships these three layers as one Go package. You import it, wire it into your gRPC server, and the rest happens for you.
            </div>
          </div>
          <ArchitectureMini
            highlight={['handler', 'service', 'repository']}
            pulse={zoomPulse}
            onClick={goToSlide ? () => goToSlide('Architecture') : undefined}
            caption="you are here"
            subcaption="the gRPC stack"
          />
        </div>
      </div>

      {/* Three layer cards, stacked */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, overflow: 'auto', minHeight: 0 }}>
        {LAYERS.map(layer => (
          <LayerCard
            key={layer.id}
            layer={layer}
            isOpen={openCard === layer.id}
            onToggleCode={() => setOpenCard(prev => prev === layer.id ? null : layer.id)}
            goToSlide={goToSlide}
          />
        ))}
      </div>

      {/* Footer takeaway */}
      <div style={{
        padding: '14px 20px',
        background: '#fbbf2410',
        border: '1.5px solid #fbbf2440',
        borderRadius: 10,
        display: 'flex',
        alignItems: 'center',
        gap: 14,
      }}>
        <span style={{ fontSize: 26, flexShrink: 0 }}>💡</span>
        <div style={{ fontSize: 15, color: '#0f172a', lineHeight: 1.5 }}>
          <strong style={{ color: '#d97706' }}>The takeaway:</strong> the only place you write code <em>specific to your operation</em> is the Service's validator + unmarshaller. Everything else — claims, heartbeats, retries, durable storage, the entire Worker side — the package handles.
        </div>
      </div>
    </div>
  );
};
