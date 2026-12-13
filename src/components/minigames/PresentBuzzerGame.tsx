import React, { useEffect, useState } from 'react';
import { DebateClubIcon } from '../Icons';

interface PresentBuzzerGameProps {
  onSuccess: () => void;
  onClose: () => void;
}

const BUZZER_ROUNDS = [
  {
    tag: 'ROUND 01 · SPOT THE FALLACY',
    statement:
      '"Everyone at GUtech is lining up for the PS5 Free Play arena, so the Present Era is objectively the greatest era in history!"',
    question: 'Buzz in with the logical fallacy committed here:',
    options: [
      'Ad Populum (Bandwagon Fallacy)',
      'Strawman Fallacy',
      'Circular Reasoning',
      'Slippery Slope',
    ],
    correctIdx: 0,
  },
  {
    tag: 'ROUND 02 · DEBATE CLUB REBUTTAL',
    statement:
      'Motion: "This House Believes that AI will make human creativity obsolete." Opponent says: "AI can generate images in 2 seconds, so artists have no value anymore."',
    question: 'Choose the sharpest, most logical Debate Club counter-argument:',
    options: [
      'Artists just need to draw faster than computers.',
      'Speed of generation is not equivalent to lived human intent, cultural context, or original meaning.',
      'Computers did not exist in the 1980s so this motion is invalid.',
      'We should unplug all Wi-Fi on campus immediately.',
    ],
    correctIdx: 1,
  },
  {
    tag: 'ROUND 03 · RED HERRING ALERT',
    statement:
      'Question: "Should universities fund student esports tournaments?" Speaker replies: "Look, campus parking has been really crowded lately, and that proves we need better transit!"',
    question: 'What rhetorical tactic did the speaker just pull?',
    options: [
      'Valid Statistical Evidence',
      'Appeal to Authority',
      'Red Herring (Changing the Subject)',
      'False Dilemma',
    ],
    correctIdx: 2,
  },
];

const ROUND_SECONDS = 18;

export const PresentBuzzerGame: React.FC<PresentBuzzerGameProps> = ({ onSuccess, onClose }) => {
  const [roundIdx, setRoundIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [status, setStatus] = useState<'playing' | 'timeout' | 'wrong'>('playing');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  useEffect(() => {
    if (status !== 'playing' || selectedIdx !== null) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 0.1) {
          setStatus('timeout');
          return 0;
        }
        return Math.max(0, Number((prev - 0.1).toFixed(1)));
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [status, selectedIdx, roundIdx]);

  const handleBuzz = (idx: number) => {
    if (status !== 'playing' || selectedIdx !== null) return;
    setSelectedIdx(idx);
    const round = BUZZER_ROUNDS[roundIdx];
    if (idx === round.correctIdx) {
      window.setTimeout(() => {
        if (roundIdx + 1 < BUZZER_ROUNDS.length) {
          setRoundIdx((r) => r + 1);
          setSelectedIdx(null);
          setTimeLeft(ROUND_SECONDS);
        } else {
          onSuccess();
        }
      }, 500);
    } else {
      setStatus('wrong');
    }
  };

  const handleRetryRound = () => {
    setSelectedIdx(null);
    setTimeLeft(ROUND_SECONDS);
    setStatus('playing');
  };

  const round = BUZZER_ROUNDS[roundIdx];
  const pct = Math.max(0, (timeLeft / ROUND_SECONDS) * 100);

  return (
    <div>
      <div className="minigame-header">
        <div>
          <div className="font-pixel" style={{ fontSize: '0.64rem', color: 'var(--present-color)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <DebateClubIcon size={15} />
            ERA 02 · DEBATE CLUB BUZZER BATTLE
          </div>
          <h3 className="font-display-slant" style={{ fontSize: '1.65rem', marginTop: 4 }}>
            Rhetoric Reflex Arena
          </h3>
        </div>
        <button type="button" className="minigame-close" onClick={onClose} aria-label="Close mini-game">
          ✕
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span className="font-pixel" style={{ fontSize: '0.64rem', color: 'var(--present-bright)' }}>
          {round.tag} ({roundIdx + 1}/{BUZZER_ROUNDS.length})
        </span>
        <span className="font-mono" style={{ fontWeight: 700, color: timeLeft < 5 ? 'var(--danger)' : 'var(--present-color)' }}>
          {timeLeft.toFixed(1)}s
        </span>
      </div>

      <div className="buzzer-timer-bar">
        <div className="buzzer-timer-fill" style={{ width: `${pct}%` }} />
      </div>

      <div className="station-riddle-box present" style={{ marginBottom: 14 }}>
        <div style={{ fontStyle: 'italic', marginBottom: 8 }}>{round.statement}</div>
        <div style={{ fontSize: '0.86rem', color: 'var(--present-bright)', fontWeight: 600 }}>
          {round.question}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {round.options.map((opt, idx) => {
          const isSelected = selectedIdx === idx;
          const isCorrect = idx === round.correctIdx;
          let cls = '';
          if (isSelected) cls = isCorrect ? 'correct' : 'wrong';

          return (
            <button
              key={opt}
              type="button"
              className={`quiz-option-btn ${cls}`}
              onClick={() => handleBuzz(idx)}
              disabled={status !== 'playing' || selectedIdx !== null}
            >
              <span className="font-pixel" style={{ fontSize: '0.66rem', color: 'var(--present-color)' }}>
                0{idx + 1}
              </span>
              <span>{opt}</span>
            </button>
          );
        })}
      </div>

      {(status === 'timeout' || status === 'wrong') && (
        <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="feedback-banner error">
            {status === 'timeout'
              ? 'Buzzer expired! The floor yields — hit retry to take this round again.'
              : 'Objection overruled! Not quite the right call — give this round another shot.'}
          </div>
          <button type="button" className="tv-btn tv-btn-present tv-btn-sm" onClick={handleRetryRound}>
            Retry Round {roundIdx + 1} ►
          </button>
        </div>
      )}
    </div>
  );
};
