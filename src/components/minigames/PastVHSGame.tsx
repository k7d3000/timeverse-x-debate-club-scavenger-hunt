import React, { useEffect, useRef, useState } from 'react';
import { triggerAnswerFeedback } from '../../lib/soundFx';
import { CassetteIcon } from '../Icons';

interface PastVHSGameProps {
  wrongPenalty?: number;
  onWrongPenalty?: () => void;
  onSuccess: () => void;
  onClose: () => void;
}

const TARGET_FREQ = 98.4;

const RETRO_QUESTIONS = [
  {
    prompt:
      'On classic SpaceToon TV, which "planet" broadcast action-packed adventure cartoons like Detective Conan and Dragon Ball?',
    options: ['Planet of Action', 'Planet of Comedy', 'Planet of History', 'Planet of Sports'],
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

const CLEAR_BROADCAST =
  'Transmission clear! Welcome to TimeVerse 1996. Signal locked at 98.4 megahertz. Insert cartridge to continue.';

function scrambleText(text: string, clarity: number): string {
  if (clarity >= 0.92) return text;
  const glitchChars = '▓▒░#*~!?%$';
  return text
    .split('')
    .map((ch, idx) => {
      if (ch === ' ') return ' ';
      const hash = Math.abs(Math.sin(idx * 17.3 + Math.round(clarity * 20)));
      return hash < clarity ? ch : glitchChars[idx % glitchChars.length];
    })
    .join('');
}

export const PastVHSGame: React.FC<PastVHSGameProps> = ({
  wrongPenalty = 0,
  onWrongPenalty,
  onSuccess,
  onClose,
}) => {
  const [phase, setPhase] = useState<'tune' | 'switching' | 'trivia'>('tune');
  const [freq, setFreq] = useState(89.2);
  const [audioOn, setAudioOn] = useState(false);
  const [qIndex, setQIndex] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [wrongMsg, setWrongMsg] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const staticGainRef = useRef<GainNode | null>(null);
  const voiceGainRef = useRef<GainNode | null>(null);
  const voiceFilterRef = useRef<BiquadFilterNode | null>(null);
  const chatterTimerRef = useRef<number | null>(null);
  const switchTimerRef = useRef<number | null>(null);
  const spokenLockedRef = useRef(false);
  const freqRef = useRef(freq);
  freqRef.current = freq;

  const distance = Math.abs(freq - TARGET_FREQ);
  const clarity = Math.max(0, Math.min(1, 1 - distance / 7.5));
  const signalStrength = Math.max(6, Math.round(clarity * 100));
  const isLocked = distance <= 0.8;

  // Cleanly tear down Web Audio & speech synthesis
  const stopAudioEngine = () => {
    if (chatterTimerRef.current) {
      window.clearInterval(chatterTimerRef.current);
      chatterTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
      staticGainRef.current = null;
      voiceGainRef.current = null;
      voiceFilterRef.current = null;
    }
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // ignore
    }
  };

  // Start Among Us-style live radio static + muffled garbled voice chatter
  const startAudioEngine = () => {
    if (audioCtxRef.current) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      // 1) White-noise radio static buffer
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const staticBandpass = ctx.createBiquadFilter();
      staticBandpass.type = 'bandpass';
      staticBandpass.frequency.value = 1450;
      staticBandpass.Q.value = 0.8;

      const staticGain = ctx.createGain();
      staticGain.gain.value = 0.14;
      staticGainRef.current = staticGain;

      whiteNoise.connect(staticBandpass);
      staticBandpass.connect(staticGain);
      staticGain.connect(ctx.destination);
      whiteNoise.start();

      // 2) Muffled / garbled radio voice transmission oscillator (Among Us comms vibe!)
      const voiceOsc = ctx.createOscillator();
      voiceOsc.type = 'sawtooth';
      voiceOsc.frequency.value = 145;

      const voiceFilter = ctx.createBiquadFilter();
      voiceFilter.type = 'bandpass';
      voiceFilter.frequency.value = 720;
      voiceFilter.Q.value = 3.2;
      voiceFilterRef.current = voiceFilter;

      const voiceGain = ctx.createGain();
      voiceGain.gain.value = 0.04;
      voiceGainRef.current = voiceGain;

      voiceOsc.connect(voiceFilter);
      voiceFilter.connect(voiceGain);
      voiceGain.connect(ctx.destination);
      voiceOsc.start();

      // Modulate muffled "talking" syllable bursts continuously while off-signal
      chatterTimerRef.current = window.setInterval(() => {
        const currentDist = Math.abs(freqRef.current - TARGET_FREQ);
        if (!audioCtxRef.current || !voiceGainRef.current || !voiceFilterRef.current) return;
        const now = audioCtxRef.current.currentTime;
        if (currentDist <= 0.8) {
          // Crystal clear lock — silence garbled chatter so real voice shines
          voiceGainRef.current.gain.setTargetAtTime(0.0001, now, 0.08);
        } else {
          // Speech-like syllable cadence muffled by static
          const talkingBurst = Math.random() > 0.34;
          const prox = Math.max(0.15, 1 - currentDist / 10);
          voiceOsc.frequency.setTargetAtTime(115 + Math.random() * 95, now, 0.04);
          voiceFilterRef.current.frequency.setTargetAtTime(
            420 + prox * 850 + Math.random() * 280,
            now,
            0.05
          );
          voiceGainRef.current.gain.setTargetAtTime(
            talkingBurst ? 0.025 + prox * 0.045 : 0.002,
            now,
            0.03
          );
        }
      }, 135);

      setAudioOn(true);
    } catch {
      // Browser blocked audio or unsupported
    }
  };

  // Play warm lock chime + clear spoken radio broadcast when dialed onto 98.4 MHz
  const playClearTransmission = () => {
    if (audioCtxRef.current) {
      const ctx = audioCtxRef.current;
      const now = ctx.currentTime;
      const chime = ctx.createOscillator();
      const chimeGain = ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(523.25, now);
      chime.frequency.exponentialRampToValueAtTime(783.99, now + 0.14);
      chimeGain.gain.setValueAtTime(0.11, now);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      chime.connect(chimeGain);
      chimeGain.connect(ctx.destination);
      chime.start(now);
      chime.stop(now + 0.34);
    }

    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(CLEAR_BROADCAST);
        utter.rate = 1.03;
        utter.pitch = 1.0;
        utter.volume = 0.95;
        window.speechSynthesis.speak(utter);
      }
    } catch {
      // ignore if speech synthesis unavailable
    }
  };

  // Dynamically cross-fade static noise vs. clear broadcast as dial moves
  useEffect(() => {
    if (!audioOn || !audioCtxRef.current || !staticGainRef.current) return;
    const now = audioCtxRef.current.currentTime;
    const staticVol = isLocked ? 0.002 : Math.max(0.018, (1 - clarity) * 0.17);
    staticGainRef.current.gain.setTargetAtTime(staticVol, now, 0.06);

    if (isLocked && !spokenLockedRef.current) {
      spokenLockedRef.current = true;
      playClearTransmission();
    } else if (!isLocked && spokenLockedRef.current) {
      spokenLockedRef.current = false;
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // ignore
      }
    }
  }, [freq, audioOn, isLocked, clarity]);

  // Cleanup audio when switching to trivia or closing modal
  useEffect(() => {
    if (phase !== 'tune') {
      stopAudioEngine();
    }
    return () => {
      stopAudioEngine();
    };
  }, [phase]);

  useEffect(() => {
    return () => {
      if (switchTimerRef.current) {
        window.clearTimeout(switchTimerRef.current);
      }
    };
  }, []);

  // Real-time Among Us-style dual-waveform oscilloscope canvas
  useEffect(() => {
    if (phase !== 'tune' || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let t = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      const mid = h / 2;
      const dist = Math.abs(freqRef.current - TARGET_FREQ);
      const locked = dist <= 0.8;
      const jitter = locked ? 0 : Math.min(20, dist * 3.4);

      ctx.clearRect(0, 0, w, h);

      // Subtle oscilloscope grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, mid);
      ctx.lineTo(w, mid);
      ctx.stroke();

      // Target clean emerald wave (Among Us target line)
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.52)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 3) {
        const y = mid + Math.sin(x * 0.038 + t * 0.07) * 26;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Player's live tuned signal wave (morphs & snaps right onto target!)
      ctx.strokeStyle = locked ? '#4ade80' : '#f5c563';
      ctx.lineWidth = locked ? 3 : 2.2;
      ctx.shadowBlur = locked ? 12 : 6;
      ctx.shadowColor = locked ? '#4ade80' : '#f5c563';
      ctx.beginPath();
      const freqShift = 0.038 + (freqRef.current - TARGET_FREQ) * 0.0055;
      for (let x = 0; x <= w; x += 3) {
        const noise = (Math.random() - 0.5) * jitter;
        const y = mid + Math.sin(x * freqShift + t * 0.07) * (26 - dist * 1.1) + noise;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      t += 1;
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [phase]);

  const handleSliderChange = (val: number) => {
    if (!audioOn) {
      startAudioEngine();
    }
    setFreq(val);
  };

  const handleToggleAudio = () => {
    if (audioOn) {
      stopAudioEngine();
      setAudioOn(false);
    } else {
      startAudioEngine();
    }
  };

  const handleAnswer = (idx: number) => {
    if (selectedIdx !== null) return;
    setSelectedIdx(idx);
    const currentQ = RETRO_QUESTIONS[qIndex];
    if (idx === currentQ.correctIdx) {
      triggerAnswerFeedback('correct');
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
      triggerAnswerFeedback('wrong');
      onWrongPenalty?.();
      const penaltyTag = wrongPenalty > 0 ? ` (-${wrongPenalty} PTS)` : '';
      setWrongMsg(`Static interference!${penaltyTag} Rewind that thought and pick another answer.`);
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
            ERA 01 · RETRO RADIO &amp; VHS LOCK
          </div>
          <h3 className="font-display-slant" style={{ fontSize: '1.65rem', marginTop: 4 }}>
            TimeVision Signal Tuner
          </h3>
        </div>
        <button
          type="button"
          className="minigame-close"
          onClick={() => {
            stopAudioEngine();
            onClose();
          }}
          aria-label="Close mini-game"
        >
          ✕
        </button>
      </div>

      {phase === 'tune' ? (
        <div>
          <div className="vhs-tuner-screen">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontFamily: 'var(--font-mono)', fontSize: '0.76rem' }}>
              <span style={{ color: 'var(--past-color)' }}>COMMS · LIVE AUDIO TUNER</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ color: isLocked ? 'var(--success)' : 'var(--text-secondary)' }}>
                  CLARITY: {signalStrength}% {isLocked ? '· LOCKED!' : ''}
                </span>
                <button
                  type="button"
                  id="radio-audio-toggle"
                  className="tv-btn tv-btn-ghost"
                  style={{ padding: '4px 10px', minHeight: 28, fontSize: '0.7rem' }}
                  onClick={handleToggleAudio}
                >
                  {audioOn ? '🔊 Sound ON' : '🔇 Enable Audio'}
                </button>
              </div>
            </div>

            <canvas
              ref={canvasRef}
              width={520}
              height={112}
              className="radio-scope-canvas"
              aria-label="Radio waveform oscilloscope"
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Match the amber wave to the green wave
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '1.25rem', fontWeight: 700, color: isLocked ? 'var(--success)' : '#ffffff' }}>
                {freq.toFixed(1)} MHz
              </span>
            </div>

            <div className="radio-transcript-box" aria-live="polite">
              <span style={{ color: isLocked ? 'var(--success)' : 'var(--past-color)', marginRight: 6 }}>
                {isLocked ? '[CLEAR VOICE]' : '[STATIC]'}
              </span>
              {scrambleText(CLEAR_BROADCAST, isLocked ? 1 : clarity * 0.72)}
            </div>
          </div>

          <div style={{ marginBottom: 18 }}>
            <label htmlFor="vhs-freq-slider" className="tv-field-label" style={{ display: 'block', marginBottom: 8 }}>
              TUNE RADIO DIAL (88.0 – 106.0 MHz · LISTEN FOR CLEAR VOICE)
            </label>
            <input
              id="vhs-freq-slider"
              type="range"
              min={88.0}
              max={106.0}
              step={0.2}
              value={freq}
              onChange={(e) => handleSliderChange(parseFloat(e.target.value))}
              className="vhs-slider"
            />
          </div>

          <button
            type="button"
            id="vhs-lock-signal-btn"
            className={`tv-btn ${isLocked ? 'tv-btn-past' : 'tv-btn-ghost'}`}
            style={{ width: '100%' }}
            disabled={!isLocked}
            onClick={() => {
              stopAudioEngine();
              setPhase('switching');
              if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current);
              switchTimerRef.current = window.setTimeout(() => {
                setPhase('trivia');
              }, 650);
            }}
          >
            <CassetteIcon size={20} />
            {isLocked ? 'SIGNAL CLEAR — INSERT CARTRIDGE ►' : 'TUNE UNTIL VOICE IS CRYSTAL CLEAR...'}
          </button>
        </div>
      ) : phase === 'switching' ? (
        <div className="vhs-channel-switch" role="status" aria-live="polite">
          <div style={{ color: 'var(--past-color)' }}>
            <CassetteIcon size={36} />
          </div>
          <div className="font-pixel" style={{ fontSize: '0.68rem', color: 'var(--success)' }}>
            98.4 MHz SIGNAL LOCKED ✓
          </div>
          <div className="font-display-slant" style={{ fontSize: '1.45rem', color: '#ffffff' }}>
            LOADING NOSTALGIA QUESTIONS...
          </div>
          <div className="vhs-switch-progress-track">
            <div className="vhs-switch-progress-fill" />
          </div>
        </div>
      ) : (
        <div className="vhs-trivia-enter">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <span className="font-pixel" style={{ fontSize: '0.64rem', color: 'var(--past-color)' }}>
              NOSTALGIA SEAL {qIndex + 1} OF {RETRO_QUESTIONS.length}
            </span>
            <span className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--success)' }}>
              98.4 MHz LOCKED ✓
            </span>
          </div>

          <div key={qIndex} className="vhs-question-fade">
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
