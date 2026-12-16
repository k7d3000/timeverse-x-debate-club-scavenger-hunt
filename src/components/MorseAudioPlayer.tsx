import React, { useCallback, useEffect, useRef, useState } from 'react';

interface MorseAudioPlayerProps {
  word: string;
  label?: string;
}

const MORSE_TABLE: Record<string, string> = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
  '0': '-----',
  '1': '.----',
  '2': '..---',
  '3': '...--',
  '4': '....-',
  '5': '.....',
  '6': '-....',
  '7': '--...',
  '8': '---..',
  '9': '----.',
};

// Clear, comfortable ear-readable Morse timing (~15.6s total for CHRONO)
const DOT_SEC = 0.21;
const DASH_SEC = DOT_SEC * 3;
const INTRA_GAP_SEC = DOT_SEC;
const LETTER_GAP_SEC = 0.85;

export const MorseAudioPlayer: React.FC<MorseAudioPlayerProps> = ({
  word,
  label = '2099 INTERCEPTED MORSE TRANSMISSION',
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [pulseActive, setPulseActive] = useState(false);
  const [progressPct, setProgressPct] = useState(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number>(0);

  const stopPlayback = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setIsPlaying(false);
    setPulseActive(false);
    setProgressPct(0);
  }, []);

  useEffect(() => {
    return () => stopPlayback();
  }, [stopPlayback]);

  const startPlayback = () => {
    stopPlayback();
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const cleanLetters = word
        .toUpperCase()
        .split('')
        .filter((ch) => Boolean(MORSE_TABLE[ch]));

      const leadInSec = 0.18;
      let cursor = ctx.currentTime + leadInSec;
      const pulseWindows: Array<{ startMs: number; endMs: number }> = [];

      // Subtle radio carrier hum in the background while transmitting
      const startWallMs = performance.now();

      cleanLetters.forEach((ch, letterIdx) => {
        const code = MORSE_TABLE[ch];
        for (let i = 0; i < code.length; i++) {
          const sym = code[i];
          const dur = sym === '-' ? DASH_SEC : DOT_SEC;

          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(720, cursor);

          // Crisp envelope to avoid pops/clicks
          gain.gain.setValueAtTime(0.0001, cursor);
          gain.gain.linearRampToValueAtTime(0.16, cursor + 0.009);
          gain.gain.setValueAtTime(0.16, Math.max(cursor + 0.01, cursor + dur - 0.01));
          gain.gain.exponentialRampToValueAtTime(0.0001, cursor + dur);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(cursor);
          osc.stop(cursor + dur + 0.015);

          const relStartMs = (cursor - ctx.currentTime) * 1000;
          pulseWindows.push({ startMs: relStartMs, endMs: relStartMs + dur * 1000 });

          cursor += dur;
          if (i < code.length - 1) {
            cursor += INTRA_GAP_SEC;
          }
        }
        if (letterIdx < cleanLetters.length - 1) {
          cursor += LETTER_GAP_SEC;
        }
      });

      const totalMs = Math.max(400, (cursor - ctx.currentTime + 0.25) * 1000);
      setIsPlaying(true);

      pulseWindows.forEach(({ startMs, endMs }) => {
        timersRef.current.push(window.setTimeout(() => setPulseActive(true), Math.max(0, startMs)));
        timersRef.current.push(window.setTimeout(() => setPulseActive(false), Math.max(0, endMs)));
      });

      const tickProgress = () => {
        const elapsed = performance.now() - startWallMs;
        const pct = Math.min(100, Math.round((elapsed / totalMs) * 100));
        setProgressPct(pct);
        if (elapsed < totalMs) {
          rafRef.current = requestAnimationFrame(tickProgress);
        }
      };
      rafRef.current = requestAnimationFrame(tickProgress);

      timersRef.current.push(
        window.setTimeout(() => {
          stopPlayback();
        }, totalMs)
      );
    } catch {
      stopPlayback();
    }
  };

  return (
    <div className={`morse-player-box ${isPlaying ? 'playing' : ''} ${pulseActive ? 'beeping' : ''}`}>
      <div className="morse-player-top">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className={`morse-signal-led ${pulseActive ? 'lit' : ''}`} />
          <span className="font-pixel" style={{ fontSize: '0.58rem', color: 'var(--future-color)', letterSpacing: '0.08em' }}>
            {label}
          </span>
        </div>
        <span className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
          AUDIO ONLY · 720 Hz
        </span>
      </div>

      <div className="morse-progress-track" aria-hidden="true">
        <div className="morse-progress-fill" style={{ width: `${progressPct}%` }} />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
        <button
          type="button"
          id="morse-audio-play-btn"
          className={`tv-btn tv-btn-sm ${isPlaying ? 'tv-btn-present' : 'tv-btn-future'}`}
          onClick={isPlaying ? stopPlayback : startPlayback}
        >
          {isPlaying ? '■ Stop Signal' : '🔊 Play 2099 Morse Signal'}
        </button>
        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
          {isPlaying ? 'Listening... write down each dot & dash!' : 'Turn up phone volume & decode by ear'}
        </span>
      </div>
    </div>
  );
};
