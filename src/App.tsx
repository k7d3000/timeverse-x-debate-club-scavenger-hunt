import { useCallback, useEffect, useMemo, useState } from 'react';
import { calculateStationReward, EVENT_INFO } from './data/huntConfig';
import {
  clearDeviceLock,
  DEFAULT_PROJECTOR_STATE,
  deleteAllTeams,
  deleteTeam,
  fetchEventSettings,
  fetchProjectorState,
  fetchStationOverrides,
  fetchTeams,
  generateJoinCode,
  generateTeamId,
  generateVerificationCode,
  getDeviceLock,
  getStoredActiveTeamId,
  isAdminSquadName,
  joinTeamByCode,
  mergeStations,
  resetAllStationOverrides,
  saveEventSettings,
  saveProjectorState,
  saveStationOverride,
  setDeviceLock,
  setStoredActiveTeamId,
  sortTeamsForLeaderboard,
  subscribeToLiveUpdates,
  upsertTeam,
} from './lib/supabaseStore';
import type {
  DeviceLockRecord,
  EraId,
  HuntLaunchMode,
  ProjectorScreenState,
  SquadEmblemId,
  StationConfig,
  StationOverride,
  TeamRecord,
} from './types/hunt';
import {
  isSfxMuted,
  setSfxMuted,
  subscribeAnswerFeedback,
  type FeedbackKind,
} from './lib/soundFx';
import { CRTIntro } from './components/CRTIntro';
import { EraWarpTransition } from './components/EraWarpTransition';
import { HeroLanding } from './components/HeroLanding';
import { ScavengerHuntView } from './components/ScavengerHuntView';
import { EventShowcaseView } from './components/EventShowcaseView';
import { LeaderboardView } from './components/LeaderboardView';
import { AdminPanelView } from './components/AdminPanelView';
import { HowToPlayModal } from './components/HowToPlayModal';
import { ProjectorDisplayView } from './components/ProjectorDisplayView';
import { RegisterHypeView } from './components/RegisterHypeView';
import {
  CompassRadarIcon,
  DebateClubIcon,
  HintBulbIcon,
  PixelHourglassIcon,
  SquadUpLockup,
  TimeVerseLogo,
  TrophySparkIcon,
  TvRetroIcon,
} from './components/Icons';

type AppView = 'hunt' | 'showcase' | 'leaderboard' | 'admin';

const CRT_SEEN_KEY = 'timeverse_crt_intro_seen_v1';

/** Detect if the user navigated to the hidden organizer URL (/admin, ?admin=1, or #admin) */
function isAdminRouteLocation(): boolean {
  try {
    const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
    const params = new URLSearchParams(window.location.search);
    const hash = window.location.hash.toLowerCase();
    return path.endsWith('/admin') || params.has('admin') || hash === '#admin';
  } catch {
    return false;
  }
}

/** Detect if this window is the dedicated 2nd-screen Projector Display (/projector, ?projector=1, or #projector) */
function isProjectorRouteLocation(): boolean {
  try {
    const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
    const params = new URLSearchParams(window.location.search);
    const hash = window.location.hash.toLowerCase();
    return path.endsWith('/projector') || params.has('projector') || hash === '#projector';
  } catch {
    return false;
  }
}

/** Detect if this window is the Pre-Launch Hype & Registration screen (/register, ?register=1, or #register) */
function isRegisterRouteLocation(): boolean {
  try {
    const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
    const params = new URLSearchParams(window.location.search);
    const hash = window.location.hash.toLowerCase();
    return path.endsWith('/register') || params.has('register') || hash === '#register';
  } catch {
    return false;
  }
}

