import { useCallback, useEffect, useMemo, useState } from 'react';
import { EVENT_INFO } from './data/huntConfig';
import {
  deleteAllTeams,
  deleteTeam,
  fetchRegistrationOpen,
  fetchStationOverrides,
  fetchTeams,
  generateTeamId,
  generateVerificationCode,
  getStoredActiveTeamId,
  mergeStations,
  resetAllStationOverrides,
  saveRegistrationOpen,
  saveStationOverride,
  setStoredActiveTeamId,
  sortTeamsForLeaderboard,
  subscribeToLiveUpdates,
  upsertTeam,
} from './lib/supabaseStore';
import type { EraId, SquadEmblemId, StationConfig, StationOverride, TeamRecord } from './types/hunt';
import { CRTIntro } from './components/CRTIntro';
import { EraWarpTransition } from './components/EraWarpTransition';
import { HeroLanding } from './components/HeroLanding';
import { ScavengerHuntView } from './components/ScavengerHuntView';
import { EventShowcaseView } from './components/EventShowcaseView';
import { LeaderboardView } from './components/LeaderboardView';
import { AdminPanelView } from './components/AdminPanelView';
import {
  CompassRadarIcon,
  DebateClubIcon,
  PixelHourglassIcon,
  ShieldAdminIcon,
  SquadUpLockup,
  TimeVerseLogo,
  TrophySparkIcon,
  TvRetroIcon,
} from './components/Icons';

type AppView = 'hunt' | 'showcase' | 'leaderboard' | 'admin';

const CRT_SEEN_KEY = 'timeverse_crt_intro_seen_v1';

