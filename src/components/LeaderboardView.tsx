import React, { useMemo, useState } from 'react';
import { isSupabaseConfigured } from '../lib/supabaseStore';
import type { StationConfig, TeamRecord } from '../types/hunt';
import { formatElapsed } from './ScavengerHuntView';
import { SquadEmblemIcon, TrophySparkIcon } from './Icons';

interface LeaderboardViewProps {
  teams: TeamRecord[];
  activeTeamId: string | null;
  stations: StationConfig[];
  onRefresh: () => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  teams,
  activeTeamId,
  stations,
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="tv-panel tv-panel-padded">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
            marginBottom: 20,
          }}
        >
          <div>
            <div className="font-pixel" style={{ fontSize: '0.68rem', color: 'var(--future-color)' }}>
              LIVE STANDINGS · ALL ERAS
            </div>
            <h2 className="font-display-slant" style={{ fontSize: 'clamp(1.9rem, 4vw, 2.8rem)', marginTop: 4 }}>
              TIMEVERSE LEADERBOARD
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="sync-pill">
              <span className="sync-dot" />
              {isSupabaseConfigured ? 'SUPABASE REALTIME SYNC' : 'LOCAL LIVE SYNC'}
            </span>
            <button type="button" className="tv-btn tv-btn-ghost tv-btn-sm" onClick={onRefresh}>
              Refresh ↻
            </button>
          </div>
        </div>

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
                  <div className="font-pixel" style={{ fontSize: '0.68rem', color: rankColor, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <TrophySparkIcon size={16} />
                    RANK #{rank}
                  </div>
                  <div className="hud-avatar" style={{ marginTop: 4, borderColor: rankColor, color: rankColor }}>
                    <SquadEmblemIcon emblem={team.emblem} size={22} />
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>
                    {team.name}
                    {team.id === activeTeamId && (
                      <span style={{ marginLeft: 6, fontSize: '0.72rem', color: 'var(--present-color)' }}>(YOU)</span>
                    )}
                  </div>
                  <div className="font-mono" style={{ fontSize: '1.2rem', fontWeight: 700, color: rankColor }}>
                    {team.score} PTS
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {team.completedStations.length}/{totalStations} missions ·{' '}
                    {team.completedAt ? `Finished in ${formatElapsed(duration)}` : 'Hunting live'}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Filter Bar */}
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

        {/* Full Standings Table */}
        <div className="tv-table-wrap">
          <table className="tv-table">
            <thead>
              <tr>
                <th>#</th>
                <th>SQUAD</th>
                <th>ERAS</th>
                <th>SCORE</th>
                <th>TIME</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((team) => {
                const rank = teams.findIndex((t) => t.id === team.id) + 1;
                const duration = (team.completedAt ?? Date.now()) - team.startedAt;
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
                    <td className="font-mono" style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>
                      #{rank}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ color: 'var(--present-bright)' }}>
                          <SquadEmblemIcon emblem={team.emblem} size={18} />
                        </span>
                        <div>
                          <div style={{ fontWeight: 700 }}>
                            {team.name}
                            {team.id === activeTeamId && (
                              <span
                                className="font-pixel"
                                style={{
                                  marginLeft: 8,
                                  fontSize: '0.54rem',
                                  color: 'var(--present-color)',
                                }}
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span
                          title="Past Era"
                          style={{
                            width: 11,
                            height: 11,
                            borderRadius: 3,
                            background: pastSolved ? 'var(--past-color)' : 'rgba(255,255,255,0.1)',
                            boxShadow: pastSolved ? '0 0 8px var(--past-color)' : 'none',
                          }}
                        />
                        <span
                          title="Present Era"
                          style={{
                            width: 11,
                            height: 11,
                            borderRadius: 3,
                            background: presentSolved ? 'var(--present-color)' : 'rgba(255,255,255,0.1)',
                            boxShadow: presentSolved ? '0 0 8px var(--present-color)' : 'none',
                          }}
                        />
                        <span
                          title="Future Era"
                          style={{
                            width: 11,
                            height: 11,
                            borderRadius: 3,
                            background: futureSolved ? 'var(--future-color)' : 'rgba(255,255,255,0.1)',
                            boxShadow: futureSolved ? '0 0 8px var(--future-color)' : 'none',
                          }}
                        />
                        <span className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginLeft: 4 }}>
                          {team.completedStations.length}/{totalStations}
                        </span>
                      </div>
                    </td>
                    <td className="font-mono" style={{ fontWeight: 700, color: 'var(--past-color)' }}>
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
                        <span className="font-pixel" style={{ fontSize: '0.58rem', color: 'var(--future-color)' }}>
                          HUNTING
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                    {teams.length === 0
                      ? 'No squads on the leaderboard yet — standings appear live once the hunt begins!'
                      : 'No squads match your filter.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