export function App() {
  const [isStandaloneProjector, setIsStandaloneProjector] = useState<boolean>(() =>
    isProjectorRouteLocation()
  );
  const [isStandaloneRegister, setIsStandaloneRegister] = useState<boolean>(() =>
    isRegisterRouteLocation()
  );

  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      if (isAdminRouteLocation() || isProjectorRouteLocation() || isRegisterRouteLocation()) return false;
      const params = new URLSearchParams(window.location.search);
      if (params.get('code')) return false;
      return sessionStorage.getItem(CRT_SEEN_KEY) !== '1';
    } catch {
      return true;
    }
  });

  const [view, setView] = useState<AppView>(() => (isAdminRouteLocation() ? 'admin' : 'hunt'));
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [projectorFullscreen, setProjectorFullscreen] = useState(false);
  const [projectorState, setProjectorState] = useState<ProjectorScreenState>(DEFAULT_PROJECTOR_STATE);
  const [activeEra, setActiveEra] = useState<EraId>('past');
  const [warpingEra, setWarpingEra] = useState<EraId | null>(null);
  const [screenFlash, setScreenFlash] = useState<{ kind: 'correct' | 'wrong'; key: number } | null>(null);
  const [sfxMuted, setSfxMutedState] = useState<boolean>(() => isSfxMuted());
  const [teams, setTeams] = useState<TeamRecord[]>([]);
  const [overrides, setOverrides] = useState<Record<string, StationOverride>>({});
  const [registrationOpen, setRegistrationOpen] = useState<boolean>(EVENT_INFO.registrationOpenByDefault);
  const [huntLaunchMode, setHuntLaunchMode] = useState<HuntLaunchMode>('auto');
  const [deviceLock, setDeviceLockState] = useState<DeviceLockRecord | null>(() => getDeviceLock());
  const [activeTeamId, setActiveTeamId] = useState<string | null>(
    () => getStoredActiveTeamId() || getDeviceLock()?.teamId || null
  );
  const [showLandingHero, setShowLandingHero] = useState<boolean>(
    () => !(getStoredActiveTeamId() || getDeviceLock()?.teamId)
  );
  const [pendingQrCode, setPendingQrCode] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('code');
  });

  // Listen to browser navigation (/admin, /projector, /register)
  useEffect(() => {
    const syncRoute = () => {
      if (isProjectorRouteLocation()) {
        setIsStandaloneProjector(true);
        setIsStandaloneRegister(false);
        setShowIntro(false);
        return;
      }
      setIsStandaloneProjector(false);
      if (isRegisterRouteLocation()) {
        setIsStandaloneRegister(true);
        setShowIntro(false);
        return;
      }
      setIsStandaloneRegister(false);
      if (isAdminRouteLocation()) {
        setView('admin');
        setShowIntro(false);
      }
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  // Global green/red answer flash listener
  useEffect(() => {
    let clearTimer: number | null = null;
    const unsub = subscribeAnswerFeedback((kind: FeedbackKind) => {
      const flashType = kind === 'wrong' ? 'wrong' : 'correct';
      setScreenFlash({ kind: flashType, key: Date.now() + Math.random() });
      if (clearTimer) window.clearTimeout(clearTimer);
      clearTimer = window.setTimeout(() => setScreenFlash(null), 580);
    });
    return () => {
      unsub();
      if (clearTimer) window.clearTimeout(clearTimer);
    };
  }, []);

  const stations = useMemo(() => mergeStations(overrides), [overrides]);
  const activeTeam = useMemo(
    () => teams.find((t) => t.id === activeTeamId) ?? null,
    [teams, activeTeamId]
  );

  const loadData = useCallback(async () => {
    const [loadedTeams, loadedOverrides, loadedSettings, loadedProjector] = await Promise.all([
      fetchTeams(),
      fetchStationOverrides(),
      fetchEventSettings(),
      fetchProjectorState(),
    ]);
    setTeams(loadedTeams);
    setOverrides(loadedOverrides);
    setRegistrationOpen(loadedSettings.registrationOpen);
    setHuntLaunchMode(loadedSettings.huntLaunchMode);
    setProjectorState(loadedProjector);

    const currentLock = getDeviceLock();
    setDeviceLockState(currentLock);

    const storedId = getStoredActiveTeamId() || currentLock?.teamId || null;
    if (storedId && !loadedTeams.some((t) => t.id === storedId)) {
      setActiveTeamId(null);
      setStoredActiveTeamId(null);
      setShowLandingHero(true);
    } else if (!getStoredActiveTeamId() && currentLock && loadedTeams.some((t) => t.id === currentLock.teamId)) {
      setActiveTeamId(currentLock.teamId);
      setStoredActiveTeamId(currentLock.teamId);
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

  const handleExitAdmin = () => {
    setView('hunt');
    try {
      if (isAdminRouteLocation()) {
        window.history.replaceState({}, '', '/');
      }
    } catch {
      // ignore
    }
  };

  const handleStartSquad = async (name: string, memberTag: string, emblem: SquadEmblemId) => {
    const isAdminBypass = isAdminSquadName(name);
    if (!registrationOpen && !isAdminBypass) return;

    const existingLock = getDeviceLock();
    if (existingLock && !isAdminBypass) return;

    const latestTeams = await fetchTeams();
    const captainName = memberTag.trim() || `${name} Captain`;
    const newTeam: TeamRecord = {
      id: generateTeamId(),
      name,
      memberTag,
      emblem,
      startedAt: Date.now(),
      completedAt: null,
      completedStations: [],
      hintsUsed: {},
      stationStartedAt: {},
      stationPointsEarned: {},
      score: 0,
      verificationCode: generateVerificationCode(),
      joinCode: generateJoinCode(latestTeams),
      members: [captainName],
      prizeClaimed: false,
      gateUnlocked: false,
    };

    await upsertTeam(newTeam);
    setStoredActiveTeamId(newTeam.id);

    if (!isAdminBypass) {
      const lockRec: DeviceLockRecord = {
        teamId: newTeam.id,
        teamName: newTeam.name,
        lockedAt: Date.now(),
      };
      setDeviceLock(lockRec);
      setDeviceLockState(lockRec);
    }

    setTeams((prev) => sortTeamsForLeaderboard([...prev.filter((t) => t.id !== newTeam.id), newTeam]));
    setActiveTeamId(newTeam.id);
    setShowLandingHero(false);
    setView('hunt');
    await loadData();
  };

  const handleJoinSquad = async (
    joinCode: string,
    playerName: string
  ): Promise<{ ok: true } | { ok: false; error: string }> => {
    if (!registrationOpen) {
      return { ok: false, error: 'Squad registration is currently closed.' };
    }
    const existingLock = getDeviceLock();
    if (existingLock) {
      return {
        ok: false,
        error: `This device is already registered to "${existingLock.teamName}". Only one entry per device is allowed.`,
      };
    }

    const result = await joinTeamByCode(joinCode, playerName);
    if (!result.ok) return result;

    const joinedTeam = result.team;
    setStoredActiveTeamId(joinedTeam.id);
    const lockRec: DeviceLockRecord = {
      teamId: joinedTeam.id,
      teamName: joinedTeam.name,
      lockedAt: Date.now(),
    };
    setDeviceLock(lockRec);
    setDeviceLockState(lockRec);

    setTeams((prev) =>
      sortTeamsForLeaderboard([...prev.filter((t) => t.id !== joinedTeam.id), joinedTeam])
    );
    setActiveTeamId(joinedTeam.id);
    setShowLandingHero(false);
    setView('hunt');
    await loadData();
    return { ok: true };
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

  const handleStartStation = async (stationId: string) => {
    if (!activeTeam) return;
    if (activeTeam.stationStartedAt?.[stationId]) return;
    const updated: TeamRecord = {
      ...activeTeam,
      stationStartedAt: {
        ...(activeTeam.stationStartedAt || {}),
        [stationId]: Date.now(),
      },
    };
    setTeams((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    await upsertTeam(updated);
    await loadData();
  };

  const handleSolveStation = async (station: StationConfig): Promise<number> => {
    if (!activeTeam) return 0;
    if (activeTeam.completedStations.includes(station.id)) {
      return activeTeam.stationPointsEarned?.[station.id] ?? station.points;
    }

    const now = Date.now();
    const startedAt = activeTeam.stationStartedAt?.[station.id] ?? now;
    const { currentPoints } = calculateStationReward(station, startedAt, now);

    const nextCompleted = [...activeTeam.completedStations, station.id];
    const isNowComplete = nextCompleted.length >= stations.length;
    const updated: TeamRecord = {
      ...activeTeam,
      completedStations: nextCompleted,
      stationStartedAt: {
        ...(activeTeam.stationStartedAt || {}),
        [station.id]: startedAt,
      },
      stationPointsEarned: {
        ...(activeTeam.stationPointsEarned || {}),
        [station.id]: currentPoints,
      },
      score: activeTeam.score + currentPoints,
      completedAt: isNowComplete ? now : activeTeam.completedAt,
    };

    setTeams((prev) =>
      sortTeamsForLeaderboard(prev.map((t) => (t.id === updated.id ? updated : t)))
    );
    await upsertTeam(updated);
    await loadData();
    return currentPoints;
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
    setTeams((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    await upsertTeam(updated);
    await loadData();
  };

  const handleWrongPenalty = async (penalty: number) => {
    if (!activeTeam || penalty <= 0) return;
    const updated: TeamRecord = {
      ...activeTeam,
      score: Math.max(0, activeTeam.score - penalty),
    };
    setTeams((prev) =>
      sortTeamsForLeaderboard(prev.map((t) => (t.id === updated.id ? updated : t)))
    );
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

  const handleResetDeviceLock = () => {
    clearDeviceLock();
    setDeviceLockState(null);
    setActiveTeamId(null);
    setStoredActiveTeamId(null);
    setShowLandingHero(true);
  };

  const handleToggleRegistration = async () => {
    const next = !registrationOpen;
    setRegistrationOpen(next);
    await saveEventSettings({ registrationOpen: next, huntLaunchMode });
    await loadData();
  };

  const handleSetHuntLaunchMode = async (mode: HuntLaunchMode) => {
    setHuntLaunchMode(mode);
    await saveEventSettings({ registrationOpen, huntLaunchMode: mode });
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

  const handleUpdateProjectorState = async (next: ProjectorScreenState) => {
    setProjectorState(next);
    await saveProjectorState(next);
    await loadData();
  };

  const handleOpenSecondScreen = async () => {
    const projectorUrl = `${window.location.origin}/projector`;
    let features = 'width=1360,height=840,menubar=no,toolbar=no,location=no,status=no';

    try {
      const winWithScreens = window as unknown as {
        getScreenDetails?: () => Promise<{
          screens: Array<{ isPrimary?: boolean; availLeft: number; availTop: number; availWidth: number; availHeight: number }>;
        }>;
      };
      if (typeof winWithScreens.getScreenDetails === 'function') {
        const details = await winWithScreens.getScreenDetails();
        const external = details.screens.find((s) => !s.isPrimary);
        if (external) {
          features = `left=${external.availLeft},top=${external.availTop},width=${external.availWidth},height=${external.availHeight},menubar=no,toolbar=no,location=no,status=no`;
        }
      }
    } catch {
      // Fall back to standard movable window if browser declines multi-screen permission
    }

    const popup = window.open(projectorUrl, 'timeverse_projector_screen', features);
    if (popup) {
      popup.focus();
    }
  };

  const canSwitchSquad = activeTeam ? isAdminSquadName(activeTeam.name) : true;

  // Dedicated 2nd-Screen Projector Display (/projector) or Fullscreen Preview
  if (isStandaloneProjector || projectorFullscreen) {
    return (
      <ProjectorDisplayView
        teams={teams}
        stations={stations}
        registrationOpen={registrationOpen}
        huntLaunchMode={huntLaunchMode}
        projectorState={projectorState}
        isStandaloneWindow={isStandaloneProjector}
        onExit={() => setProjectorFullscreen(false)}
        onRefresh={loadData}
      />
    );
  }

  // Dedicated Standalone Pre-Launch Hype & Registration Attract Screen (/register)
  if (isStandaloneRegister) {
    return (
      <RegisterHypeView
        teams={teams}
        totalStations={stations.length}
        registrationOpen={registrationOpen}
        huntLaunchMode={huntLaunchMode}
        standalone
        onRefresh={loadData}
      />
    );
  }

  // Dedicated Isolated Organizer Admin Console (/admin) — no public Hunt/Eras/Leaderboard nav!
  if (view === 'admin') {
    return (
      <div className="tv-app-shell admin-console-shell">
        <div className="tv-light-beams" aria-hidden="true" />
        {screenFlash && (
          <div
            key={screenFlash.key}
            className={`tv-answer-screen-flash ${screenFlash.kind}`}
            aria-hidden="true"
          />
        )}

        <header className="admin-topbar">
          <div className="admin-topbar-inner">
            <div className="admin-topbar-brand">
              <DebateClubIcon size={34} />
              <div>
                <div
                  className="font-pixel"
                  style={{ fontSize: '0.58rem', color: 'var(--future-color)', letterSpacing: '0.12em' }}
                >
                  GUTECH DEBATE CLUB · BACKSTAGE
                </div>
                <div
                  className="font-display-slant"
                  style={{ fontSize: '1.25rem', color: '#ffffff', lineHeight: 1.1 }}
                >
                  TIMEVERSE ORGANIZER CONSOLE
                </div>
              </div>
            </div>

            <div className="admin-topbar-actions">
              <span className="sync-pill" style={{ fontSize: '0.68rem', padding: '5px 10px' }}>
                <span className="sync-dot" />
                ADMIN MODE
              </span>
              <button
                type="button"
                id="admin-sfx-toggle-btn"
                className="tv-crt-replay-btn"
                onClick={() => {
                  const next = !sfxMuted;
                  setSfxMuted(next);
                  setSfxMutedState(next);
                }}
                title={sfxMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
                aria-label={sfxMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
              >
                <span>{sfxMuted ? '🔇' : '🔊'}</span>
              </button>
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="tv-btn tv-btn-ghost tv-btn-sm"
                style={{ fontSize: '0.76rem' }}
                title="Open participant site in a new tab without leaving Admin"
              >
                Public Site ↗
              </a>
            </div>
          </div>
        </header>

        <main className="admin-console-main">
          <AdminPanelView
            teams={teams}
            stations={stations}
            registrationOpen={registrationOpen}
            huntLaunchMode={huntLaunchMode}
            deviceLock={deviceLock}
            projectorState={projectorState}
            onUpdateProjectorState={handleUpdateProjectorState}
            onOpenSecondScreen={handleOpenSecondScreen}
            onToggleRegistration={handleToggleRegistration}
            onSetHuntLaunchMode={handleSetHuntLaunchMode}
            onResetDeviceLock={handleResetDeviceLock}
            onTogglePrizeClaimed={handleTogglePrizeClaimed}
            onDeleteTeam={handleDeleteTeam}
            onDeleteAllTeams={handleDeleteAllTeams}
            onSaveStation={handleSaveStation}
            onResetStations={handleResetStations}
            onRefreshTeams={loadData}
            onOpenFullscreenProjector={() => setProjectorFullscreen(true)}
            onExitAdmin={handleExitAdmin}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="tv-app-shell">
      <div className="tv-light-beams" aria-hidden="true" />

      {showIntro && <CRTIntro onEnter={handleCloseIntro} />}
      <EraWarpTransition era={warpingEra} />
      {showHowToPlay && <HowToPlayModal onClose={() => setShowHowToPlay(false)} />}
      {screenFlash && (
        <div
          key={screenFlash.key}
          className={`tv-answer-screen-flash ${screenFlash.kind}`}
          aria-hidden="true"
        />
      )}

      {/* Sticky Top Navigation Bar (Admin hidden behind /admin URL!) */}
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
            <div className="tv-debate-top-crest">
              <DebateClubIcon size={36} className="tv-debate-top-logo" />
              <div className="tv-debate-top-text">
                <span className="tv-debate-top-kicker">BY GUTECH</span>
                <span className="tv-debate-top-name">DEBATE CLUB</span>
              </div>
            </div>
            <div className="tv-brand-divider tv-brand-divider-always" />
            <TimeVerseLogo width={96} compact animated className="tv-nav-logo" />
            <div className="tv-brand-divider" />
            <div className="tv-brand-partners">
              <SquadUpLockup scale={0.74} />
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
              Eras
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
              id="nav-how-to-play"
              className="tv-nav-btn"
              onClick={() => setShowHowToPlay(true)}
            >
              <HintBulbIcon size={15} />
              How to Play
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
              id="sfx-toggle-btn"
              className="tv-crt-replay-btn"
              onClick={() => {
                const next = !sfxMuted;
                setSfxMuted(next);
                setSfxMutedState(next);
              }}
              title={sfxMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
              aria-label={sfxMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
            >
              <span>{sfxMuted ? '🔇' : '🔊'}</span>
            </button>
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
            huntLaunchMode={huntLaunchMode}
            deviceLock={deviceLock}
            onStartSquad={handleStartSquad}
            onJoinSquad={handleJoinSquad}
            onResumeHunt={(era) => {
              setShowLandingHero(false);
              if (era) triggerEraWarp(era);
            }}
            onExploreShowcase={() => {
              setView('showcase');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenHowToPlay={() => setShowHowToPlay(true)}
          />
        )}

        {view === 'hunt' && activeTeam && !showLandingHero && (
          <ScavengerHuntView
            team={activeTeam}
            stations={stations}
            activeEra={activeEra}
            huntLaunchMode={huntLaunchMode}
            pendingQrCode={pendingQrCode}
            canSwitchSquad={canSwitchSquad}
            onClearPendingQr={handleClearPendingQr}
            onUnlockGate={handleUnlockGate}
            onStartStation={handleStartStation}
            onSelectEra={(era) => {
              if (era !== activeEra) triggerEraWarp(era);
            }}
            onSolveStation={handleSolveStation}
            onUseHint={handleUseHint}
            onWrongPenalty={handleWrongPenalty}
            onOpenLeaderboard={() => {
              setView('leaderboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenHowToPlay={() => setShowHowToPlay(true)}
            onSwitchSquad={() => {
              if (!canSwitchSquad) return;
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
            registrationOpen={registrationOpen}
            huntLaunchMode={huntLaunchMode}
            onRefresh={loadData}
          />
        )}
      </main>

      {/* Site Footer with Official Debate Club Logo */}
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
              <DebateClubIcon size={24} />
              <span>
                Scavenger Hunt · <strong>{EVENT_INFO.debateCredit}</strong>
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation (Hunt · Eras · Ranks · Guide — Admin hidden!) */}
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
          className="tv-mobile-nav-item"
          onClick={() => setShowHowToPlay(true)}
        >
          <HintBulbIcon size={17} />
          <span>Guide</span>
        </button>
      </nav>
    </div>
  );
}

export default App;
