import React, { useEffect, useState } from 'react';
import { EVENT_INFO } from '../data/huntConfig';
import { triggerAnswerFeedback } from '../lib/soundFx';
import { isSupabaseConfigured } from '../lib/supabaseStore';
import type {
  DeviceLockRecord,
  HuntLaunchMode,
  ProjectorScene,
  ProjectorScreenState,
  StationConfig,
  StationOverride,
  TeamRecord,
} from '../types/hunt';
import { formatElapsed } from './ScavengerHuntView';
import { LeaderboardView } from './LeaderboardView';
import { PROJECTOR_LINK_CHANNEL } from './ProjectorDisplayView';
import { QrCodeIcon, ShieldAdminIcon } from './Icons';

interface AdminPanelViewProps {
  teams: TeamRecord[];
  stations: StationConfig[];
  registrationOpen: boolean;
  huntLaunchMode: HuntLaunchMode;
  deviceLock: DeviceLockRecord | null;
  projectorState: ProjectorScreenState;
  onUpdateProjectorState: (next: ProjectorScreenState) => void;
  onOpenSecondScreen: () => void;
  onToggleRegistration: () => void;
  onSetHuntLaunchMode: (mode: HuntLaunchMode) => void;
  onResetDeviceLock: () => void;
  onTogglePrizeClaimed: (team: TeamRecord) => void;
  onDeleteTeam: (teamId: string) => void;
  onDeleteAllTeams: () => void;
  onSaveStation: (override: StationOverride) => void;
  onResetStations: () => void;
  onRefreshTeams: () => void;
  onOpenFullscreenProjector: () => void;
  onExitAdmin: () => void;
}