export function App() {
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      // Skip CRT automatically if user arrived via a direct QR checkpoint link (?code=...)
      const params = new URLSearchParams(window.location.search);
      if (params.get('code')) return false;
      return sessionStorage.getItem(CRT_SEEN_KEY) !== '1';
    } catch {
      return true;
    }
  });

  const [view, setView] = useState<AppView>('hunt');
  const [activeEra, setActiveEra] = useState<EraId>('past');
  const [warpingEra, setWarpingEra] = useState<EraId | null>(null);
  const [teams, setTeams] = useState<TeamRecord[]>([]);
  const [overrides, setOverrides] = useState<Record<string, StationOverride>>({});
  const [registrationOpen, setRegistrationOpen] = useState<boolean>(EVENT_INFO.registrationOpenByDefault);
  const [activeTeamId, setActiveTeamId] = useState<string | null>(() => getStoredActiveTeamId());
  const [showLandingHero, setShowLandingHero] = useState<boolean>(() => !getStoredActiveTeamId());
  const [pendingQrCode, setPendingQrCode] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('code');
  });

  const stations = useMemo(() => mergeStations(overrides), [overrides]);
  const activeTeam = useMemo(
    () => teams.find((t) => t.id === activeTeamId) ?? null,
    [teams, activeTeamId]
  );

  const loadData = useCallback(async () => {
    const [loadedTeams, loadedOverrides, loadedRegOpen] = await Promise.all([
      fetchTeams(),
      fetchStationOverrides(),
      fetchRegistrationOpen(),
    ]);
    setTeams(loadedTeams);
    setOverrides(loadedOverrides);
    setRegistrationOpen(loadedRegOpen);

    // If a persisted team ID was deleted externally, fall back cleanly to hero registration
    const storedId = getStoredActiveTeamId();
    if (storedId && !loadedTeams.some((t) => t.id === storedId)) {
      setActiveTeamId(null);
      setStoredActiveTeamId(null);
      setShowLandingHero(true);
    }
  }, []);

  useEffect(() => {
    loadData();
    const unsub = subscribeToLiveUpdates(() => {
      loadData();
    });
    return unsub;
  }, [loadData]);

  const triggerEraWarp = useCallback((targetEra: EraId) => {
    setWarpingEra(targetEra);
    window.setTimeout(() => {
      setActiveEra(targetEra);
    }, 150);
    window.setTimeout(() => {
      setWarpingEra(null);
    }, 490);
  }, []);

  const handleCloseIntro = () => {
    try {
      sessionStorage.setItem(CRT_SEEN_KEY, '1');
    } catch {
      // ignore
    }
    setShowIntro(false);
  };

  const handleStartSquad = async (name: string, memberTag: string, emblem: SquadEmblemId) => {
    const isAllowed =
      registrationOpen || name.trim().toLowerCase() === EVENT_INFO.secretBypassSquadName.toLowerCase();
    if (!isAllowed) return;

    const newTeam: TeamRecord = {
      id: generateTeamId(),
      name,
      memberTag,
      emblem,
      startedAt: Date.now(),
      completedAt: null,
      completedStations: [],
      hintsUsed: {},
      score: 0,
      verificationCode: generateVerificationCode(),
      prizeClaimed: false,
      gateUnlocked: false,
    };
    await upsertTeam(newTeam);
    setStoredActiveTeamId(newTeam.id);
    setTeams((prev) => sortTeamsForLeaderboard([...prev.filter((t) => t.id !== newTeam.id), newTeam]));
    setActiveTeamId(newTeam.id);
    setShowLandingHero(false);
    setView('hunt');
    triggerEraWarp('past');
    await loadData();
  };

  const handleUnlockGate = async () => {
    if (!activeTeam || activeTeam.gateUnlocked) return;
    const updated: TeamRecord = {
      ...activeTeam,
      gateUnlocked: true,
    };
    setTeams((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    await upsertTeam(updated);
    await loadData();
  };

  const handleSolveStation = async (station: StationConfig) => {
    if (!activeTeam) return;
    if (activeTeam.completedStations.includes(station.id)) return;

    const nextCompleted = [...activeTeam.completedStations, station.id];
    const isNowComplete = nextCompleted.length >= stations.length;
    const updated: TeamRecord = {
      ...activeTeam,
      completedStations: nextCompleted,
      score: activeTeam.score + station.points,
      completedAt: isNowComplete ? Date.now() : activeTeam.completedAt,
    };
    await upsertTeam(updated);
    await loadData();
  };

  const handleUseHint = async (stationId: string) => {
    if (!activeTeam) return;
    const currentCount = activeTeam.hintsUsed[stationId] || 0;
    if (currentCount >= 2) return;
    const penalty = currentCount === 0 ? 25 : 50;
    const updated: TeamRecord = {
      ...activeTeam,
      hintsUsed: { ...activeTeam.hintsUsed, [stationId]: currentCount + 1 },
      score: Math.max(0, activeTeam.score - penalty),
    };
    await upsertTeam(updated);
    await loadData();
  };

  const handleTogglePrizeClaimed = async (team: TeamRecord) => {
    await upsertTeam({ ...team, prizeClaimed: !team.prizeClaimed });
    await loadData();
  };

  const handleDeleteTeam = async (teamId: string) => {
    await deleteTeam(teamId);
    if (teamId === activeTeamId) {
      setActiveTeamId(null);
      setStoredActiveTeamId(null);
      setShowLandingHero(true);
    }
    await loadData();
  };

  const handleDeleteAllTeams = async () => {
    await deleteAllTeams();
    setActiveTeamId(null);
    setStoredActiveTeamId(null);
    setShowLandingHero(true);
    setTeams([]);
    await loadData();
  };

  const handleToggleRegistration = async () => {
    const next = !registrationOpen;
    setRegistrationOpen(next);
    await saveRegistrationOpen(next);
    await loadData();
  };

  const handleSaveStation = async (override: StationOverride) => {
    await saveStationOverride(override);
    await loadData();
  };

  const handleResetStations = async () => {
    await resetAllStationOverrides();
    await loadData();
  };

  const handleClearPendingQr = useCallback(() => {
    setPendingQrCode(null);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('code')) {
        url.searchParams.delete('code');
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      // ignore in sandboxed origins
    }
  }, []);

  const handleJumpToEra = (era: EraId) => {
    setView('hunt');
    if (activeTeam) {
      setShowLandingHero(false);
      triggerEraWarp(era);
    } else {
      setShowLandingHero(true);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="tv-app-shell">
      <div className="tv-light-beams" aria-hidden="true" />

      {showIntro && <CRTIntro onEnter={handleCloseIntro} />}
      <EraWarpTransition era={warpingEra} />

      {/* Sticky Top Navigation Bar */}
      <header className="tv-navbar">
        <div className="tv-navbar-inner">
          <button
            type="button"
            id="brand-home-btn"
            className="tv-brand-cluster"
            onClick={() => {
              setView('hunt');
              setShowLandingHero(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <TimeVerseLogo width={104} compact animated className="tv-nav-logo" />
            <div className="tv-brand-divider" />
            <div className="tv-brand-partners">
              <SquadUpLockup scale={0.76} />
              <span className="tv-debate-micro-tag">
                <DebateClubIcon size={13} />
                Debate Club Original
              </span>
            </div>
          </button>

          <nav className="tv-nav-links" aria-label="Primary navigation">
            <button
              type="button"
              id="nav-hunt"
              className={`tv-nav-btn ${view === 'hunt' ? 'active' : ''}`}
              onClick={() => setView('hunt')}
            >
              <CompassRadarIcon size={16} />
              Hunt
            </button>
            <button
              type="button"
              id="nav-showcase"
              className={`tv-nav-btn ${view === 'showcase' ? 'active' : ''}`}
              onClick={() => setView('showcase')}
            >
              <PixelHourglassIcon size={15} />
              Eras &amp; Info
            </button>
            <button
              type="button"
              id="nav-leaderboard"
              className={`tv-nav-btn ${view === 'leaderboard' ? 'active' : ''}`}
              onClick={() => setView('leaderboard')}
            >
              <TrophySparkIcon size={16} />
              Leaderboard
            </button>
            <button
              type="button"
              id="nav-admin"
              className={`tv-nav-btn ${view === 'admin' ? 'active' : ''}`}
              onClick={() => setView('admin')}
            >
              <ShieldAdminIcon size={15} />
              Admin
            </button>
          </nav>

          <div className="tv-nav-right">
            {activeTeam && (
              <button
                type="button"
                className="tv-team-hud-pill"
                onClick={() => {
                  setView('hunt');
                  setShowLandingHero(false);
                }}
              >
                <span className="tv-team-hud-name">{activeTeam.name}</span>
                <span className="font-mono" style={{ color: 'var(--past-color)' }}>
                  {activeTeam.score}p
                </span>
              </button>
            )}
            <button
              type="button"
              id="replay-crt-btn"
              className="tv-crt-replay-btn"
              onClick={() => setShowIntro(true)}
              title="Replay TimeVision CRT TV Intro"
            >
              <TvRetroIcon size={15} />
              <span>TV</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Page View */}
      <main className="tv-main">
        {view === 'hunt' && (showLandingHero || !activeTeam) && (
          <HeroLanding
            activeTeam={activeTeam}
            totalStations={stations.length}
            registrationOpen={registrationOpen}
            onStartSquad={handleStartSquad}
            onResumeHunt={(era) => {
              setShowLandingHero(false);
              if (era) triggerEraWarp(era);
            }}
            onExploreShowcase={() => {
              setView('showcase');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {view === 'hunt' && activeTeam && !showLandingHero && (
          <ScavengerHuntView
            team={activeTeam}
            stations={stations}
            activeEra={activeEra}
            pendingQrCode={pendingQrCode}
            onClearPendingQr={handleClearPendingQr}
            onUnlockGate={handleUnlockGate}
            onSelectEra={(era) => {
              if (era !== activeEra) triggerEraWarp(era);
            }}
            onSolveStation={handleSolveStation}
            onUseHint={handleUseHint}
            onOpenLeaderboard={() => {
              setView('leaderboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSwitchSquad={() => {
              setActiveTeamId(null);
              setStoredActiveTeamId(null);
              setShowLandingHero(true);
            }}
          />
        )}

        {view === 'showcase' && <EventShowcaseView onJumpToEra={handleJumpToEra} />}

        {view === 'leaderboard' && (
          <LeaderboardView
            teams={teams}
            activeTeamId={activeTeamId}
            stations={stations}
            onRefresh={loadData}
          />
        )}

        {view === 'admin' && (
          <AdminPanelView
            teams={teams}
            stations={stations}
            registrationOpen={registrationOpen}
            onToggleRegistration={handleToggleRegistration}
            onTogglePrizeClaimed={handleTogglePrizeClaimed}
            onDeleteTeam={handleDeleteTeam}
            onDeleteAllTeams={handleDeleteAllTeams}
            onSaveStation={handleSaveStation}
            onResetStations={handleResetStations}
          />
        )}
      </main>

      {/* Site Footer with Subtle Debate Club Credit */}
      <footer className="tv-site-footer">
        <div className="tv-footer-inner">
          <div className="tv-gradient-rule" />
          <div className="tv-footer-top">
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <span className="font-pixel" style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>
                {EVENT_INFO.handle}
              </span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                {EVENT_INFO.dateLabel} · {EVENT_INFO.timeRange} · {EVENT_INFO.venueFull}
              </span>
            </div>

            <div className="tv-footer-debate-note">
              <DebateClubIcon size={17} />
              <span>
                Scavenger Hunt · <strong>{EVENT_INFO.debateCredit}</strong>
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav className="tv-mobile-bottom-nav" aria-label="Mobile navigation">
        <button
          type="button"
          className={`tv-mobile-nav-item ${view === 'hunt' ? 'active' : ''}`}
          onClick={() => setView('hunt')}
        >
          <CompassRadarIcon size={18} />
          <span>Hunt</span>
        </button>
        <button
          type="button"
          className={`tv-mobile-nav-item ${view === 'showcase' ? 'active' : ''}`}
          onClick={() => setView('showcase')}
        >
          <PixelHourglassIcon size={17} />
          <span>Eras</span>
        </button>
        <button
          type="button"
          className={`tv-mobile-nav-item ${view === 'leaderboard' ? 'active' : ''}`}
          onClick={() => setView('leaderboard')}
        >
          <TrophySparkIcon size={18} />
          <span>Ranks</span>
        </button>
        <button
          type="button"
          className={`tv-mobile-nav-item ${view === 'admin' ? 'active' : ''}`}
          onClick={() => setView('admin')}
        >
          <ShieldAdminIcon size={17} />
          <span>Admin</span>
        </button>
      </nav>
    </div>
  );
}

export default App;
