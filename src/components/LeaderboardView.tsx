import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  EVENT_INFO,
  formatCountdownHMS,
  getMsUntilHuntLaunch,
  isHuntLiveNow,
} from '../data/huntConfig';
import { isSupabaseConfigured } from '../lib/supabaseStore';
import type { HuntLaunchMode, StationConfig, TeamRecord } from '../types/hunt';
import { formatElapsed } from './ScavengerHuntView';
import { DebateClubIcon, SquadEmblemIcon, TimeVerseLogo, TrophySparkIcon } from './Icons';
import { SignupQrCard } from './SignupQrCard';

const AUTO_REFRESH_SECONDS = 15;

interface LeaderboardViewProps {
  teams: TeamRecord[];
  activeTeamId: string | null;
  stations: StationConfig[];
  registrationOpen: boolean;
  huntLaunchMode: HuntLaunchMode;
  projectorMode?: boolean;
  showSignupQr?: boolean;
  onToggleProjector?: () => void;
  onRefresh: () => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  teams,
  activeTeamId,
  stations,
  registrationOpen,
  huntLaunchMode,
  projectorMode = false,
  showSignupQr = false,
  onToggleProjector,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [onlyFinished, setOnlyFinished] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());
  const [challengerPage, setChallengerPage] = useState(0);
  const [refreshCountdown, setRefreshCountdown] = useState(AUTO_REFRESH_SECONDS);
  const onRefreshRef = useRef(onRefresh);

  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    const t = window.setInterval(() => {
      setNowMs(Date.now());
      setRefreshCountdown((prev) => {
        if (prev <= 1) {
          onRefreshRef.current();
          return AUTO_REFRESH_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, []);

  const huntLive = isHuntLiveNow(huntLaunchMode, nowMs);
  const msUntilLaunch = getMsUntilHuntLaunch(nowMs);
  const launchTs = new Date(EVENT_INFO.huntLaunchISO).getTime();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teams.filter((t) => {
      if (onlyFinished && !t.completedAt) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.memberTag.toLowerCase().includes(q) ||
        t.verificationCode.toLowerCase().includes(q) ||
        (t.joinCode || '').toLowerCase().includes(q) ||
        (t.members || []).some((m) => m.toLowerCase().includes(q))
      );
    });
  }, [teams, search, onlyFinished]);

  const totalStations = stations.length;
  const finisherCount = teams.filter((t) => t.completedAt !== null).length;
  const totalPlayers = teams.reduce((sum, t) => sum + Math.max(1, t.members?.length || 1), 0);

  // Stepped Olympic Podium order: 2nd (Left), 1st (Center / Tallest), 3rd (Right)
  const podiumSlots = [
    { rank: 2 as const, team: teams[1] ?? null },
    { rank: 1 as const, team: teams[0] ?? null },
    { rank: 3 as const, team: teams[2] ?? null },
  ];

  // Remaining squads (#4+) for projector/unscrollable view, or filtered list when searching
  const isFiltering = Boolean(search.trim()) || onlyFinished;
  const challengerSource = isFiltering ? filtered : teams.slice(3);
  const pageSize = projectorMode ? 6 : 6;
  const totalPages = Math.max(1, Math.ceil(challengerSource.length / pageSize));
  const safePage = challengerPage % totalPages;
  const visibleChallengers = challengerSource.slice(safePage * pageSize, safePage * pageSize + pageSize);

  // Auto-cycle challenger pages smoothly on the unscrollable projector screen
  useEffect(() => {
    if (!projectorMode || totalPages <= 1) return;
    const id = window.setInterval(() => {
      setChallengerPage((p) => (p + 1) % totalPages);
    }, 6000);
    return () => window.clearInterval(id);
  }, [projectorMode, totalPages]);

  useEffect(() => {
    setChallengerPage(0);
  }, [search, onlyFinished, teams.length]);

  return (
    <div className={`lb-shell ${projectorMode ? 'lb-projector-active' : ''}`}>
      {/* Animated Cosmic Leaderboard Stage with Rotating Dotted Rings */}
      <div className="lb-cosmic-stage">
        <svg className="lb-rings-svg" viewBox="0 0 900 260" fill="none" aria-hidden="true">
          <ellipse
            cx="450"
            cy="130"
            rx="410"
            ry="96"
            transform="rotate(-5 450 130)"
            stroke="rgba(92, 225, 230, 0.34)"
            strokeWidth="1.7"
            strokeDasharray="3 10"
            strokeLinecap="round"
            className="lb-ring-cw-slow"
          />
          <ellipse
            cx="450"
            cy="130"
            rx="340"
            ry="76"
            transform="rotate(6 450 130)"
            stroke="rgba(255, 126, 182, 0.36)"
            strokeWidth="1.6"
            strokeDasharray="3 9"
            strokeLinecap="round"
            className="lb-ring-ccw"
          />
          <ellipse
            cx="450"
            cy="130"
            rx="260"
            ry="54"
            transform="rotate(-3 450 130)"
            stroke="rgba(245, 197, 99, 0.38)"
            strokeWidth="1.5"
            strokeDasharray="2 8"
            strokeLinecap="round"
            className="lb-ring-cw-fast"
          />
        </svg>

        <span className="hero-ambient-star star-a" aria-hidden="true">✦</span>
        <span className="hero-ambient-star star-b" aria-hidden="true">✦</span>
        <span className="hero-ambient-star star-c" aria-hidden="true">✦</span>
        <span className="hero-ambient-star star-d" aria-hidden="true">✦</span>

        <div className={`lb-stage-header-row ${showSignupQr ? 'has-corner-qr' : ''}`}>
          <div className="lb-title-cluster">
            <DebateClubIcon size={projectorMode ? 48 : 42} />
            <div>
              <div className="font-pixel" style={{ fontSize: '0.6rem', color: 'var(--future-color)' }}>
                LIVE ARENA STANDINGS · {EVENT_INFO.venue.toUpperCase()}
              </div>
              <h2
                className="font-display-slant"
                style={{ fontSize: projectorMode ? 'clamp(1.85rem, 3.2vw, 2.75rem)' : 'clamp(1.6rem, 3vw, 2.35rem)', marginTop: 2 }}
              >
                TIMEVERSE <span style={{ color: 'var(--present-color)' }}>LEADERBOARD</span>
              </h2>
            </div>
          </div>

          <div className={`lb-stage-logo-slot ${showSignupQr ? 'is-stage-centerpiece' : ''}`}>
            <TimeVerseLogo
              width={showSignupQr ? (projectorMode ? 225 : 196) : 118}
              compact={!showSignupQr}
              animated
              whimsicalParticles={showSignupQr}
            />
          </div>

          {showSignupQr && (
            <div className="lb-stage-qr-corner">
              <SignupQrCard variant="corner" compact={!projectorMode} projectorMode={projectorMode} />
            </div>
          )}
        </div>

        {/* Live Launch Countdown Banner */}
        {!huntLive && (
          <div className="lb-launch-countdown-bar" id="lb-launch-countdown-bar" aria-live="polite">
            <div className="lb-launch-countdown-left">
              <span className="lb-launch-status-pill">
                <span className="sync-dot" />
                {registrationOpen ? 'REGISTRATION OPEN NOW' : 'REGISTRATION CLOSED'}
              </span>
              <span style={{ fontSize: projectorMode ? '0.9rem' : '0.82rem', color: 'var(--text-secondary)' }}>
                Form your squad (1–4 players) — hunt puzzles unlock at{' '}
                <strong style={{ color: '#ffffff' }}>{EVENT_INFO.huntLaunchLabel}</strong>!
              </span>
            </div>

            <div className="lb-launch-clock-wrap">
              <span className="font-pixel" style={{ fontSize: '0.52rem', color: 'var(--past-color)', letterSpacing: '0.12em' }}>
                HUNT STARTS IN
              </span>
              <span
                className="lb-launch-clock-digits font-mono"
                style={{ fontSize: projectorMode ? '1.85rem' : '1.4rem' }}
              >
                {huntLaunchMode === 'locked' ? 'STANDBY' : formatCountdownHMS(msUntilLaunch)}
              </span>
            </div>
          </div>
        )}

        {/* Live Telemetry Strip + Subtle Side-Character Utility Controls */}
        <div className="lb-live-strip">
          <div className="lb-live-stats">
            <span className="lb-live-dot-inline">
              <span className="sync-dot" />
              {huntLive ? (isSupabaseConfigured ? 'HUNT LIVE' : 'LIVE') : 'LOBBY OPEN'}
            </span>
            <span>·</span>
            <span>
              <strong style={{ color: '#ffffff' }}>{teams.length}</strong>{' '}
              {teams.length === 1 ? 'Squad' : 'Squads'} ({totalPlayers}{' '}
              {totalPlayers === 1 ? 'Player' : 'Players'})
            </span>
            <span>·</span>
            <span>
              <strong style={{ color: 'var(--past-color)' }}>{finisherCount}</strong> Finishers
            </span>
            <span>·</span>
            <span>
              <strong style={{ color: 'var(--future-color)' }}>{totalStations}</strong> Missions Across 3 Eras
            </span>
            <span>·</span>
            <span className="font-mono" style={{ fontSize: '0.75rem', opacity: 0.78 }}>
              ↻ Auto-refresh in {refreshCountdown}s
            </span>
          </div>

          {!projectorMode && (
            <div className="lb-side-actions">
              <button
                type="button"
                id="leaderboard-refresh-btn"
                className="lb-side-util-btn"
                onClick={() => {
                  onRefresh();
                  setRefreshCountdown(AUTO_REFRESH_SECONDS);
                }}
                title="Refresh standings now"
              >
                ↻ Refresh
              </button>
              {onToggleProjector && (
                <button
                  type="button"
                  id="leaderboard-projector-btn"
                  className="lb-side-util-btn"
                  onClick={onToggleProjector}
                  title="Open fullscreen projector view"
                >
                  📺 Projector
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Arena Body: Stepped 2nd — 1st — 3rd Podium + Compact Unscrollable Challengers Grid */}
      <div className={`lb-arena-body ${projectorMode ? 'is-projector-fit' : ''}`}>
        <div className="tv-panel lb-board-panel">
          {/* OLYMPIC STEPPED PODIUM (2nd Left · 1st Center Tallest · 3rd Right) */}
          <section className="podium-stage" aria-label="Top 3 Squads Podium">
            {podiumSlots.map(({ rank, team }) => {
              const rankColor =
                rank === 1 ? 'var(--past-color)' : rank === 2 ? 'var(--present-color)' : 'var(--future-color)';
              const medalLabel = rank === 1 ? '1ST PLACE' : rank === 2 ? '2ND PLACE' : '3RD PLACE';
              const effectiveStart =
                team && huntLaunchMode === 'auto'
                  ? Math.max(team.startedAt, launchTs)
                  : team?.startedAt ?? nowMs;
              const duration = !team || !huntLive ? 0 : Math.max(0, (team.completedAt ?? nowMs) - effectiveStart);
              const memberCount = team ? Math.max(1, team.members?.length || 1) : 0;

              return (
                <div key={rank} className={`podium-slot rank-${rank} ${team ? '' : 'is-empty'}`}>
                  <div className={`podium-card rank-${rank}`}>
                    <div
                      className="font-pixel"
                      style={{
                        fontSize: rank === 1 ? '0.66rem' : '0.58rem',
                        color: rankColor,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <TrophySparkIcon size={rank === 1 ? 18 : 14} />
                      {medalLabel}
                    </div>

                    {team ? (
                      <>
                        <div
                          className="hud-avatar podium-avatar"
                          style={{ borderColor: rankColor, color: rankColor }}
                        >
                          <SquadEmblemIcon emblem={team.emblem} size={rank === 1 ? 26 : 21} />
                        </div>
                        <div className="podium-team-name">
                          <span>{team.name}</span>
                          {team.id === activeTeamId && (
                            <span style={{ marginLeft: 6, fontSize: '0.68rem', color: 'var(--present-color)' }}>
                              (YOU)
                            </span>
                          )}
                        </div>
                        <div className="font-mono podium-score" style={{ color: rankColor }}>
                          {team.score} PTS
                        </div>
                        <div className="podium-meta">
                          {memberCount}/{EVENT_INFO.maxSquadSize} squad · {team.completedStations.length}/{totalStations} missions ·{' '}
                          {team.completedAt
                            ? `Done in ${formatElapsed(duration)}`
                            : huntLive
                              ? 'Live'
                              : `Ready for ${EVENT_INFO.huntLaunchLabel}`}
                        </div>
                      </>
                    ) : (
                      <div className="podium-open-placeholder">
                        <span className="font-mono" style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                          Awaiting Squad
                        </span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', opacity: 0.72 }}>
                          {showSignupQr ? 'Scan QR to claim spot' : 'Register to climb'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Stepped Pedestal Block */}
                  <div className={`podium-pedestal rank-${rank}`} aria-hidden="true">
                    <span className="podium-pedestal-num font-display-slant">{rank}</span>
                  </div>
                </div>
              );
            })}
          </section>

          {/* Filter Bar (Non-Projector Only) */}
          {!projectorMode && teams.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between', marginTop: 14 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <input
                  id="leaderboard-search"
                  type="search"
                  className="tv-input"
                  style={{ maxWidth: 260, padding: '8px 12px', fontSize: '0.84rem' }}
                  placeholder="Search squad, player, or code..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <button
                  type="button"
                  className={`tv-btn tv-btn-sm ${onlyFinished ? 'tv-btn-present' : 'tv-btn-ghost'}`}
                  onClick={() => setOnlyFinished((v) => !v)}
                >
                  {onlyFinished ? 'Finishers Only ✓' : 'Finishers Only'}
                </button>
              </div>
              {totalPages > 1 && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <button
                    type="button"
                    className="lb-side-util-btn"
                    onClick={() => setChallengerPage((p) => (p - 1 + totalPages) % totalPages)}
                  >
                    ← Prev
                  </button>
                  <span className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                    {safePage + 1}/{totalPages}
                  </span>
                  <button
                    type="button"
                    className="lb-side-util-btn"
                    onClick={() => setChallengerPage((p) => (p + 1) % totalPages)}
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Compact Challengers Standings Grid (#4+ or filtered matches) — fits cleanly without page scroll! */}
          <div className="lb-challengers-section">
            <div className="lb-challengers-header">
              <span className="font-pixel" style={{ fontSize: '0.56rem', color: 'var(--text-secondary)', letterSpacing: '0.12em' }}>
                {isFiltering
                  ? `MATCHING SQUADS (${challengerSource.length})`
                  : teams.length > 3
                    ? `CHALLENGERS · RANKS #4–#${teams.length}`
                    : 'LIVE ARENA ROSTER'}
              </span>
              {totalPages > 1 && (
                <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--future-color)' }}>
                  PAGE {safePage + 1} / {totalPages}
                </span>
              )}
            </div>

            {visibleChallengers.length > 0 ? (
              <div className="lb-challengers-grid">
                {visibleChallengers.map((team) => {
                  const rank = teams.findIndex((t) => t.id === team.id) + 1;
                  const effectiveStart = huntLaunchMode === 'auto' ? Math.max(team.startedAt, launchTs) : team.startedAt;
                  const duration = !huntLive ? 0 : Math.max(0, (team.completedAt ?? nowMs) - effectiveStart);
                  const memberCount = Math.max(1, team.members?.length || 1);
                  const pct = totalStations > 0 ? Math.round((team.completedStations.length / totalStations) * 100) : 0;

                  return (
                    <div
                      key={team.id}
                      className={`lb-challenger-row ${team.id === activeTeamId ? 'is-you' : ''}`}
                    >
                      <span className="lb-ch-rank font-mono">#{rank}</span>
                      <span className="lb-ch-icon">
                        <SquadEmblemIcon emblem={team.emblem} size={18} />
                      </span>
                      <div className="lb-ch-info">
                        <div className="lb-ch-name">
                          <span>{team.name}</span>
                          <span className="squad-size-badge font-mono">
                            {memberCount}/{EVENT_INFO.maxSquadSize}
                          </span>
                          {team.id === activeTeamId && (
                            <span className="font-pixel" style={{ fontSize: '0.5rem', color: 'var(--present-color)' }}>
                              YOU
                            </span>
                          )}
                        </div>
                        <div className="lb-progress-track" style={{ marginTop: 4 }}>
                          <div className="lb-progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                      <div className="lb-ch-right">
                        <span className="font-mono lb-ch-score">{team.score} PTS</span>
                        <span className="font-mono lb-ch-sub">
                          {team.completedStations.length}/{totalStations} · {formatElapsed(duration)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="lb-challengers-empty">
                {teams.length === 0
                  ? showSignupQr
                    ? 'Scan the QR code in the top-right corner to be the first squad on the podium!'
                    : 'No squads registered yet — register your squad now to claim Rank #1!'
                  : isFiltering
                    ? 'No squads match your filter.'
                    : `All ${teams.length} registered ${teams.length === 1 ? 'squad is' : 'squads are'} currently on the Top-3 Podium — more squads appear here as they join!`}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
