import React, { useCallback, useEffect, useState } from 'react';
import { triggerAnswerFeedback } from '../../lib/soundFx';
import { CyberCubeIcon } from '../Icons';

interface FutureQuantumGameProps {
  wrongPenalty?: number;
  onWrongPenalty?: () => void;
  onSuccess: () => void;
  onClose: () => void;
}

const QUANTUM_NODES = [
  { id: 0, code: 'ALPHA', sub: 'NODE 01' },
  { id: 1, code: 'BETA', sub: 'NODE 02' },
  { id: 2, code: 'GAMMA', sub: 'NODE 03' },
  { id: 3, code: 'OMEGA', sub: 'NODE 04' },
];

const SEQUENCE = [0, 3, 1, 2];

export const FutureQuantumGame: React.FC<FutureQuantumGameProps> = ({
  wrongPenalty = 0,
  onWrongPenalty,
  onSuccess,
  onClose,
}) => {
  // Phase 1: 3 orbital rings rotated in multiples of 45 deg; goal is all 0 (mod 360)
  const [phase, setPhase] = useState<'rings' | 'matrix'>('rings');
  const [ringAngles, setRingAngles] = useState<[number, number, number]>([135, 225, 90]);

  // Phase 2: Quantum memory pulse sequence
  const [litNode, setLitNode] = useState<number | null>(null);
  const [isPlayingSeq, setIsPlayingSeq] = useState(false);
  const [userSeq, setUserSeq] = useState<number[]>([]);
  const [matrixError, setMatrixError] = useState('');

  const isRingAligned = (angle: number) => ((angle % 360) + 360) % 360 === 0;
  const allRingsAligned = ringAngles.every(isRingAligned);

  const rotateRing = (idx: 0 | 1 | 2) => {
    setRingAngles((prev) => {
      const next: [number, number, number] = [...prev] as [number, number, number];
      next[idx] = (next[idx] + 45) % 360;
      return next;
    });
  };

  const playSequence = useCallback(() => {
    setIsPlayingSeq(true);
    setUserSeq([]);
    setMatrixError('');
    SEQUENCE.forEach((nodeId, step) => {
      window.setTimeout(() => {
        setLitNode(nodeId);
      }, step * 620 + 250);
      window.setTimeout(() => {
        setLitNode(null);
      }, step * 620 + 680);
    });
    window.setTimeout(() => {
      setIsPlayingSeq(false);
    }, SEQUENCE.length * 620 + 380);
  }, []);

  useEffect(() => {
    if (phase === 'matrix') {
      playSequence();
    }
  }, [phase, playSequence]);

  const handleNodeTap = (nodeId: number) => {
    if (isPlayingSeq) return;
    setLitNode(nodeId);
    window.setTimeout(() => setLitNode(null), 180);

    const nextStep = userSeq.length;
    if (SEQUENCE[nextStep] === nodeId) {
      const updated = [...userSeq, nodeId];
      setUserSeq(updated);
      setMatrixError('');
      if (updated.length === SEQUENCE.length) {
        triggerAnswerFeedback('correct');
        window.setTimeout(() => onSuccess(), 360);
      }
    } else {
      triggerAnswerFeedback('wrong');
      onWrongPenalty?.();
      const penaltyTag = wrongPenalty > 0 ? ` (-${wrongPenalty} PTS)` : '';
      setMatrixError(`Quantum desync detected!${penaltyTag} Replaying transmission sequence...`);
      window.setTimeout(() => playSequence(), 850);
    }
  };

  return (
    <div>
      <div className="minigame-header">
        <div>
          <div className="font-pixel" style={{ fontSize: '0.64rem', color: 'var(--future-color)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <CyberCubeIcon size={16} />
            ERA 03 · CHRONOS TERMINAL OVERRIDE
          </div>
          <h3 className="font-future" style={{ fontSize: '1.35rem', marginTop: 4, color: 'var(--future-bright)' }}>
            {phase === 'rings' ? 'Phase 01: Orbital Sync' : 'Phase 02: Quantum Matrix'}
          </h3>
        </div>
        <button type="button" className="minigame-close" onClick={onClose} aria-label="Close mini-game">
          ✕
        </button>
      </div>

      {phase === 'rings' ? (
        <div>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: 10 }}>
            Tap each ring thruster below until all three glowing orbit notches snap to{' '}
            <strong style={{ color: 'var(--future-color)' }}>0° NORTH (12 o&apos;clock)</strong>.
          </p>

          <div className="orbital-rings-stage" aria-label="Orbital alignment display">
            {/* Target North pointer */}
            <div
              style={{
                position: 'absolute',
                top: -12,
                left: '50%',
                transform: 'translateX(-50%)',
                fontFamily: 'var(--font-pixel)',
                fontSize: '0.58rem',
                color: allRingsAligned ? 'var(--success)' : 'var(--future-color)',
              }}
            >
              ▼ 0° N
            </div>

            {[204, 146, 88].map((size, idx) => {
              const angle = ringAngles[idx as 0 | 1 | 2];
              const aligned = isRingAligned(angle);
              return (
                <div
                  key={size}
                  className={`orbital-ring-circle ${aligned ? 'aligned' : ''}`}
                  style={{
                    width: size,
                    height: size,
                    transform: `rotate(${angle}deg)`,
                  }}
                >
                  <div className="orbital-ring-notch" />
                </div>
              );
            })}

            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.72rem',
                color: allRingsAligned ? 'var(--success)' : 'var(--future-bright)',
                fontWeight: 700,
              }}
            >
              {allRingsAligned ? 'SYNCED' : 'DRIFT'}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 16 }}>
            {(['OUTER', 'MIDDLE', 'CORE'] as const).map((label, idx) => {
              const angle = ringAngles[idx as 0 | 1 | 2];
              const aligned = isRingAligned(angle);
              return (
                <button
                  key={label}
                  type="button"
                  id={`ring-rotate-${idx}`}
                  className="tv-btn tv-btn-ghost tv-btn-sm"
                  style={{
                    flexDirection: 'column',
                    gap: 3,
                    borderColor: aligned ? 'var(--success)' : 'rgba(92,225,230,0.35)',
                    color: aligned ? 'var(--success)' : 'var(--future-bright)',
                  }}
                  onClick={() => rotateRing(idx as 0 | 1 | 2)}
                >
                  <span className="font-pixel" style={{ fontSize: '0.58rem' }}>{label}</span>
                  <span className="font-mono" style={{ fontSize: '0.78rem' }}>
                    {aligned ? '0° ✓' : `${angle}° (+45°)`}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            id="future-phase2-btn"
            className={`tv-btn ${allRingsAligned ? 'tv-btn-future' : 'tv-btn-ghost'}`}
            style={{ width: '100%' }}
            disabled={!allRingsAligned}
            onClick={() => setPhase('matrix')}
          >
            {allRingsAligned ? 'ENGAGE QUANTUM MATRIX ►' : 'ALIGN ALL 3 RINGS TO 0° NORTH'}
          </button>
        </div>
      ) : (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="font-mono" style={{ fontSize: '0.8rem', color: 'var(--future-bright)' }}>
              {isPlayingSeq
                ? 'RECEIVING PULSE TRANSMISSION...'
                : `INPUT PROGRESS: ${userSeq.length} / ${SEQUENCE.length}`}
            </span>
            <button
              type="button"
              className="tv-btn tv-btn-ghost tv-btn-sm"
              onClick={playSequence}
              disabled={isPlayingSeq}
            >
              Replay Signal ↻
            </button>
          </div>

          <div className="quantum-grid">
            {QUANTUM_NODES.map((node) => (
              <button
                key={node.id}
                type="button"
                id={`quantum-node-${node.id}`}
                className={`quantum-node-btn ${litNode === node.id ? 'lit' : ''}`}
                disabled={isPlayingSeq}
                onClick={() => handleNodeTap(node.id)}
              >
                <span>{node.code}</span>
                <span style={{ fontSize: '0.62rem', opacity: 0.72, fontFamily: 'var(--font-mono)' }}>
                  {node.sub}
                </span>
              </button>
            ))}
          </div>

          {matrixError && (
            <div className="feedback-banner error" style={{ marginTop: 10 }}>
              {matrixError}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