const ADMIN_SESSION_KEY = 'timeverse_admin_unlocked_v1';

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  teams,
  stations,
  registrationOpen,
  huntLaunchMode,
  deviceLock,
  projectorState,
  onUpdateProjectorState,
  onOpenSecondScreen,
  onToggleRegistration,
  onSetHuntLaunchMode,
  onResetDeviceLock,
  onTogglePrizeClaimed,
  onDeleteTeam,
  onDeleteAllTeams,
  onSaveStation,
  onResetStations,
  onRefreshTeams,
  onOpenFullscreenProjector,
  onExitAdmin,
}) => {
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [activeTab, setActiveTab] = useState<'teams' | 'projector' | 'stations' | 'setup'>('teams');
  const [passSearch, setPassSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftStation, setDraftStation] = useState<StationOverride | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [bannerDraft, setBannerDraft] = useState(projectorState.bannerText);
  const [copiedProjectorUrl, setCopiedProjectorUrl] = useState(false);
  const [lastProjectorBeat, setLastProjectorBeat] = useState<number>(0);
  const [nowBeatCheck, setNowBeatCheck] = useState<number>(Date.now());

  useEffect(() => {
    setBannerDraft(projectorState.bannerText);
  }, [projectorState.bannerText]);

  // Listen for live heartbeat from any open /projector 2nd-screen window
  useEffect(() => {
    if (!unlocked || typeof BroadcastChannel === 'undefined') return;
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(PROJECTOR_LINK_CHANNEL);
      const onMsg = (e: MessageEvent) => {
        if (e.data?.type === 'projector_alive') {
          setLastProjectorBeat(Date.now());
        } else if (e.data?.type === 'projector_closed') {
          setLastProjectorBeat(0);
        }
      };
      channel.addEventListener('message', onMsg);
      channel.postMessage({ type: 'admin_ping', at: Date.now() });
      const tick = window.setInterval(() => {
        setNowBeatCheck(Date.now());
        channel?.postMessage({ type: 'admin_ping', at: Date.now() });
      }, 3000);
      return () => {
        window.clearInterval(tick);
        channel?.removeEventListener('message', onMsg);
        channel?.close();
      };
    } catch {
      return undefined;
    }
  }, [unlocked]);

  const secondScreenConnected = lastProjectorBeat > 0 && nowBeatCheck - lastProjectorBeat < 6500;

  const handleSelectProjectorScene = (scene: ProjectorScene) => {
    onUpdateProjectorState({
      ...projectorState,
      scene,
      updatedAt: Date.now(),
    });
  };

  const handlePushBanner = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProjectorState({
      ...projectorState,
      bannerText: bannerDraft.trim(),
      updatedAt: Date.now(),
    });
  };

  const handleClearBanner = () => {
    setBannerDraft('');
    onUpdateProjectorState({
      ...projectorState,
      bannerText: '',
      updatedAt: Date.now(),
    });
  };

  const handleCopyProjectorLink = () => {
    const url = `${window.location.origin}/projector`;
    navigator.clipboard?.writeText(url);
    setCopiedProjectorUrl(true);
    window.setTimeout(() => setCopiedProjectorUrl(false), 2000);
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === EVENT_INFO.adminPin) {
      triggerAnswerFeedback('correct');
      setUnlocked(true);
      try {
        sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
      } catch {
        // ignore
      }
      setPinError('');
      setPinInput('');
    } else {
      triggerAnswerFeedback('wrong');
      setPinError('Incorrect organizer PIN.');
    }
  };

  const handleLock = () => {
    setUnlocked(false);
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // ignore
    }
  };

  const handleExportCsv = () => {
    const headers = ['Rank', 'Squad', 'Handle', 'Score', 'Missions', 'Status', 'PassCode', 'PrizeClaimed'];
    const rows = teams.map((t, i) => [
      i + 1,
      `"${t.name.replace(/"/g, '""')}"`,
      `"${t.memberTag.replace(/"/g, '""')}"`,
      t.score,
      t.completedStations.length,
      t.completedAt ? 'Finished' : 'Active',
      t.verificationCode,
      t.prizeClaimed ? 'Yes' : 'No',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timeverse-scavenger-results-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyQrLink = (station: StationConfig) => {
    const base = `${window.location.origin}/`;
    const url = `${base}?code=${encodeURIComponent(station.passcode)}`;
    navigator.clipboard?.writeText(url);
    setCopiedId(station.id);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  if (!unlocked) {
    return (
      <div className="tv-panel tv-panel-padded" style={{ maxWidth: 460, margin: '20px auto', textAlign: 'center' }}>
        <div
          className="hud-avatar"
          style={{ margin: '0 auto 14px', width: 54, height: 54, borderColor: 'var(--future-color)', color: 'var(--future-color)' }}
        >
          <ShieldAdminIcon size={26} />
        </div>
        <div className="font-pixel" style={{ fontSize: '0.66rem', color: 'var(--future-color)' }}>
          GUTECH DEBATE CLUB · ORGANIZER CONSOLE
        </div>
        <h2 className="font-display-slant" style={{ fontSize: '1.9rem', marginTop: 6 }}>
          ADMIN ACCESS
        </h2>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 8, marginBottom: 18 }}>
          Authorized GUtech Debate Club organizers only. Enter your PIN to manage teams, projector ranks, clues, and registration.
        </p>

        <form onSubmit={handleUnlock} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            id="admin-pin-input"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            className="tv-input"
            style={{ textAlign: 'center', letterSpacing: '0.3em', fontFamily: 'var(--font-mono)', fontSize: '1.1rem' }}
            placeholder="ENTER PIN"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
          />
          {pinError && <div className="feedback-banner error">{pinError}</div>}
          <button type="submit" id="admin-unlock-btn" className="tv-btn tv-btn-future">
            Unlock Organizer Panel
          </button>
          <button type="button" className="tv-btn tv-btn-ghost tv-btn-sm" onClick={onExitAdmin}>
            ← Back to Scavenger Hunt
          </button>
        </form>
      </div>
    );
  }

  const finishers = teams.filter((t) => t.completedAt !== null);
  const claimedCount = teams.filter((t) => t.prizeClaimed).length;
  const avgScore = teams.length ? Math.round(teams.reduce((sum, t) => sum + t.score, 0) / teams.length) : 0;

  const filteredTeams = teams.filter((t) => {
    const q = passSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      t.name.toLowerCase().includes(q) ||
      t.verificationCode.toLowerCase().includes(q) ||
      t.memberTag.toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Metrics Strip */}
      <div className="admin-metrics-grid">
        <div className="admin-metric-card">
          <div className="hud-stat-label">TOTAL SQUADS</div>
          <div className="admin-metric-value">{teams.length}</div>
        </div>
        <div className="admin-metric-card">
          <div className="hud-stat-label">FINISHERS</div>
          <div className="admin-metric-value" style={{ color: 'var(--future-color)' }}>
            {finishers.length}
          </div>
        </div>
        <div className="admin-metric-card">
          <div className="hud-stat-label">PRIZES CLAIMED</div>
          <div className="admin-metric-value" style={{ color: 'var(--success)' }}>
            {claimedCount}
          </div>
        </div>
        <div className="admin-metric-card">
          <div className="hud-stat-label">AVG SCORE</div>
          <div className="admin-metric-value" style={{ color: 'var(--past-color)' }}>
            {avgScore}
          </div>
        </div>
      </div>

      {/* Dual-Screen Projector Remote Bar (stays visible while editing teams or clues on your laptop!) */}
      <div className="admin-projector-remote" id="admin-dual-screen-bar">
        <div className="admin-projector-remote-top">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span
              className="font-pixel"
              style={{
                fontSize: '0.62rem',
                color: secondScreenConnected ? '#4ade80' : 'var(--future-color)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span
                className="sync-dot"
                style={{
                  background: secondScreenConnected ? '#4ade80' : 'var(--future-color)',
                  boxShadow: secondScreenConnected ? '0 0 8px #4ade80' : '0 0 8px var(--future-color)',
                }}
              />
              {secondScreenConnected ? '2ND SCREEN LIVE' : 'DUAL-SCREEN PROJECTOR'}
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Keep this laptop on Admin while the projector shows the public screen
            </span>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              id="admin-open-second-screen-btn"
              className="tv-btn tv-btn-future tv-btn-sm"
              onClick={onOpenSecondScreen}
            >
              📺 {secondScreenConnected ? 'Focus 2nd Screen ↗' : 'Launch Projector Screen (2nd Window) ↗'}
            </button>
            <button
              type="button"
              id="admin-copy-projector-url-btn"
              className="tv-btn tv-btn-ghost tv-btn-sm"
              onClick={handleCopyProjectorLink}
              title="Open /projector on another laptop or iPad plugged into the projector"
            >
              {copiedProjectorUrl ? 'Copied /projector Link ✓' : 'Copy /projector Link'}
            </button>
          </div>
        </div>

        <div className="admin-projector-remote-top">
          <div className="admin-projector-scenes">
            <span className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginRight: 2 }}>
              ON PROJECTOR:
            </span>
            <button
              type="button"
              id="projector-scene-leaderboard"
              className={`tv-btn tv-btn-sm ${projectorState.scene === 'leaderboard' ? 'tv-btn-present' : 'tv-btn-ghost'}`}
              onClick={() => handleSelectProjectorScene('leaderboard')}
            >
              🏆 Live Leaderboard
            </button>
            <button
              type="button"
              id="projector-scene-hype"
              className={`tv-btn tv-btn-sm ${projectorState.scene === 'hype_register' ? 'tv-btn-future' : 'tv-btn-ghost'}`}
              onClick={() => handleSelectProjectorScene('hype_register')}
            >
              🚀 Hype &amp; Register Screen
            </button>
            <button
              type="button"
              id="projector-scene-qr"
              className={`tv-btn tv-btn-sm ${projectorState.scene === 'qr_poster' ? 'tv-btn-past' : 'tv-btn-ghost'}`}
              onClick={() => handleSelectProjectorScene('qr_poster')}
            >
              📱 Big Scan-to-Join QR
            </button>
            <button
              type="button"
              id="projector-scene-eras"
              className={`tv-btn tv-btn-sm ${projectorState.scene === 'eras' ? 'tv-btn-future' : 'tv-btn-ghost'}`}
              onClick={() => handleSelectProjectorScene('eras')}
            >
              ✨ Eras Showcase
            </button>
            <a
              href="/register"
              target="_blank"
              rel="noopener noreferrer"
              className="tv-btn tv-btn-ghost tv-btn-sm"
              title="Open standalone Pre-Launch Hype & Register screen in a new tab"
            >
              /register ↗
            </a>
          </div>

          <form className="admin-projector-banner-form" onSubmit={handlePushBanner}>
            <input
              id="projector-banner-input"
              type="text"
              className="tv-input"
              style={{ width: 250, minHeight: 34, padding: '6px 10px', fontSize: '0.8rem' }}
              placeholder="Live banner (e.g. 10 MINS LEFT!)"
              maxLength={140}
              value={bannerDraft}
              onChange={(e) => setBannerDraft(e.target.value)}
            />
            <button type="submit" id="projector-banner-push-btn" className="tv-btn tv-btn-ghost tv-btn-sm">
              Push Banner
            </button>
            {projectorState.bannerText && (
              <button
                type="button"
                id="projector-banner-clear-btn"
                className="tv-btn tv-btn-ghost tv-btn-sm"
                style={{ color: '#fecdd3', borderColor: 'rgba(251,113,133,0.4)' }}
                onClick={handleClearBanner}
              >
                Clear
              </button>
            )}
          </form>
        </div>
      </div>

      {/* Main Organizer Console Panel */}
      <div className="tv-panel tv-panel-padded">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 20,
          }}
        >
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`tv-btn tv-btn-sm ${activeTab === 'teams' ? 'tv-btn-present' : 'tv-btn-ghost'}`}
              onClick={() => setActiveTab('teams')}
            >
              Squads &amp; Pass Verifier
            </button>
            <button
              type="button"
              id="admin-tab-projector"
              className={`tv-btn tv-btn-sm ${activeTab === 'projector' ? 'tv-btn-future' : 'tv-btn-ghost'}`}
              onClick={() => setActiveTab('projector')}
            >
              📺 Projector Preview
            </button>
            <button
              type="button"
              id="admin-tab-stations"
              className={`tv-btn tv-btn-sm ${activeTab === 'stations' ? 'tv-btn-past' : 'tv-btn-ghost'}`}
              onClick={() => setActiveTab('stations')}
            >
              Edit Clues, Codes &amp; QR Links
            </button>
            <button
              type="button"
              className={`tv-btn tv-btn-sm ${activeTab === 'setup' ? 'tv-btn-future' : 'tv-btn-ghost'}`}
              onClick={() => setActiveTab('setup')}
            >
              Supabase Setup
            </button>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              id="admin-toggle-registration"
              className={`tv-btn tv-btn-sm ${registrationOpen ? 'tv-btn-future' : 'tv-btn-ghost'}`}
              style={!registrationOpen ? { borderColor: 'rgba(251,113,133,0.45)', color: '#fecdd3' } : undefined}
              onClick={onToggleRegistration}
            >
              {registrationOpen ? 'Registration: OPEN ✓' : 'Registration: LOCKED'}
            </button>

            <div
              style={{
                display: 'inline-flex',
                gap: 4,
                alignItems: 'center',
                padding: '2px 4px',
                borderRadius: 10,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <button
                type="button"
                id="admin-launch-auto"
                className={`tv-btn tv-btn-sm ${huntLaunchMode === 'auto' ? 'tv-btn-past' : 'tv-btn-ghost'}`}
                style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                onClick={() => onSetHuntLaunchMode('auto')}
                title={`Automatically unlock hunt at ${EVENT_INFO.huntLaunchLabel}`}
              >
                ⏱ Auto {EVENT_INFO.huntLaunchLabel}
              </button>
              <button
                type="button"
                id="admin-launch-live"
                className={`tv-btn tv-btn-sm ${huntLaunchMode === 'live' ? 'tv-btn-future' : 'tv-btn-ghost'}`}
                style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                onClick={() => onSetHuntLaunchMode('live')}
                title="Unlock hunt immediately for all registered squads"
              >
                🚀 Start Now
              </button>
              <button
                type="button"
                id="admin-launch-locked"
                className={`tv-btn tv-btn-sm ${huntLaunchMode === 'locked' ? 'tv-btn-present' : 'tv-btn-ghost'}`}
                style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                onClick={() => onSetHuntLaunchMode('locked')}
                title={`Keep squads in waiting lobby even past ${EVENT_INFO.huntLaunchLabel}`}
              >
                ⏸ Hold Lobby
              </button>
            </div>

            {deviceLock && (
              <button
                type="button"
                id="admin-reset-device-lock"
                className="tv-btn tv-btn-ghost tv-btn-sm"
                style={{ borderColor: 'rgba(245,197,99,0.45)', color: 'var(--past-color)' }}
                onClick={onResetDeviceLock}
              >
                Reset Device Lock
              </button>
            )}
            <button type="button" className="tv-btn tv-btn-ghost tv-btn-sm" onClick={handleExportCsv}>
              Export CSV ↓
            </button>
            <button type="button" className="tv-btn tv-btn-ghost tv-btn-sm" onClick={handleLock}>
              Lock
            </button>
          </div>
        </div>

        {/* TAB 2: PROJECTOR LEADERBOARD INSIDE ADMIN PANEL */}
        {activeTab === 'projector' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Tip: Extend your laptop display (Win+P → Extend / Mac → Extended Display), click{' '}
                <strong style={{ color: '#ffffff' }}>Launch Projector Screen</strong> above, drag
                that window onto the projector &amp; click Fullscreen — then keep editing here privately!
              </p>
              <button
                type="button"
                id="admin-launch-fullscreen-projector"
                className="tv-btn tv-btn-ghost tv-btn-sm"
                onClick={onOpenFullscreenProjector}
              >
                Preview Fullscreen Here
              </button>
            </div>
            <LeaderboardView
              teams={teams}
              activeTeamId={null}
              stations={stations}
              registrationOpen={registrationOpen}
              huntLaunchMode={huntLaunchMode}
              showSignupQr
              onRefresh={onRefreshTeams}
              onToggleProjector={onOpenFullscreenProjector}
            />
          </div>
        )}

        {/* TAB 1: SQUADS & VICTORY PASS VERIFIER */}
        {activeTab === 'teams' && (
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', marginBottom: 16 }}>
              <input
                type="search"
                className="tv-input"
                style={{ maxWidth: 420 }}
                placeholder="Search pass code (TV-DC-...) or squad..."
                value={passSearch}
                onChange={(e) => setPassSearch(e.target.value)}
              />
              {teams.length > 0 && (
                confirmWipe ? (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      id="admin-confirm-wipe-btn"
                      className="tv-btn tv-btn-sm"
                      style={{ background: 'var(--danger)', color: '#0b0a1c' }}
                      onClick={() => {
                        onDeleteAllTeams();
                        setConfirmWipe(false);
                      }}
                    >
                      Confirm Delete All ({teams.length})
                    </button>
                    <button
                      type="button"
                      className="tv-btn tv-btn-ghost tv-btn-sm"
                      onClick={() => setConfirmWipe(false)}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    id="admin-wipe-teams-btn"
                    className="tv-btn tv-btn-ghost tv-btn-sm"
                    style={{ color: 'var(--danger)', borderColor: 'rgba(251,113,133,0.38)' }}
                    onClick={() => setConfirmWipe(true)}
                  >
                    Delete All Teams
                  </button>
                )
              )}
            </div>

            {filteredTeams.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                {teams.length === 0 ? 'No teams registered right now.' : 'No teams match your search.'}
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="tv-table-wrap admin-desktop-table">
                  <table className="tv-table">
                    <thead>
                      <tr>
                        <th>SQUAD &amp; MEMBERS</th>
                        <th>JOIN / PASS</th>
                        <th>PROGRESS</th>
                        <th>TIME</th>
                        <th>ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTeams.map((team) => (
                        <tr key={team.id}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                              <strong>{team.name}</strong>
                              <span className="squad-size-badge font-mono">
                                {Math.max(1, team.members?.length || 1)}/{EVENT_INFO.maxSquadSize}
                              </span>
                            </div>
                            <div className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>
                              {team.members?.length ? team.members.join(' · ') : team.memberTag}
                            </div>
                          </td>
                          <td>
                            <div className="font-mono" style={{ color: 'var(--future-color)', fontWeight: 700, fontSize: '0.84rem' }}>
                              JOIN: {team.joinCode}
                            </div>
                            <div className="font-mono" style={{ color: 'var(--present-bright)', fontSize: '0.72rem' }}>
                              {team.verificationCode}
                            </div>
                          </td>
                          <td className="font-mono">
                            {team.completedStations.length}/{stations.length} · {team.score} pts
                          </td>
                          <td className="font-mono" style={{ color: 'var(--text-secondary)' }}>
                            {formatElapsed((team.completedAt ?? Date.now()) - team.startedAt)}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className={`tv-btn tv-btn-sm ${team.prizeClaimed ? 'tv-btn-future' : 'tv-btn-ghost'}`}
                                onClick={() => onTogglePrizeClaimed(team)}
                              >
                                {team.prizeClaimed ? 'Claimed ✓' : 'Mark Claimed'}
                              </button>
                              <button
                                type="button"
                                id={`admin-remove-team-${team.id}`}
                                className="tv-btn tv-btn-sm"
                                style={{
                                  background: 'rgba(251,113,133,0.16)',
                                  color: '#fecdd3',
                                  border: '1px solid rgba(251,113,133,0.48)',
                                }}
                                onClick={() => onDeleteTeam(team.id)}
                              >
                                Remove Team
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Phone Cards (so Remove Team is always 1 tap away without horizontal scrolling) */}
                <div className="admin-team-cards">
                  {filteredTeams.map((team) => (
                    <div
                      key={`mob-${team.id}`}
                      style={{
                        padding: 14,
                        borderRadius: 12,
                        background: 'rgba(255,255,255,0.035)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: '1rem' }}>{team.name}</strong>
                            <span className="squad-size-badge font-mono">
                              {Math.max(1, team.members?.length || 1)}/{EVENT_INFO.maxSquadSize}
                            </span>
                          </div>
                          <div className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>
                            {team.members?.length ? team.members.join(' · ') : team.memberTag}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div className="font-mono" style={{ fontSize: '0.8rem', color: 'var(--future-color)', fontWeight: 700 }}>
                            JOIN: {team.joinCode}
                          </div>
                          <div className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--present-bright)' }}>
                            {team.verificationCode}
                          </div>
                        </div>
                      </div>

                      <div className="font-mono" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        {team.completedStations.length}/{stations.length} missions · {team.score} pts ·{' '}
                        {formatElapsed((team.completedAt ?? Date.now()) - team.startedAt)}
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        <button
                          type="button"
                          className={`tv-btn tv-btn-sm ${team.prizeClaimed ? 'tv-btn-future' : 'tv-btn-ghost'}`}
                          onClick={() => onTogglePrizeClaimed(team)}
                        >
                          {team.prizeClaimed ? 'Claimed ✓' : 'Mark Claimed'}
                        </button>
                        <button
                          type="button"
                          className="tv-btn tv-btn-sm"
                          style={{
                            background: 'rgba(251,113,133,0.18)',
                            color: '#fecdd3',
                            border: '1px solid rgba(251,113,133,0.52)',
                          }}
                          onClick={() => onDeleteTeam(team.id)}
                        >
                          Remove Team
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 2: LIVE STATION, PASSCODE & QR LINK EDITOR */}
        {activeTab === 'stations' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Changes update players in real time. Copy any station&apos;s QR link or print the styled cut-out physical cards!
              </p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <a
                  href="/timeverse-cards-a4.pdf"
                  download="timeverse-cards-a4.pdf"
                  id="admin-download-cards-pdf-btn"
                  className="tv-btn tv-btn-future tv-btn-sm"
                >
                  ⬇️ A4 Cards (PDF)
                </a>
                <a
                  href="/timeverse-cards-a4.png"
                  download="timeverse-cards-a4.png"
                  id="admin-download-cards-png-btn"
                  className="tv-btn tv-btn-present tv-btn-sm"
                >
                  🖼️ A4 Cards (PNG)
                </a>
                <a
                  href="/print-cards.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  id="admin-print-cards-btn"
                  className="tv-btn tv-btn-past tv-btn-sm"
                >
                  🖨️ QR &amp; All Cards Sheet ↗
                </a>
                <button type="button" className="tv-btn tv-btn-ghost tv-btn-sm" onClick={onResetStations}>
                  Reset All to Defaults
                </button>
              </div>
            </div>

            {stations.map((station) => {
              const isEditing = editingId === station.id && draftStation;
              return (
                <div
                  key={station.id}
                  style={{
                    padding: 18,
                    borderRadius: 12,
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {isEditing ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
                        <div>
                          <label className="tv-field-label">STATION TITLE</label>
                          <input
                            className="tv-input"
                            value={draftStation.title ?? ''}
                            onChange={(e) => setDraftStation({ ...draftStation, title: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="tv-field-label">SECRET BOOTH CODE</label>
                          <input
                            className="tv-input font-mono"
                            value={draftStation.passcode ?? ''}
                            onChange={(e) =>
                              setDraftStation({ ...draftStation, passcode: e.target.value.toUpperCase() })
                            }
                          />
                        </div>
                        <div>
                          <label className="tv-field-label">MAX POINTS</label>
                          <input
                            type="number"
                            className="tv-input font-mono"
                            value={draftStation.points ?? 200}
                            onChange={(e) =>
                              setDraftStation({ ...draftStation, points: Number(e.target.value) || 100 })
                            }
                          />
                        </div>
                        <div>
                          <label className="tv-field-label">MIN FLOOR PTS</label>
                          <input
                            type="number"
                            className="tv-input font-mono"
                            value={draftStation.minPoints ?? 60}
                            onChange={(e) =>
                              setDraftStation({ ...draftStation, minPoints: Number(e.target.value) || 20 })
                            }
                          />
                        </div>
                        <div>
                          <label className="tv-field-label">DECAY EVERY (MIN)</label>
                          <input
                            type="number"
                            className="tv-input font-mono"
                            value={draftStation.decayIntervalMinutes ?? 5}
                            onChange={(e) =>
                              setDraftStation({
                                ...draftStation,
                                decayIntervalMinutes: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                          />
                        </div>
                        <div>
                          <label className="tv-field-label">MINUS PTS / INTERVAL</label>
                          <input
                            type="number"
                            className="tv-input font-mono"
                            value={draftStation.decayPenalty ?? 50}
                            onChange={(e) =>
                              setDraftStation({
                                ...draftStation,
                                decayPenalty: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                          />
                        </div>
                      </div>

                      <div>
                        <label className="tv-field-label">ZONE LOCATION LABEL</label>
                        <input
                          className="tv-input"
                          value={draftStation.zoneLabel ?? ''}
                          onChange={(e) => setDraftStation({ ...draftStation, zoneLabel: e.target.value })}
                        />
                      </div>

                      <div>
                        <label className="tv-field-label">CLUE / RIDDLE TEXT</label>
                        <textarea
                          className="tv-input"
                          rows={3}
                          value={draftStation.riddle ?? ''}
                          onChange={(e) => setDraftStation({ ...draftStation, riddle: e.target.value })}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
                        <div>
                          <label className="tv-field-label">HINT 1 (-25 PTS)</label>
                          <textarea
                            id={`edit-hint-1-${station.id}`}
                            className="tv-input"
                            rows={2}
                            value={draftStation.hints?.[0] ?? ''}
                            onChange={(e) =>
                              setDraftStation({
                                ...draftStation,
                                hints: [e.target.value, draftStation.hints?.[1] ?? ''],
                              })
                            }
                          />
                        </div>
                        <div>
                          <label className="tv-field-label">HINT 2 (-50 PTS)</label>
                          <textarea
                            id={`edit-hint-2-${station.id}`}
                            className="tv-input"
                            rows={2}
                            value={draftStation.hints?.[1] ?? ''}
                            onChange={(e) =>
                              setDraftStation({
                                ...draftStation,
                                hints: [draftStation.hints?.[0] ?? '', e.target.value],
                              })
                            }
                          />
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="tv-btn tv-btn-past tv-btn-sm"
                          onClick={() => {
                            onSaveStation(draftStation);
                            setEditingId(null);
                            setDraftStation(null);
                          }}
                        >
                          Save Live Changes ✓
                        </button>
                        <button
                          type="button"
                          className="tv-btn tv-btn-ghost tv-btn-sm"
                          onClick={() => {
                            setEditingId(null);
                            setDraftStation(null);
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                      <div>
                        <div className="font-pixel" style={{ fontSize: '0.6rem', color: 'var(--past-color)' }}>
                          {station.era.toUpperCase()} · {station.difficulty.toUpperCase()} ·{' '}
                          {station.decayPenalty <= 0
                            ? `${station.points} PTS (NO TIMER)`
                            : `${station.points}→${station.minPoints} PTS (-${station.decayPenalty}/${station.decayIntervalMinutes}m)`}
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '1.05rem', marginTop: 3 }}>{station.title}</div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                          {station.zoneLabel} · Answer/Code:{' '}
                          <strong className="font-mono" style={{ color: 'var(--future-color)' }}>
                            {station.passcode}
                          </strong>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {station.kind === 'campus_code' && (
                          <button
                            type="button"
                            className="tv-btn tv-btn-ghost tv-btn-sm"
                            onClick={() => handleCopyQrLink(station)}
                          >
                            <QrCodeIcon size={15} />
                            {copiedId === station.id ? 'QR Link Copied ✓' : 'Copy QR Link'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="tv-btn tv-btn-ghost tv-btn-sm"
                          onClick={() => {
                            setEditingId(station.id);
                            setDraftStation({
                              id: station.id,
                              title: station.title,
                              zoneLabel: station.zoneLabel,
                              riddle: station.riddle,
                              passcode: station.passcode,
                              points: station.points,
                              minPoints: station.minPoints,
                              decayIntervalMinutes: station.decayIntervalMinutes,
                              decayPenalty: station.decayPenalty,
                              hints: [station.hints[0], station.hints[1]],
                            });
                          }}
                        >
                          Edit Mission
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: SUPABASE MULTI-DEVICE CLOUD SETUP */}
        {activeTab === 'setup' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="feedback-banner success">
              Current Mode:{' '}
              <strong>
                {isSupabaseConfigured
                  ? 'Connected to Supabase Realtime Cloud!'
                  : 'Local Live Mode (ready out-of-the-box; add Supabase keys anytime for multi-phone cloud sync)'}
              </strong>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              To turn on real-time multi-device sync across every GUtech student&apos;s phone:
            </p>
            <ol style={{ paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
              <li>Create a free project on <strong>supabase.com</strong>.</li>
              <li>Open the Supabase SQL Editor and run the file <code className="font-mono">supabase/schema.sql</code> included in this repo.</li>
              <li>Copy your Project URL &amp; Anon Key into <code className="font-mono">.env</code> (or Vercel/Netlify Environment Variables) as <code className="font-mono">VITE_SUPABASE_URL</code> and <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>.</li>
              <li>Set <code className="font-mono">VITE_ADMIN_PIN</code> to your Debate Club organizer PIN and deploy!</li>
            </ol>
          </div>
        )}
      </div>
    </div>
  );
};
