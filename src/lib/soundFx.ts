export type FeedbackKind = 'correct' | 'wrong' | 'victory';

type FeedbackListener = (kind: FeedbackKind) => void;

const listeners = new Set<FeedbackListener>();
const MUTE_KEY = 'timeverse_sfx_muted_v1';

let sharedCtx: AudioContext | null = null;
let sfxMuted = false;

try {
  sfxMuted = localStorage.getItem(MUTE_KEY) === '1';
} catch {
  sfxMuted = false;
}

function getAudioContext(): AudioContext | null {
  try {
    if (!sharedCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      sharedCtx = new AudioCtx();
    }
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function isSfxMuted(): boolean {
  return sfxMuted;
}

export function setSfxMuted(muted: boolean): void {
  sfxMuted = muted;
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // ignore
  }
}

export function subscribeAnswerFeedback(listener: FeedbackListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Play crisp rising emerald synth chime */
export function playCorrectSfx(): void {
  if (sfxMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
    const start = now + idx * 0.055;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.14, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.3);
  });
}

/** Play celebratory fanfare when conquering a gate or completing all 12 missions */
export function playVictorySfx(): void {
  if (sfxMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const start = now + idx * 0.075;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.16, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.42);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.45);
  });
}

/** Play punchy low two-step wrong-answer game buzzer */
export function playWrongSfx(): void {
  if (sfxMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const tones = [
    { start: 0, dur: 0.14, fStart: 210, fEnd: 175 },
    { start: 0.13, dur: 0.22, fStart: 165, fEnd: 118 },
  ];

  tones.forEach(({ start, dur, fStart, fEnd }) => {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(fStart, now + start);
    osc.frequency.exponentialRampToValueAtTime(fEnd, now + start + dur);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, now + start);

    gain.gain.setValueAtTime(0.0001, now + start);
    gain.gain.linearRampToValueAtTime(0.14, now + start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + start + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + start);
    osc.stop(now + start + dur + 0.02);
  });
}

/** Fire BOTH the Web Audio sound effect AND the global green/red screen flash */
export function triggerAnswerFeedback(kind: FeedbackKind): void {
  if (kind === 'correct') {
    playCorrectSfx();
  } else if (kind === 'victory') {
    playVictorySfx();
  } else {
    playWrongSfx();
  }
  listeners.forEach((fn) => fn(kind));
}
