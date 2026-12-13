import React, { useMemo, useState } from 'react';
import { CassetteIcon } from '../Icons';

interface PastVHSGameProps {
  onSuccess: () => void;
  onClose: () => void;
}

const TARGET_FREQ = 98.4;

const RETRO_QUESTIONS = [
  {
    prompt:
      'On classic SpaceToon TV, which "planet" broadcast action-packed adventure cartoons like Detective Conan and Dragon Ball?',
    options: ['Planet of Action (كوكب أكشن)', 'Planet of Comedy', 'Planet of History', 'Planet of Sports'],
    correctIdx: 0,
  },
  {
    prompt:
      'Which nostalgic neighborhood corner shop is recreated inside the TimeVerse PAST Zone?',
    options: ['Cyber Café', 'Old-Style Baqala', 'Vinyl Factory', 'Drive-In Diner'],
    correctIdx: 1,
  },
  {
    prompt:
      'Which iconic retro tournament headlines the Squad Up PAST gaming lineup?',
    options: ['Beat Saber', 'Overcooked 2', 'Super Smash Bros', 'Gran Turismo 7'],
    correctIdx: 2,
  },
];

export const PastVHSGame: React.FC<PastVHSGameProps> = ({ onSuccess, onClose }) => {
  const [phase, setPhase] = useState<'tune' | 'trivia'>('tune');
  const [freq, setFreq] = useState(89.2);
  const [qIndex, setQIndex] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [wrongMsg, setWrongMsg] = useState('');

  const distance = Math.abs(freq - TARGET_FREQ);
  const signalStrength = Math.max(8, Math.round(100 - distance * 14));
  const isLocked = distance <= 0.8;

  const waveHeights = useMemo(() => {
    return Array.from({ length: 18 }, (_, i) => {
      const harmonic = Math.abs(Math.sin((i + 1) * (freq * 0.19)));
      const boost = isLocked ? 0.65 + harmonic * 0.35 : 0.15 + harmonic * (signalStrength / 120);
      return Math.round(boost * 48);
    });
  }, [freq, isLocked, signalStrength]);

  const handleAnswer = (idx: number) => {
    if (selectedIdx !== null) return;
    setSelectedIdx(idx);
    const currentQ = RETRO_QUESTIONS[qIndex];
    if (idx === currentQ.correctIdx) {
      setWrongMsg('');
      window.setTimeout(() => {
        if (qIndex + 1 < RETRO_QUESTIONS.length) {
          setQIndex((prev) => prev + 1);
          setSelectedIdx(null);
        } else {
          onSuccess();
        }
      }, 480);
    } else {
      setWrongMsg('Static interference! Rewind that thought and pick another answer.');
      window.setTimeout(() => {
        setSelectedIdx(null);
      }, 650);
    }
  };

  return (
    <div>
      <div className="minigame-header">
        <div>
          <div className="font-pixel" style={{ fontSize: '0.64rem', color: 'var(--past-color)' }}>
            ERA 01 · RETRO MINI-GAME
          </div>
          <h3 className="font-display-slant" style={{ fontSize: '1.65rem', marginTop: 4 }}>
            TimeVision VHS Signal Lock
          </h3>
        </div>
        <button type="button" className="minigame-close" onClick={onClose} aria-label="Close mini-game">
          ✕
        </button>
      </div>

      {phase === 'tune' ? (
        <div>
          <div className="vhs-tuner-screen">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
              <span style={{ color: 'var(--past-color)' }}>CH-01 · ANALOG TRACKING</span>
              <span style={{ color: isLocked ? 'var(--success)' : 'var(--text-secondary)' }}>
                SIGNAL: {signalStrength}% {isLocked ? '· LOCKED!' : ''}
              </span>
            </div>

            <div className="vhs-wave-bar" aria-hidden="true">
              {waveHeights.map((h, i) => (
                <div
                  key={i}
                  className="vhs-wave-col"
                  style={{
                    height: `${h}px`,
                    background: isLocked ? '#4ade80' : '#f5c563',
                    opacity: isLocked ? 0.95 : 0.35 + signalStrength / 160,
                  }}
                />
              ))}
            </div>

            <div style={{ textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '1.35rem', fontWeight: 700, color: '#ffffff' }}>
              {freq.toFixed(1)} MHz
            </div>
            <div style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
              {isLocked
                ? 'Crystal-clear 1990s broadcast detected!'
                : 'Slide the tuning dial until the signal peaks green (target ~98.4 MHz)'}
            </div>
          </div>

          <div style={{ marginBottom: 18 }}>
            <label htmlFor="vhs-freq-slider" className="tv-field-label" style={{ display: 'block', marginBottom: 8 }}>
              ROTATE TUNING DIAL (88.0 – 106.0 MHz)
            </label>
            <input
              id="vhs-freq-slider"
              type="range"
              min={88.0}
              max={106.0}
              step={0.2}
              value={freq}
              onChange={(e) => setFreq(parseFloat(e.target.value))}
              className="vhs-slider"
            />
          </div>

          <button
            type="button"
            id="vhs-lock-signal-btn"
            className={`tv-btn ${isLocked ? 'tv-btn-past' : 'tv-btn-ghost'}`}
            style={{ width: '100%' }}
            disabled={!isLocked}
            onClick={() => setPhase('trivia')}
          >
            <CassetteIcon size={20} />
            {isLocked ? 'LOCK SIGNAL & INSERT CARTRIDGE ►' : 'KEEP TUNING TO LOCK SIGNAL...'}
          </button>
        </div>
      ) : (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <span className="font-pixel" style={{ fontSize: '0.64rem', color: 'var(--past-color)' }}>
              NOSTALGIA SEAL {qIndex + 1} OF {RETRO_QUESTIONS.length}
            </span>
            <span className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--success)' }}>
              98.4 MHz LOCKED ✓
            </span>
          </div>

          <div className="station-riddle-box past" style={{ marginBottom: 16 }}>
            {RETRO_QUESTIONS[qIndex].prompt}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {RETRO_QUESTIONS[qIndex].options.map((opt, idx) => {
              const isSelected = selectedIdx === idx;
              const isCorrect = idx === RETRO_QUESTIONS[qIndex].correctIdx;
              let stateClass = '';
              if (isSelected) stateClass = isCorrect ? 'correct' : 'wrong';

              return (
                <button
                  key={opt}
                  type="button"
                  className={`quiz-option-btn ${stateClass}`}
                  onClick={() => handleAnswer(idx)}
                  disabled={selectedIdx !== null}
                >
                  <span className="font-pixel" style={{ fontSize: '0.66rem', color: 'var(--past-color)' }}>
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          {wrongMsg && (
            <div className="feedback-banner error" style={{ marginTop: 12 }}>
              {wrongMsg}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
