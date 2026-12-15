import React, { useCallback, useEffect, useRef, useState } from 'react';
import { isSfxMuted, triggerAnswerFeedback } from '../../lib/soundFx';
import { CyberCubeIcon } from '../Icons';

interface FutureQuantumGameProps {
  wrongPenalty?: number;
  onWrongPenalty?: () => void;
  onSuccess: () => void;
  onClose: () => void;
}

const RING_SPECS = [
  { label: 'OUTER', size: 248 },
  { label: 'ORBIT', size: 204 },
  { label: 'MID', size: 160 },
  { label: 'INNER', size: 116 },
  { label: 'CORE', size: 72 },
] as const;

const TOTAL_LIGHTS = 9;
const TOTAL_STAGES = 9;

// Distinct clean synth pitches for each of the 9 reactor lights (Among Us Start Reactor feel!)
const PAD_FREQS = [293.66, 329.63, 369.99, 440.0, 493.88, 554.37, 659.25, 739.99, 880.0];

// Deliberate pacing: one light at a time with a crisp dark gap between pulses
const PULSE_ON_MS = 520;
const PULSE_GAP_MS = 260;
const STEP_INTERVAL_MS = PULSE_ON_MS + PULSE_GAP_MS;

function generateRandomRings(): number[] {
  const nonZeroAngles = [45, 90, 135, 180, 225, 270, 315];
  return RING_SPECS.map(
    () => nonZeroAngles[Math.floor(Math.random() * nonZeroAngles.length)]
  );
}

function generateRandomReactorSequence(): number[] {
  const seq: number[] = [];
  for (let i = 0; i < TOTAL_STAGES; i++) {
    let pick = Math.floor(Math.random() * TOTAL_LIGHTS);
    // Avoid 3 identical pads in a row so sequences feel varied while still allowing natural repeats
    if (i >= 2 && seq[i - 1] === pick && seq[i - 2] === pick) {
      pick = (pick + 1 + Math.floor(Math.random() * (TOTAL_LIGHTS - 1))) % TOTAL_LIGHTS;
    }
    seq.push(pick);
  }
  return seq;
}

