import React, { useMemo, useState } from 'react';
import { EVENT_INFO } from '../data/huntConfig';
import { isSupabaseConfigured } from '../lib/supabaseStore';
import type { StationConfig, TeamRecord } from '../types/hunt';
import { formatElapsed } from './ScavengerHuntView';
import { DebateClubIcon, SquadEmblemIcon, TimeVerseLogo, TrophySparkIcon } from './Icons';
import { SignupQrCard } from './SignupQrCard';

interface LeaderboardViewProps {
  teams: TeamRecord[];
  activeTeamId: string | null;
  stations: StationConfig[];
  projectorMode?: boolean;
  showSignupQr?: boolean;
  onToggleProjector?: () => void;
  onRefresh: () => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  teams,
  activeTeamId,
  stations,
  projectorMode = false,
  showSignupQr = false,
  onToggleProjector,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [onlyFinished, setOnlyFinished] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teams.filter((t) => {
      if (onlyFinished && !t.completedAt) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.memberTag.toLowerCase().includes(q) ||
        t.verificationCode.toLowerCase().includes(q)
      );
    });
  }, [teams, search, onlyFinished]);

  const topThree = teams.slice(0, 3);
  const totalStations = stations.length;
  const finisherCount = teams.filter((t) => t.completedAt !== null).length;

  return (
    <div className={`lb-shell ${projectorMode ? 'lb-projector-active' : ''}`}>
      {/* Animated Cosmic Leaderboard Stage with Rotating Dotted Rings */}
      <div className="lb-cosmic-stage">
        <svg className="lb-rings-svg" viewBox="0 0 900 260" fill="none" aria-hidden="true">
          {/* Outer Cyan Dotted Ring (Clockwise) */}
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
          {/* Mid Pink Dotted Ring (Counter-Clockwise) */}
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
          {/* Inner Gold Dotted Ring (Clockwise) */}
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

        <div className="lb-stage-header-row">
          <div className="lb-title-cluster">
            <DebateClubIcon size={projectorMode ? 54 : 44} />
            <div>
              <div className="font-pixel" style={{ fontSize: '0.64rem', color: 'var(--future-color)' }}>
                LIVE ARENA STANDINGS · {EVENT_INFO.venue.toUpperCase()}
              </div>
              <h2
                className="font-display-slant"
                style={{ fontSize: projectorMode ? 'clamp(2.2rem, 4.3vw, 3.5rem)' : 'clamp(1.75rem, 3.6vw, 2.65rem)', marginTop: 2 }}
              >
                TIMEVERSE <span style={{ color: 'var(--present-color)' }}>LEADERBOARD</span>
              </h2>
            </div>
          </div>

          <div className="lb-stage-logo-slot">
            <TimeVerseLogo width={projectorMode ? 156 : 118} compact animated />
          </div>
        </div>

        {/* Live Telemetry Strip + Subtle Side-Character Utility Controls */}
        <div className="lb-live-strip">
          <div className="lb-live-stats">
            <span className="lb-live-dot-inline">
              <span className="sync-dot" />
              {isSupabaseConfigured ? 'LIVE CLOUD' : 'LIVE'}
            </span>
            <span>·</span>
            <span>
              <strong style={{ color: '#ffffff' }}>{teams.length}</strong> Active Squads
            </span>
            <span>·</span>
            <span>
              <strong style={{ color: 'var(--past-color)' }}>{finisherCount}</strong> Finishers
            </span>
            <span>·</span>
            <span>
              <strong style={{ color: 'var(--future-color)' }}>{totalStations}</strong> Missions Across 3 Eras
            </span>
          </div>

          {!projectorMode && (
            <div className="lb-side-actions">
              <button
                type="button"
                id="leaderboard-refresh-btn"
                className="lb-side-util-btn"
                onClick={onRefresh}
                title="Refresh standings"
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

      {/* Main Layout: Full-width for participants; split with Sign-Up QR Code on Projector / Admin */}
      <div className={showSignupQr ? 'lb-split-layout' : 'lb-single-layout'}>
        <div className="tv-panel tv-panel-padded" style={{ minWidth: 0 }}>
          {/* Top-3 Podium */}
          {topThree.length > 0 && (
            <div className="podium-grid">
              {topThree.map((team, index) => {
                const rank = index + 1;
                const rankColor =
                  rank === 1 ? 'var(--past-color)' : rank === 2 ? 'var(--present-color)' : 'var(--future-color)';
                const duration = (team.completedAt ?? Date.now()) - team.startedAt;
                return (
                  <div key={team.id} className={`podium-card rank-${rank}`}>
                    <div className="font-pixel" style={{ fontSize: '0.66rem', color: rankColor, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <TrophySparkIcon size={16} />
                      RANK #{rank}
                    </div>
                    <div className="hud-avatar" style={{ marginTop: 4, borderColor: rankColor, color: rankColor }}>
                      <SquadEmblemIcon emblem={team.emblem} size={24} />
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '1.08rem' }}>
                      {team.name}
                      {team.id === activeTeamId && (
                        <span style={{ marginLeft: 6, fontSize: '0.72rem', color: 'var(--present-color)' }}>(YOU)</span>
                      )}
                    </div>
                    <div className="font-mono" style={{ fontSize: '1.3rem', fontWeight: 700, color: rankColor }}>
                      {team.score} PTS
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {team.completedStations.length}/{totalStations} missions ·{' '}
                      {team.completedAt ? `Done in ${formatElapsed(duration)}` : 'Hunting live'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Filter Bar (hidden in clean projector view when no search is needed) */}
          {!projectorMode && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
              <input
                id="leaderboard-search"
                type="search"
                className="tv-input"
                style={{ maxWidth: 320 }}
                placeholder="Search squad name or pass code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button
                type="button"
                className={`tv-btn tv-btn-sm ${onlyFinished ? 'tv-btn-present' : 'tv-btn-ghost'}`}
                onClick={() => setOnlyFinished((v) => !v)}
              >
                {onlyFinished ? 'Showing Finishers Only ✓' : 'Filter: Finishers Only'}
              </button>
            </div>
          )}

          {/* Full Standings Table with Live Progress Bars */}
          <div className="tv-table-wrap">
            <table className="tv-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>SQUAD</th>
                  <th>PROGRESS</th>
                  <th>SCORE</th>
                  <th>TIME</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((team) => {
                  const rank = teams.findIndex((t) => t.id === team.id) + 1;
                  const duration = (team.completedAt ?? Date.now()) - team.startedAt;
                  const pct = totalStations > 0 ? Math.round((team.completedStations.length / totalStations) * 100) : 0;
                  const pastSolved = stations
                    .filter((s) => s.era === 'past')
                    .every((s) => team.completedStations.includes(s.id));
                  const presentSolved = stations
                    .filter((s) => s.era === 'present')
                    .every((s) => team.completedStations.includes(s.id));
                  const futureSolved = stations
                    .filter((s) => s.era === 'future')
                    .every((s) => team.completedStations.includes(s.id));

                  return (
                    <tr key={team.id} className={team.id === activeTeamId ? 'is-you' : ''}>
                      <td className="font-mono" style={{ fontWeight: 700, color: rank <= 3 ? 'var(--past-color)' : 'var(--text-secondary)' }}>
                        #{rank}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ color: 'var(--present-bright)' }}>
                            <SquadEmblemIcon emblem={team.emblem} size={20} />
                          </span>
                          <div>
                            <div style={{ fontWeight: 700 }}>
                              {team.name}
                              {team.id === activeTeamId && (
                                <span
                                  className="font-pixel"
                                  style={{ marginLeft: 8, fontSize: '0.54rem', color: 'var(--present-color)' }}
                                >
                                  YOU
                                </span>
                              )}
                            </div>
                            {team.memberTag && (
                              <div className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                {team.memberTag}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 110 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            <span
                              title="Past Era"
                              style={{
                                width: 10,
                                height: 10,
                                borderRadius: 3,
                                background: pastSolved ? 'var(--past-color)' : 'rgba(255,255,255,0.1)',
                                boxShadow: pastSolved ? '0 0 8px var(--past-color)' : 'none',
                              }}
                            />
                            <span
                              title="Present Era"
                              style={{
                                width: 10,
                                height: 10,
                                borderRadius: 3,
                                background: presentSolved ? 'var(--present-color)' : 'rgba(255,255,255,0.1)',
                                boxShadow: presentSolved ? '0 0 8px var(--present-color)' : 'none',
                              }}
                            />
                            <span
                              title="Future Era"
                              style={{
                                width: 10,
                                height: 10,
                                borderRadius: 3,
                                background: futureSolved ? 'var(--future-color)' : 'rgba(255,255,255,0.1)',
                                boxShadow: futureSolved ? '0 0 8px var(--future-color)' : 'none',
                              }}
                            />
                            <span className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginLeft: 4 }}>
                              {team.completedStations.length}/{totalStations}
                            </span>
                          </div>
                          <div className="lb-progress-track">
                            <div className="lb-progress-fill" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      </td>
                      <td className="font-mono" style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--past-color)' }}>
                        {team.score}
                      </td>
                      <td className="font-mono" style={{ color: 'var(--text-secondary)' }}>
                        {formatElapsed(duration)}
                      </td>
                      <td>
                        {team.completedAt ? (
                          <span
                            className="font-pixel"
                            style={{
                              fontSize: '0.58rem',
                              color: team.prizeClaimed ? 'var(--success)' : 'var(--past-color)',
                            }}
                          >
                            {team.prizeClaimed ? 'CLAIMED ★' : 'FINISHED ✓'}
                          </span>
                        ) : (
                          <span className="font-pixel lb-live-tag">● LIVE</span>
                        )}
                      </td>
                    </tr>
                  );
                })}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 34, color: 'var(--text-muted)' }}>
                      {teams.length === 0
                        ? showSignupQr
                          ? 'Scan the QR code to be the first squad on the live leaderboard!'
                          : 'No squads on the leaderboard yet — register your squad to claim Rank #1!'
                        : 'No squads match your filter.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Side: Scannable Sign-Up QR Code Card (Projector & Admin only) */}
        {showSignupQr && <SignupQrCard compact={!projectorMode} />}
      </div>
    </div>
  );
};
