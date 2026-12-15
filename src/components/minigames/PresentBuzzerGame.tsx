import React, { useEffect, useRef, useState } from 'react';
import { triggerAnswerFeedback } from '../../lib/soundFx';
import {
  CassetteIcon,
  CyberCubeIcon,
  DebateClubIcon,
  GamepadIcon,
  HeadphonesIcon,
  PixelHourglassIcon,
  VRHeadsetIcon,
} from '../Icons';

interface PresentBuzzerGameProps {
  wrongPenalty?: number;
  onWrongPenalty?: () => void;
  onSuccess: () => void;
  onClose: () => void;
}

type TileIconType =
  | 'gamepad'
  | 'mic'
  | 'wheel'
  | 'cassette'
  | 'vr'
  | 'cube'
  | 'headphones'
  | 'hourglass';

interface TileCheckRound {
  title: string;
  targetType: TileIconType;
  tiles: { id: number; type: TileIconType; label: string }[];
}

const MicSvg: React.FC = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
    <rect x="9" y="3" width="6" height="11" rx="3" stroke="#ff7eb6" strokeWidth="1.9" fill="rgba(255,126,182,0.16)" />
    <path d="M5.5 11.5C5.5 15.1 8.4 18 12 18C15.6 18 18.5 15.1 18.5 11.5" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M12 18V21M8.5 21H15.5" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const WheelSvg: React.FC = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="9" stroke="#f5c563" strokeWidth="2.1" fill="rgba(245,197,99,0.12)" />
    <circle cx="12" cy="12" r="2.6" fill="#ff7eb6" />
    <path d="M12 3V9.4M5 16L9.7 13.3M19 16L14.3 13.3" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const TileGlyph: React.FC<{ type: TileIconType }> = ({ type }) => {
  switch (type) {
    case 'gamepad':
      return <GamepadIcon size={28} />;
    case 'mic':
      return <MicSvg />;
    case 'wheel':
      return <WheelSvg />;
    case 'cassette':
      return <CassetteIcon size={26} />;
    case 'vr':
      return <VRHeadsetIcon size={26} />;
    case 'cube':
      return <CyberCubeIcon size={26} />;
    case 'headphones':
      return <HeadphonesIcon size={26} />;
    default:
      return <PixelHourglassIcon size={24} />;
  }
};

const TILE_CHECK_ROUNDS: TileCheckRound[] = [
  {
    title: 'GAMING CONTROLLERS',
    targetType: 'gamepad',
    tiles: [
      { id: 0, type: 'cassette', label: 'Tape' },
      { id: 1, type: 'gamepad', label: 'Controller' },
      { id: 2, type: 'vr', label: 'VR' },
      { id: 3, type: 'gamepad', label: 'Controller' },
      { id: 4, type: 'hourglass', label: 'Time' },
      { id: 5, type: 'cube', label: 'AI Core' },
      { id: 6, type: 'headphones', label: 'Audio' },
      { id: 7, type: 'wheel', label: 'Racing' },
      { id: 8, type: 'gamepad', label: 'Controller' },
    ],
  },
  {
    title: 'DEBATE MICROPHONES',
    targetType: 'mic',
    tiles: [
      { id: 0, type: 'mic', label: 'Debate Mic' },
      { id: 1, type: 'vr', label: 'VR' },
      { id: 2, type: 'mic', label: 'Debate Mic' },
      { id: 3, type: 'cassette', label: 'Tape' },
      { id: 4, type: 'gamepad', label: 'Controller' },
      { id: 5, type: 'hourglass', label: 'Time' },
      { id: 6, type: 'cube', label: 'AI Core' },
      { id: 7, type: 'mic', label: 'Debate Mic' },
      { id: 8, type: 'headphones', label: 'Audio' },
    ],
  },
  {
    title: 'RACING STEERING WHEELS',
    targetType: 'wheel',
    tiles: [
      { id: 0, type: 'headphones', label: 'Audio' },
      { id: 1, type: 'cube', label: 'AI Core' },
      { id: 2, type: 'wheel', label: 'MDK Wheel' },
      { id: 3, type: 'mic', label: 'Mic' },
      { id: 4, type: 'wheel', label: 'MDK Wheel' },
      { id: 5, type: 'cassette', label: 'Tape' },
      { id: 6, type: 'wheel', label: 'MDK Wheel' },
      { id: 7, type: 'vr', label: 'VR' },
      { id: 8, type: 'gamepad', label: 'Controller' },
    ],
  },
];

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