export const FutureQuantumGame: React.FC<FutureQuantumGameProps> = ({
  wrongPenalty = 0,
  onWrongPenalty,
  onSuccess,
  onClose,
}) => {
  // Freshly randomized on EVERY mount (every time a player clicks to open the mini-game)
  const [phase, setPhase] = useState<'rings' | 'reactor'>('rings');
  const [ringAngles, setRingAngles] = useState<number[]>(() => generateRandomRings());
  const [sequence] = useState<number[]>(() => generateRandomReactorSequence());

  // Stage 2: Among Us-style 9-light, 9-stage Reactor
  const [stage, setStage] = useState<number>(1); // 1..9
  const [litNode, setLitNode] = useState<number | null>(null);
  const [wrongNode, setWrongNode] = useState<number | null>(null);
  const [stageClearedFlash, setStageClearedFlash] = useState<boolean>(false);
  const [isPlayingSeq, setIsPlayingSeq] = useState<boolean>(true);
  const [userSeq, setUserSeq] = useState<number[]>([]);
  const [reactorError, setReactorError] = useState<string>('');

  const timersRef = useRef<number[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const playPadTone = useCallback((padIndex: number, durationSec = 0.22) => {
    if (isSfxMuted()) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(PAD_FREQS[padIndex % PAD_FREQS.length], now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Ignore audio errors
    }
  }, []);

  const playStageClearChime = useCallback(() => {
    if (isSfxMuted()) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const now = ctx.currentTime;
      [587.33, 880.0].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.09);
        gain.gain.setValueAtTime(0.001, now + i * 0.09);
        gain.gain.linearRampToValueAtTime(0.1, now + i * 0.09 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.09 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.24);
      });
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    return () => {
      clearScheduledTimers();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [clearScheduledTimers]);

  const isRingAligned = (angle: number) => ((angle % 360) + 360) % 360 === 0;
  const alignedCount = ringAngles.filter(isRingAligned).length;
  const allRingsAligned = alignedCount === RING_SPECS.length;

  const rotateRing = (idx: number) => {
    playPadTone(idx + 2, 0.09);
    setRingAngles((prev) => {
      const next = [...prev];
      next[idx] = (next[idx] + 45) % 360;
      return next;
    });
  };

  // Play the current stage's sequence strictly ONE light at a time
  const playStageSequence = useCallback(
    (targetStage: number) => {
      clearScheduledTimers();
      setIsPlayingSeq(true);
      setUserSeq([]);
      setLitNode(null);
      setWrongNode(null);
      setStageClearedFlash(false);

      const initialLeadMs = 420;
      for (let step = 0; step < targetStage; step++) {
        const padId = sequence[step];
        const onAt = initialLeadMs + step * STEP_INTERVAL_MS;
        const offAt = onAt + PULSE_ON_MS;

        schedule(() => {
          setLitNode(padId);
          playPadTone(padId, 0.34);
        }, onAt);

        schedule(() => {
          setLitNode(null);
        }, offAt);
      }

      const finishAt = initialLeadMs + targetStage * STEP_INTERVAL_MS + 100;
      schedule(() => {
        setLitNode(null);
        setIsPlayingSeq(false);
      }, finishAt);
    },
    [clearScheduledTimers, playPadTone, schedule, sequence]
  );

  // Trigger playback whenever entering the reactor phase or advancing stages
  useEffect(() => {
    if (phase === 'reactor') {
      playStageSequence(stage);
    }
  }, [phase, stage, playStageSequence]);

  const handleNodeTap = (nodeId: number) => {
    if (isPlayingSeq || stageClearedFlash) return;

    const nextStep = userSeq.length;
    if (sequence[nextStep] === nodeId) {
      playPadTone(nodeId, 0.2);
      setLitNode(nodeId);
      setWrongNode(null);
      setReactorError('');
      schedule(() => {
        setLitNode((prev) => (prev === nodeId ? null : prev));
      }, 220);

      const updated = [...userSeq, nodeId];
      setUserSeq(updated);

      if (updated.length === stage) {
        if (stage >= TOTAL_STAGES) {
          setStageClearedFlash(true);
          triggerAnswerFeedback('correct');
          schedule(() => onSuccess(), 450);
        } else {
          setStageClearedFlash(true);
          setIsPlayingSeq(true);
          playStageClearChime();
          schedule(() => {
            setStage((s) => s + 1);
          }, 720);
        }
      }
    } else {
      // Mistake: deduct points, keep current stage, and replay current stage cleanly
      clearScheduledTimers();
      setIsPlayingSeq(true);
      setUserSeq([]);
      setLitNode(null);
      setWrongNode(nodeId);
      triggerAnswerFeedback('wrong');
      onWrongPenalty?.();
      const penaltyTag = wrongPenalty > 0 ? ` (-${wrongPenalty} PTS)` : '';
      setReactorError(
        `Reactor desync on Stage ${stage}!${penaltyTag} Replaying Stage ${stage}...`
      );
      schedule(() => {
        setWrongNode(null);
        playStageSequence(stage);
      }, 980);
    }
  };

  return (
    <div>
      <div className="minigame-header">
        <div>
          <div
            className="font-pixel"
            style={{
              fontSize: '0.64rem',
              color: 'var(--future-color)',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <CyberCubeIcon size={16} />
            ERA 03 · CHRONOS REACTOR OVERRIDE
          </div>
          <h3
            className="font-future"
            style={{ fontSize: '1.3rem', marginTop: 4, color: 'var(--future-bright)' }}
          >
            {phase === 'rings' ? 'Phase 01: 5-Ring Orbital Sync' : 'Phase 02: Start Reactor (9 Stages)'}
          </h3>
        </div>
        <button
          type="button"
          className="minigame-close"
          onClick={() => {
            clearScheduledTimers();
            onClose();
          }}
          aria-label="Close mini-game"
        >
          ✕
        </button>
      </div>

      {phase === 'rings' ? (
        <div>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
            Align all <strong style={{ color: '#ffffff' }}>5 orbital ring notches</strong> to{' '}
            <strong style={{ color: 'var(--future-color)' }}>0° NORTH (12 o&apos;clock)</strong> to
            unlock the Reactor console.
          </p>

          <div className="orbital-rings-stage orbital-five-stage" aria-label="5-ring orbital alignment display">
            <div
              style={{
                position: 'absolute',
                top: -14,
                left: '50%',
                transform: 'translateX(-50%)',
                fontFamily: 'var(--font-pixel)',
                fontSize: '0.58rem',
                color: allRingsAligned ? 'var(--success)' : 'var(--future-color)',
                whiteSpace: 'nowrap',
              }}
            >
              ▼ 0° N ({alignedCount}/5)
            </div>

            {RING_SPECS.map((ring, idx) => {
              const angle = ringAngles[idx];
              const aligned = isRingAligned(angle);
              return (
                <div
                  key={ring.label}
                  className={`orbital-ring-circle ${aligned ? 'aligned' : ''}`}
                  style={{
                    width: ring.size,
                    height: ring.size,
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
                fontSize: '0.7rem',
                color: allRingsAligned ? 'var(--success)' : 'var(--future-bright)',
                fontWeight: 700,
              }}
            >
              {allRingsAligned ? 'SYNCED' : `${alignedCount}/5`}
            </div>
          </div>

          <div className="orbital-five-controls">
            {RING_SPECS.map((ring, idx) => {
              const angle = ringAngles[idx];
              const aligned = isRingAligned(angle);
              return (
                <button
                  key={ring.label}
                  type="button"
                  id={`ring-rotate-${idx}`}
                  className="tv-btn tv-btn-ghost tv-btn-sm orbital-ring-btn"
                  style={{
                    borderColor: aligned ? 'var(--success)' : 'rgba(92,225,230,0.35)',
                    color: aligned ? 'var(--success)' : 'var(--future-bright)',
                  }}
                  onClick={() => rotateRing(idx)}
                >
                  <span className="font-pixel" style={{ fontSize: '0.54rem' }}>
                    R{idx + 1} · {ring.label}
                  </span>
                  <span className="font-mono" style={{ fontSize: '0.74rem' }}>
                    {aligned ? '0° ✓' : `${angle}°`}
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
            onClick={() => setPhase('reactor')}
          >
            {allRingsAligned ? 'ENGAGE 9-STAGE REACTOR ►' : `ALIGN ALL 5 RINGS TO 0° NORTH (${alignedCount}/5)`}
          </button>
        </div>
      ) : (
        <div>
          {/* 9-Stage Progress LEDs (Among Us Start Reactor style) */}
          <div className="reactor-stage-strip" aria-label={`Stage ${stage} of ${TOTAL_STAGES}`}>
            {Array.from({ length: TOTAL_STAGES }, (_, idx) => {
              const num = idx + 1;
              const isDone = num < stage || (num === stage && stageClearedFlash);
              const isCurrent = num === stage && !stageClearedFlash;
              return (
                <div
                  key={num}
                  className={`reactor-stage-led ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}
                  title={`Stage ${num}`}
                >
                  {num}
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
              marginBottom: 10,
            }}
          >
            <span
              className="font-mono"
              style={{
                fontSize: '0.8rem',
                color: stageClearedFlash
                  ? 'var(--success)'
                  : isPlayingSeq
                    ? 'var(--past-color)'
                    : 'var(--future-bright)',
                fontWeight: 700,
              }}
            >
              {stageClearedFlash
                ? stage >= TOTAL_STAGES
                  ? 'REACTOR ONLINE ✓'
                  : `STAGE ${stage} CLEARED ✓ — NEXT STAGE...`
                : isPlayingSeq
                  ? `STAGE ${stage}/9 · WATCH REACTOR SIGNAL...`
                  : `STAGE ${stage}/9 · REPEAT (${userSeq.length}/${stage})`}
            </span>

            <button
              type="button"
              id="reactor-replay-btn"
              className="tv-btn tv-btn-ghost tv-btn-sm"
              style={{ padding: '4px 10px', minHeight: 30, fontSize: '0.72rem' }}
              onClick={() => {
                setReactorError('');
                playStageSequence(stage);
              }}
              disabled={isPlayingSeq || stageClearedFlash}
            >
              Replay Stage {stage} ↻
            </button>
          </div>

          {/* 3×3 Reactor Light Matrix (9 lights, strictly 1 lit at a time) */}
          <div
            className={`reactor-grid ${isPlayingSeq ? 'is-watching' : 'is-input'} ${stageClearedFlash ? 'is-cleared' : ''}`}
            role="group"
            aria-label="9-light Reactor Matrix"
          >
            {Array.from({ length: TOTAL_LIGHTS }, (_, padId) => {
              const isLit = litNode === padId;
              const isWrong = wrongNode === padId;
              return (
                <button
                  key={padId}
                  type="button"
                  id={`reactor-pad-${padId}`}
                  className={`reactor-pad-btn ${isLit ? 'lit' : ''} ${isWrong ? 'wrong' : ''}`}
                  disabled={isPlayingSeq || stageClearedFlash}
                  onClick={() => handleNodeTap(padId)}
                  aria-label={`Reactor light ${padId + 1}`}
                >
                  <span className="reactor-pad-core" />
                  <span className="reactor-pad-num">0{padId + 1}</span>
                </button>
              );
            })}
          </div>

          <div
            style={{
              textAlign: 'center',
              fontSize: '0.74rem',
              color: 'var(--text-muted)',
              marginTop: 4,
            }}
          >
            Randomized every attempt · No timer · Wrong light: -{wrongPenalty} PTS (stays on Stage {stage})
          </div>

          {reactorError && (
            <div className="feedback-banner error" style={{ marginTop: 10 }}>
              {reactorError}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
