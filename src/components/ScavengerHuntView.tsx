import React, { useEffect, useRef, useState } from 'react';
import { ERAS, EVENT_INFO } from '../data/huntConfig';
import type { EraId, StationConfig, TeamRecord } from '../types/hunt';
import {
  CheckStampIcon,
  CompassRadarIcon,
  DebateClubIcon,
  HintBulbIcon,
  KeyCipherIcon,
  QrCodeIcon,
  SparkleStar,
  SquadEmblemIcon,
  TrophySparkIcon,
} from './Icons';
import { PastVHSGame } from './minigames/PastVHSGame';
import { PresentBuzzerGame } from './minigames/PresentBuzzerGame';
import { FutureQuantumGame } from './minigames/FutureQuantumGame';

interface ScavengerHuntViewProps {
  team: TeamRecord;
  stations: StationConfig[];
  activeEra: EraId;
  pendingQrCode: string | null;
  onClearPendingQr: () => void;
  onUnlockGate: () => void;
  onSelectEra: (era: EraId) => void;
  onSolveStation: (station: StationConfig) => void;
  onUseHint: (stationId: string) => void;
  onOpenLeaderboard: () => void;
  onSwitchSquad: () => void;
}

export function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const ScavengerHuntView: React.FC<ScavengerHuntViewProps> = ({
  team,
  stations,
  activeEra,
  pendingQrCode,
  onClearPendingQr,
  onUnlockGate,
  onSelectEra,
  onSolveStation,
  onUseHint,
  onOpenLeaderboard,
  onSwitchSquad,
}) => {
  const [codeInputs, setCodeInputs] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, { type: 'error' | 'success'; msg: string }>>({});
  const [activeMiniGameStation, setActiveMiniGameStation] = useState<StationConfig | null>(null);
  const [nowTick, setNowTick] = useState(Date.now());
  const [gateBlanks, setGateBlanks] = useState<[string, string, string]>(['', '', '']);
  const [gateError, setGateError] = useState('');
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const isGateUnlocked = Boolean(team.gateUnlocked) || team.completedStations.length > 0;
  const isCompleted = team.completedStations.length >= stations.length;
  const elapsedMs = (team.completedAt ?? nowTick) - team.startedAt;

  const handleGateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const expected = EVENT_INFO.whatsappGateAnswers;
    const normalized = gateBlanks.map((v) => v.trim().toLowerCase());
    if (
      normalized[0] === expected[0] &&
      normalized[1] === expected[1] &&
      normalized[2] === expected[2]
    ) {
      setGateError('');
      onUnlockGate();
    } else {
      setGateError(
        'Not quite! Check the GUtech Debate Club WhatsApp group description and fill in all 3 missing words.'
      );
    }
  };

  // Live ticking stopwatch while hunt is active
  useEffect(() => {
    if (isCompleted) return;
    const t = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [isCompleted]);

  // Auto-handle QR deep link code (?code=REWIND)
  useEffect(() => {
    if (!pendingQrCode) return;
    const normalized = pendingQrCode.trim().toUpperCase();
    const matched = stations.find((s) => s.passcode.toUpperCase() === normalized);
    if (matched) {
      onSelectEra(matched.era);
      if (!team.completedStations.includes(matched.id)) {
        onSolveStation(matched);
        setFeedback((prev) => ({
          ...prev,
          [matched.id]: {
            type: 'success',
            msg: `QR Checkpoint "${normalized}" verified! +${matched.points} PTS`,
          },
        }));
      }
    }
    onClearPendingQr();
  }, [pendingQrCode, stations, team.completedStations, onSelectEra, onSolveStation, onClearPendingQr]);

  // Tri-color celebration particle burst on Victory Pass
  useEffect(() => {
    if (!isCompleted || !confettiCanvasRef.current) return;
    const canvas = confettiCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    const colors = ['#f5c563', '#ff7eb6', '#5ce1e6', '#ffffff'];
    const particles = Array.from({ length: 58 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height * 0.4,
      vx: (Math.random() - 0.5) * 2.2,
      vy: 1.1 + Math.random() * 2.1,
      size: 2.5 + Math.random() * 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 0.9,
    }));

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y > canvas.height) {
          p.y = -8;
          p.x = Math.random() * canvas.width;
        }
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      });
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [isCompleted]);

  const currentEraMeta = ERAS.find((e) => e.id === activeEra) ?? ERAS[0];
  const eraStations = stations.filter((s) => s.era === activeEra).sort((a, b) => a.order - b.order);

  const handleCodeSubmit = (e: React.FormEvent, station: StationConfig) => {
    e.preventDefault();
    const entered = (codeInputs[station.id] || '').trim().toUpperCase();
    if (!entered) {
      setFeedback((prev) => ({
        ...prev,
        [station.id]: { type: 'error', msg: 'Enter the secret booth code first.' },
      }));
      return;
    }

    if (entered === station.passcode.trim().toUpperCase()) {
      onSolveStation(station);
      setFeedback((prev) => ({
        ...prev,
        [station.id]: {
          type: 'success',
          msg: `Access granted! +${station.points} PTS locked to your passport.`,
        },
      }));
    } else {
      setFeedback((prev) => ({
        ...prev,
        [station.id]: {
          type: 'error',
          msg: `Code "${entered}" didn't match this checkpoint. Check the booth tag or use a hint!`,
        },
      }));
    }
  };

  const getEraTitleClass = (era: EraId) => {
    if (era === 'past') return 'era-title-past';
    if (era === 'present') return 'era-title-present';
    return 'era-title-future';
  };

  return (
    <div className="hunt-shell">
      {/* Live Mission HUD */}
      <div className="hunt-hud-bar">
        <div className="hud-team-identity">
          <div className="hud-avatar">
            <SquadEmblemIcon emblem={team.emblem} size={22} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '1.05rem' }}>{team.name}</strong>
              {team.memberTag && (
                <span className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {team.memberTag}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onSwitchSquad}
              style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textDecoration: 'underline', marginTop: 2 }}
            >
              Switch / New Squad
            </button>
          </div>
        </div>

        <div className="hud-stat">
          <span className="hud-stat-label">MISSIONS</span>
          <span className="hud-stat-value">
            {team.completedStations.length} / {stations.length}
          </span>
        </div>

        <div className="hud-stat">
          <span className="hud-stat-label">SCORE</span>
          <span className="hud-stat-value" style={{ color: 'var(--past-color)' }}>
            {team.score}
          </span>
        </div>

        <div className="hud-stat">
          <span className="hud-stat-label">TIMER</span>
          <span className="hud-stat-value" style={{ color: 'var(--future-color)' }}>
            {formatElapsed(elapsedMs)}
          </span>
        </div>
      </div>

      {/* VICTORY PASS BANNER WHEN ALL MISSIONS COMPLETED */}
      {isCompleted && (
        <div className="victory-pass-card" id="victory-pass-card">
          <canvas
            ref={confettiCanvasRef}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
          />
          <div style={{ position: 'relative', zIndex: 2 }}>
            <div
              className="font-pixel"
              style={{
                fontSize: '0.72rem',
                color: 'var(--past-color)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <SparkleStar size={14} color="#f5c563" />
              ALL THREE ERAS CONQUERED
              <SparkleStar size={14} color="#5ce1e6" />
            </div>

            <h2 className="font-display-slant" style={{ fontSize: 'clamp(2rem, 5vw, 3.2rem)', marginTop: 8 }}>
              TIMEVERSE MASTER PASS
            </h2>

            <p style={{ color: 'var(--text-secondary)', maxWidth: 520, margin: '8px auto 0' }}>
              Flash this official verification pass at the{' '}
              <strong style={{ color: '#ffffff' }}>GUtech Debate Club Booth</strong> to verify your run
              and claim your prize!
            </p>

            <div className="victory-code-plate">
              <span className="font-pixel" style={{ fontSize: '0.6rem', color: 'var(--present-color)' }}>
                DEBATE CLUB VERIFICATION CODE
              </span>
              <span className="victory-code-value">{team.verificationCode}</span>
              <span style={{ fontSize: '0.76rem', color: team.prizeClaimed ? 'var(--success)' : 'var(--text-secondary)' }}>
                {team.prizeClaimed ? '✓ PRIZE VERIFIED & CLAIMED' : 'Awaiting Booth Stamp'}
              </span>
            </div>

            <div className="victory-stats-row">
              <div className="victory-stat-box">
                <div className="hud-stat-label">FINAL SCORE</div>
                <div className="hud-stat-value" style={{ color: 'var(--past-color)', marginTop: 4 }}>
                  {team.score} PTS
                </div>
              </div>
              <div className="victory-stat-box">
                <div className="hud-stat-label">COMPLETION TIME</div>
                <div className="hud-stat-value" style={{ color: 'var(--future-color)', marginTop: 4 }}>
                  {formatElapsed(elapsedMs)}
                </div>
              </div>
              <div className="victory-stat-box">
                <div className="hud-stat-label">SQUAD</div>
                <div className="hud-stat-value" style={{ fontSize: '0.95rem', marginTop: 4 }}>
                  {team.name}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap', marginTop: 14 }}>
              <button type="button" className="tv-btn tv-btn-primary" onClick={onOpenLeaderboard}>
                <TrophySparkIcon size={18} />
                View Live Leaderboard
              </button>
              <span className="tv-debate-signature">
                <DebateClubIcon size={16} />
                <span>{EVENT_INFO.debateCredit}</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* MISSION 00: WHATSAPP DEBATE CLUB GATEKEEPER (Unlocks all 3 Eras & 6 Puzzles) */}
      {!isGateUnlocked ? (
        <section className="gate-card" id="whatsapp-unlock-gate">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
            <span className="font-pixel" style={{ fontSize: '0.68rem', color: '#4ade80' }}>
              MISSION 00 · UNLOCK ALL PUZZLES
            </span>
            <span className="tv-debate-signature">
              <DebateClubIcon size={15} />
              <span>GUtech Debate Club</span>
            </span>
          </div>

          <h2 className="font-display-slant" style={{ fontSize: 'clamp(1.75rem, 4.5vw, 2.5rem)', marginBottom: 10 }}>
            JOIN THE DEBATE CLUB <span style={{ color: '#4ade80' }}>WHATSAPP GROUP</span>
          </h2>

          <p style={{ color: 'var(--text-secondary)', fontSize: '0.96rem', maxWidth: 660, marginBottom: 18 }}>
            Before Past, Present, and Future unlock, join the official{' '}
            <strong style={{ color: '#ffffff' }}>GUtech Debate Club WhatsApp Group</strong> and read
            the group description to fill in the 3 missing words below!
          </p>

          <div style={{ marginBottom: 20 }}>
            <a
              href={EVENT_INFO.whatsappGroupUrl}
              target="_blank"
              rel="noopener noreferrer"
              id="join-whatsapp-group-btn"
              className="whatsapp-join-btn"
            >
              <span>💬</span>
              <span>Join Debate Club WhatsApp Group ↗</span>
            </a>
          </div>

          <form onSubmit={handleGateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="fill-blank-sentence">
              &ldquo;A group where the
              <input
                id="gate-blank-1"
                type="text"
                className="blank-inline-input"
                placeholder="........"
                autoComplete="off"
                value={gateBlanks[0]}
                onChange={(e) => setGateBlanks([e.target.value, gateBlanks[1], gateBlanks[2]])}
              />
              club&apos;s members can
              <input
                id="gate-blank-2"
                type="text"
                className="blank-inline-input"
                placeholder="........"
                autoComplete="off"
                value={gateBlanks[1]}
                onChange={(e) => setGateBlanks([gateBlanks[0], e.target.value, gateBlanks[2]])}
              />
              about
              <input
                id="gate-blank-3"
                type="text"
                className="blank-inline-input"
                placeholder="........"
                autoComplete="off"
                value={gateBlanks[2]}
                onChange={(e) => setGateBlanks([gateBlanks[0], gateBlanks[1], e.target.value])}
              />
              with each other&rdquo;
            </div>

            {gateError && <div className="feedback-banner error">{gateError}</div>}

            <div>
              <button type="submit" id="unlock-all-puzzles-btn" className="tv-btn tv-btn-primary">
                Unlock All TimeVerse Puzzles ►
              </button>
            </div>
          </form>
        </section>
      ) : (
        <>
          {/* Era Stepper Tabs */}
          <div className="era-stepper-bar" role="tablist" aria-label="TimeVerse Eras">
            {ERAS.map((era) => {
              const eraList = stations.filter((s) => s.era === era.id);
              const solvedCount = eraList.filter((s) => team.completedStations.includes(s.id)).length;
              const allSolved = solvedCount === eraList.length && eraList.length > 0;
              const color =
                era.id === 'past'
                  ? 'var(--past-color)'
                  : era.id === 'present'
                    ? 'var(--present-color)'
                    : 'var(--future-color)';

              return (
                <button
                  key={era.id}
                  type="button"
                  role="tab"
                  id={`era-tab-${era.id}`}
                  aria-selected={activeEra === era.id}
                  className={`era-tab-btn ${era.id} ${activeEra === era.id ? 'active' : ''}`}
                  onClick={() => onSelectEra(era.id)}
                >
                  <div>
                    <span className="era-tab-code" style={{ color }}>
                      {era.code}
                    </span>
                    <span className="era-tab-name">{era.label}</span>
                  </div>
                  <span className={`era-progress-pill ${allSolved ? 'complete' : ''}`}>
                    {allSolved ? '✓ ' : ''}
                    {solvedCount}/{eraList.length}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Era Poster Stage (Homage to Posters 7, 8, 9) */}
      <div className={`era-stage-card ${activeEra}`}>
        <div className="era-stage-header">
          {/* Dotted Elliptical Orbit matching Posters 7-9 */}
          <svg className="era-orbit-svg" viewBox="0 0 600 130" fill="none" aria-hidden="true">
            <ellipse
              cx="300"
              cy="65"
              rx="282"
              ry="42"
              transform="rotate(-7 300 65)"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />
          </svg>

          <div
            className="font-pixel"
            style={{
              fontSize: '0.72rem',
              color:
                activeEra === 'past'
                  ? 'var(--past-color)'
                  : activeEra === 'present'
                    ? 'var(--present-color)'
                    : 'var(--future-color)',
            }}
          >
            {currentEraMeta.code}
          </div>

          <h2 className={getEraTitleClass(activeEra)} style={{ fontSize: 'clamp(2.4rem, 6vw, 4.1rem)', marginTop: 4 }}>
            {currentEraMeta.label}
          </h2>

          <div className="font-display-slant era-stage-tagline">{currentEraMeta.tagline}</div>
        </div>

        {/* 2 Missions for this Era */}
        <div className="stations-grid">
          {eraStations.map((station) => {
            const solved = team.completedStations.includes(station.id);
            const hintsOpened = team.hintsUsed[station.id] || 0;
            const fb = feedback[station.id];

            return (
              <article key={station.id} className={`station-card ${solved ? 'solved' : ''}`}>
                <div className="station-head">
                  <span className="station-type-badge">
                    {station.kind === 'campus_code' ? (
                      <>
                        <QrCodeIcon size={13} />
                        CAMPUS BOOTH CODE
                      </>
                    ) : (
                      <>
                        <KeyCipherIcon size={13} />
                        INTERACTIVE MINI-GAME
                      </>
                    )}
                  </span>
                  <span className="station-points">+{station.points} PTS</span>
                </div>

                <div>
                  <div className="station-title-row">
                    <span className={`diamond-marker ${station.era}`} />
                    <h3 style={{ fontSize: '1.18rem', fontWeight: 700 }}>{station.title}</h3>
                  </div>
                  <div className="station-zone-tag" style={{ marginTop: 6 }}>
                    <CompassRadarIcon size={15} />
                    <span>{station.zoneLabel}</span>
                  </div>
                </div>

                <div className={`station-riddle-box ${station.era}`}>{station.riddle}</div>

                {solved ? (
                  <div className="solved-stamp-banner">
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                      <CheckStampIcon size={20} />
                      <div>
                        <div>MISSION STAMPED ✓</div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 400, opacity: 0.9, marginTop: 3 }}>
                          {station.successFact}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : station.kind === 'campus_code' ? (
                  <form className="code-entry-form" onSubmit={(e) => handleCodeSubmit(e, station)}>
                    <input
                      id={`code-input-${station.id}`}
                      type="text"
                      className="code-entry-input"
                      placeholder="ENTER BOOTH CODE"
                      value={codeInputs[station.id] || ''}
                      onChange={(e) =>
                        setCodeInputs((prev) => ({ ...prev, [station.id]: e.target.value }))
                      }
                    />
                    <button
                      type="submit"
                      id={`code-submit-${station.id}`}
                      className={`tv-btn tv-btn-${station.era} tv-btn-sm`}
                    >
                      Unlock
                    </button>
                  </form>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <button
                      type="button"
                      id={`launch-minigame-${station.id}`}
                      className={`tv-btn tv-btn-${station.era}`}
                      onClick={() => setActiveMiniGameStation(station)}
                    >
                      Launch {station.era.toUpperCase()} Challenge ►
                    </button>
                  </div>
                )}

                {fb && !solved && (
                  <div className={`feedback-banner ${fb.type}`}>{fb.msg}</div>
                )}

                {/* Progressive Hints Drawer */}
                {!solved && (
                  <div className="hints-area">
                    {hintsOpened >= 1 && (
                      <div className="hint-revealed">
                        <strong>Hint 1:</strong> {station.hints[0]}
                      </div>
                    )}
                    {hintsOpened >= 2 && (
                      <div className="hint-revealed">
                        <strong>Hint 2:</strong> {station.hints[1]}
                      </div>
                    )}
                    {hintsOpened < 2 && (
                      <button
                        type="button"
                        className="tv-btn tv-btn-ghost tv-btn-sm"
                        style={{ alignSelf: 'flex-start', fontSize: '0.78rem' }}
                        onClick={() => onUseHint(station.id)}
                      >
                        <HintBulbIcon size={15} />
                        Reveal Hint {hintsOpened + 1} ({hintsOpened === 0 ? '-25' : '-50'} PTS)
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>

        <div className="tv-poster-footer-bar">
          <span>{EVENT_INFO.handle}</span>
          <span className="right-tag">
            {activeEra === 'past' && 'NEXT: ERA 02 PRESENT →'}
            {activeEra === 'present' && 'NEXT: ERA 03 FUTURE →'}
            {activeEra === 'future' && 'FINISH AT DEBATE CLUB BOOTH ★'}
          </span>
        </div>
      </div>
        </>
      )}

      {/* Interactive Era Mini-Game Modal */}
      {activeMiniGameStation && (
        <div className="minigame-modal-backdrop" role="dialog" aria-modal="true">
          <div className="minigame-modal">
            {activeMiniGameStation.miniGameId === 'past_vhs' && (
              <PastVHSGame
                onClose={() => setActiveMiniGameStation(null)}
                onSuccess={() => {
                  onSolveStation(activeMiniGameStation);
                  setActiveMiniGameStation(null);
                }}
              />
            )}
            {activeMiniGameStation.miniGameId === 'present_buzzer' && (
              <PresentBuzzerGame
                onClose={() => setActiveMiniGameStation(null)}
                onSuccess={() => {
                  onSolveStation(activeMiniGameStation);
                  setActiveMiniGameStation(null);
                }}
              />
            )}
            {activeMiniGameStation.miniGameId === 'future_quantum' && (
              <FutureQuantumGame
                onClose={() => setActiveMiniGameStation(null)}
                onSuccess={() => {
                  onSolveStation(activeMiniGameStation);
                  setActiveMiniGameStation(null);
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
