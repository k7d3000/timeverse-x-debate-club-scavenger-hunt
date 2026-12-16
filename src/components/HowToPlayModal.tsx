import React from 'react';
import { DebateClubIcon, PixelHourglassIcon, TrophySparkIcon } from './Icons';

interface HowToPlayModalProps {
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ onClose }) => {
  return (
    <div
      className="minigame-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="How to Play TIMEVERSE Scavenger Hunt"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="minigame-modal how-to-play-modal">
        <div className="minigame-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <DebateClubIcon size={40} />
            <div>
              <div className="font-pixel" style={{ fontSize: '0.62rem', color: 'var(--past-color)' }}>
                GUTECH DEBATE CLUB · OFFICIAL GUIDE
              </div>
              <h2 className="font-display-slant" style={{ fontSize: '1.75rem', marginTop: 2 }}>
                HOW TO PLAY
              </h2>
            </div>
          </div>
          <button
            type="button"
            id="close-how-to-play-btn"
            className="minigame-close"
            onClick={onClose}
            aria-label="Close How to Play"
          >
            ✕
          </button>
        </div>

        <div className="htp-steps-list">
          <div className="htp-step-card">
            <div className="htp-step-num" style={{ color: 'var(--future-color)' }}>01</div>
            <div>
              <h4>Form a Squad (1–4 Players) &amp; Wait for 4:30 PM</h4>
              <p>
                Create a new squad to get a random <strong>4-character Join Code</strong>, or tap{' '}
                <strong>&ldquo;Join with Code&rdquo;</strong> to team up with friends (min 1, max{' '}
                <strong>4 players</strong> per squad — progress syncs live across all teammates&apos;
                phones!). Each device gets <strong>one entry</strong>.
              </p>
            </div>
          </div>

          <div className="htp-step-card">
            <div className="htp-step-num" style={{ color: '#4ade80' }}>02</div>
            <div>
              <h4>Unlock All Puzzles (Mission 00)</h4>
              <p>
                Join the official <strong>GUtech Debate Club WhatsApp Group</strong> and read the
                group description to fill in the 3 missing words. That immediately unlocks all 3 Eras!
              </p>
            </div>
          </div>

          <div className="htp-step-card">
            <div className="htp-step-num" style={{ color: 'var(--present-color)' }}>03</div>
            <div>
              <h4>Conquer 12 Missions Across 3 Eras</h4>
              <p>
                Explore <strong>PAST</strong>, <strong>PRESENT</strong>, and <strong>FUTURE</strong>{' '}
                (4 missions per era) in any order: campus booth codes, interactive mini-games (live
                radio tuner, 3×3 Time-Check &amp; Debate Buzzer, quantum portal), and brutal ciphers!
              </p>
            </div>
          </div>

          <div className="htp-step-card htp-highlight-card">
            <div className="htp-step-num" style={{ color: 'var(--past-color)' }}>04</div>
            <div>
              <h4 style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <PixelHourglassIcon size={16} />
                How the Point &amp; Timer System Works
              </h4>
              <ul className="htp-bullets">
                <li>
                  <strong>Difficulty Tiers:</strong>{' '}
                  <span style={{ color: 'var(--future-bright)' }}>STANDARD</span> (up to 260 pts) ·{' '}
                  <span style={{ color: 'var(--past-color)' }}>HARD</span> (up to 480 pts) ·{' '}
                  <span style={{ color: '#fecdd3' }}>EXTREME / NIGHTMARE</span> (up to{' '}
                  <strong>900 pts!</strong>)
                </li>
                <li>
                  <strong>Individual Puzzle Timers:</strong> A puzzle&apos;s clock only begins when
                  you tap <strong>&ldquo;Start Mission &amp; Reveal Clue ►&rdquo;</strong> — you are
                  never penalized while working on other puzzles.
                </li>
                <li>
                  <strong>Speed Bonus &amp; Time Decay:</strong> Solve fast for max points! On-screen
                  puzzles decay faster (every <strong>2–3 min</strong>), while physical campus
                  missions give <strong>5 min</strong> per interval. Every puzzle has a{' '}
                  <strong>guaranteed minimum floor</strong> so solving it always earns points.
                </li>
                <li>
                  <strong>Wrong-Answer Penalty (On-Screen Only):</strong> Guess carefully on
                  on-screen puzzles &amp; mini-games — each wrong answer deducts{' '}
                  <code>-10</code> to <code>-20 PTS</code> (physical booth codes have{' '}
                  <strong>no</strong> wrong-answer penalty).
                </li>
                <li>
                  <strong>Optional Hints:</strong> Stuck? Hint 1 costs <code>-25 PTS</code> and Hint
                  2 costs <code>-50 PTS</code>.
                </li>
              </ul>
            </div>
          </div>

          <div className="htp-step-card">
            <div className="htp-step-num" style={{ color: 'var(--past-color)' }}>
              <TrophySparkIcon size={20} />
            </div>
            <div>
              <h4>Claim Your Prize at the Debate Club Booth</h4>
              <p>
                Rankings sort by <strong>Highest Score</strong> → Missions Completed → Fastest Time.
                Finish the hunt and flash your <strong>Victory Pass (TV-DC-XXXX)</strong> at the
                GUtech Debate Club Booth to verify your score!
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="tv-btn tv-btn-primary"
          style={{ width: '100%', marginTop: 18 }}
          onClick={onClose}
        >
          Got It — Let&apos;s Hunt! ►
        </button>
      </div>
    </div>
  );
};