export const PresentBuzzerGame: React.FC<PresentBuzzerGameProps> = ({
  wrongPenalty = 0,
  onWrongPenalty,
  onSuccess,
  onClose,
}) => {
  // Stage 1: 3-round Google-style visual tile check before entering the questions
  const [stage, setStage] = useState<'tilecheck' | 'buzzer'>('tilecheck');
  const [tileRoundIdx, setTileRoundIdx] = useState(0);
  const [pickedTiles, setPickedTiles] = useState<number[]>([]);
  const [tileError, setTileError] = useState('');

  // Stage 2: Rhetoric Reflex Buzzer Battle
  const [roundIdx, setRoundIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [status, setStatus] = useState<'playing' | 'timeout' | 'wrong'>('playing');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const onWrongPenaltyRef = useRef(onWrongPenalty);
  onWrongPenaltyRef.current = onWrongPenalty;

  useEffect(() => {
    if (stage !== 'buzzer' || status !== 'playing' || selectedIdx !== null) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, Number((prev - 0.1).toFixed(1))));
    }, 100);
    return () => window.clearInterval(timer);
  }, [stage, status, selectedIdx, roundIdx]);

  useEffect(() => {
    if (stage === 'buzzer' && status === 'playing' && selectedIdx === null && timeLeft <= 0) {
      setStatus('timeout');
      triggerAnswerFeedback('wrong');
      onWrongPenaltyRef.current?.();
    }
  }, [stage, status, selectedIdx, timeLeft]);

  const currentTileRound = TILE_CHECK_ROUNDS[tileRoundIdx];

  const toggleTile = (id: number) => {
    setTileError('');
    setPickedTiles((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleVerifyTiles = () => {
    const expectedIds = currentTileRound.tiles
      .filter((t) => t.type === currentTileRound.targetType)
      .map((t) => t.id)
      .sort();
    const chosen = [...pickedTiles].sort();

    const exactMatch =
      expectedIds.length === chosen.length && expectedIds.every((id, idx) => id === chosen[idx]);

    if (exactMatch) {
      triggerAnswerFeedback('correct');
      setTileError('');
      setPickedTiles([]);
      if (tileRoundIdx + 1 < TILE_CHECK_ROUNDS.length) {
        setTileRoundIdx((r) => r + 1);
      } else {
        setStage('buzzer');
        setTimeLeft(ROUND_SECONDS);
      }
    } else {
      triggerAnswerFeedback('wrong');
      onWrongPenalty?.();
      const penaltyTag = wrongPenalty > 0 ? ` (-${wrongPenalty} PTS)` : '';
      setTileError(
        `Almost!${penaltyTag} Select ALL ${expectedIds.length} tiles matching "${currentTileRound.title}" and no extra squares.`
      );
    }
  };

  const handleBuzz = (idx: number) => {
    if (status !== 'playing' || selectedIdx !== null) return;
    setSelectedIdx(idx);
    const round = BUZZER_ROUNDS[roundIdx];
    if (idx === round.correctIdx) {
      triggerAnswerFeedback('correct');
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
      triggerAnswerFeedback('wrong');
      onWrongPenalty?.();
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
            {stage === 'tilecheck'
              ? 'ERA 02 · HUMAN TIME-CHECK (3 ROUNDS)'
              : 'ERA 02 · DEBATE CLUB BUZZER BATTLE'}
          </div>
          <h3 className="font-display-slant" style={{ fontSize: '1.65rem', marginTop: 4 }}>
            {stage === 'tilecheck' ? 'Verify You’re From the Present' : 'Rhetoric Reflex Arena'}
          </h3>
        </div>
        <button type="button" className="minigame-close" onClick={onClose} aria-label="Close mini-game">
          ✕
        </button>
      </div>

      {stage === 'tilecheck' ? (
        <div className="tile-check-shell">
          <div className="tile-check-banner">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <span className="font-pixel" style={{ fontSize: '0.6rem', color: 'var(--past-cream)' }}>
                TIME-CHECK PUZZLE {tileRoundIdx + 1} OF {TILE_CHECK_ROUNDS.length}
              </span>
              <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--future-bright)' }}>
                3×3 GRID
              </span>
            </div>
            <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Select all squares with
            </div>
            <div className="font-display-slant" style={{ fontSize: '1.45rem', color: '#ffffff', marginTop: 2 }}>
              {currentTileRound.title}
            </div>
          </div>

          <div className="tile-check-grid" role="group" aria-label={`Select all ${currentTileRound.title}`}>
            {currentTileRound.tiles.map((tile) => {
              const selected = pickedTiles.includes(tile.id);
              return (
                <button
                  key={`${tileRoundIdx}-${tile.id}`}
                  type="button"
                  id={`present-tile-${tile.id}`}
                  className={`tile-check-cell ${selected ? 'selected' : ''}`}
                  onClick={() => toggleTile(tile.id)}
                  aria-pressed={selected}
                >
                  {selected && <span className="tile-check-badge">✓</span>}
                  <TileGlyph type={tile.type} />
                  <span style={{ fontSize: '0.68rem', fontFamily: 'var(--font-mono)', opacity: 0.78 }}>
                    {tile.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div style={{ padding: '0 14px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {tileError && <div className="feedback-banner error">{tileError}</div>}
            <button
              type="button"
              id="present-tile-verify-btn"
              className="tv-btn tv-btn-present"
              style={{ width: '100%' }}
              onClick={handleVerifyTiles}
            >
              {tileRoundIdx + 1 < TILE_CHECK_ROUNDS.length
                ? `VERIFY (${tileRoundIdx + 1}/3) ►`
                : 'VERIFY & ENTER BUZZER BATTLE ►'}
            </button>
          </div>
        </div>
      ) : (
        <>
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
                  ? `Buzzer expired!${wrongPenalty > 0 ? ` (-${wrongPenalty} PTS)` : ''} The floor yields — hit retry to take this round again.`
                  : `Objection overruled!${wrongPenalty > 0 ? ` (-${wrongPenalty} PTS)` : ''} Not quite the right call — give this round another shot.`}
              </div>
              <button type="button" className="tv-btn tv-btn-present tv-btn-sm" onClick={handleRetryRound}>
                Retry Round {roundIdx + 1} ►
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
