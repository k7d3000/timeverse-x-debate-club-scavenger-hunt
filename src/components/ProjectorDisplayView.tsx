import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  EVENT_INFO,
  formatCountdownHMS,
  getMsUntilHuntLaunch,
  isHuntLiveNow,
} from '../data/huntConfig';
import type { HuntLaunchMode, ProjectorScreenState, StationConfig, TeamRecord } from '../types/hunt';
import { LeaderboardView } from './LeaderboardView';
import { EventShowcaseView } from './EventShowcaseView';
import { DebateClubIcon, TimeVerseLogo } from './Icons';
import { RegisterHypeView } from './RegisterHypeView';

interface ProjectorDisplayViewProps {
  teams: TeamRecord[];
  stations: StationConfig[];
  registrationOpen: boolean;
  huntLaunchMode: HuntLaunchMode;
  projectorState: ProjectorScreenState;
  isStandaloneWindow: boolean;
  onExit?: () => void;
  onRefresh: () => void;
}

export const PROJECTOR_LINK_CHANNEL = 'timeverse_projector_link_v1';

export const ProjectorDisplayView: React.FC<ProjectorDisplayViewProps> = ({
  teams,
  stations,
  registrationOpen,
  huntLaunchMode,
  projectorState,
  isStandaloneWindow,
  onExit,
  onRefresh,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [giantQrUrl, setGiantQrUrl] = useState('');
  const [signupHost, setSignupHost] = useState('');
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  // Broadcast live presence to the organizer's Admin Panel laptop window
  useEffect(() => {
    if (!isStandaloneWindow || typeof BroadcastChannel === 'undefined') return;
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(PROJECTOR_LINK_CHANNEL);
      const announceAlive = () => channel?.postMessage({ type: 'projector_alive', at: Date.now() });
      const handleMsg = (e: MessageEvent) => {
        if (e.data?.type === 'admin_ping') {
          announceAlive();
        }
      };
      channel.addEventListener('message', handleMsg);
      announceAlive();
      const beat = window.setInterval(announceAlive, 2500);
      const handleUnload = () => channel?.postMessage({ type: 'projector_closed', at: Date.now() });
      window.addEventListener('beforeunload', handleUnload);
      return () => {
        window.clearInterval(beat);
        window.removeEventListener('beforeunload', handleUnload);
        channel?.postMessage({ type: 'projector_closed', at: Date.now() });
        channel?.removeEventListener('message', handleMsg);
        channel?.close();
      };
    } catch {
      return undefined;
    }
  }, [isStandaloneWindow]);

  // Track browser fullscreen state
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Generate giant crisp QR code for the Scan-to-Join Poster scene
  useEffect(() => {
    const cleanOrigin =
      window.location.origin && window.location.origin !== 'null'
        ? `${window.location.origin}/`
        : 'https://timeverse-x-debate-club-scavenger-hunt.vercel.app/';
    setSignupHost(cleanOrigin.replace(/^https?:\/\//, '').replace(/\/$/, ''));

    QRCode.toDataURL(cleanOrigin, {
      width: 340,
      margin: 2,
      color: { dark: '#0b0a1c', light: '#ffffff' },
      errorCorrectionLevel: 'M',
    })
      .then((url) => setGiantQrUrl(url))
      .catch(() => {});
  }, []);

  const toggleBrowserFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore if browser blocks fullscreen
    }
  };

  const finisherCount = teams.filter((t) => t.completedAt !== null).length;
  const totalPlayers = teams.reduce((sum, t) => sum + Math.max(1, t.members?.length || 1), 0);
  const huntLive = isHuntLiveNow(huntLaunchMode, nowMs);
  const msUntilLaunch = getMsUntilHuntLaunch(nowMs);

  return (
    <div className="tv-app-shell projector-fullscreen-shell">
      <div className="tv-light-beams" aria-hidden="true" />

      {/* Optional Live Announcement Banner pushed from Admin Panel */}
      {projectorState.bannerText && (
        <div className="projector-announcement-bar" role="status" aria-live="polite">
          <span className="projector-announcement-dot" />
          <span className="font-display-slant" style={{ fontSize: 'clamp(1.1rem, 2.2vw, 1.55rem)', letterSpacing: '0.04em' }}>
            {projectorState.bannerText}
          </span>
        </div>
      )}

      <main className="projector-main">
        {projectorState.scene === 'leaderboard' && (
          <LeaderboardView
            teams={teams}
            activeTeamId={null}
            stations={stations}
            registrationOpen={registrationOpen}
            huntLaunchMode={huntLaunchMode}
            projectorMode
            showSignupQr
            onRefresh={onRefresh}
          />
        )}

        {projectorState.scene === 'hype_register' && (
          <RegisterHypeView
            teams={teams}
            totalStations={stations.length}
            registrationOpen={registrationOpen}
            huntLaunchMode={huntLaunchMode}
            onRefresh={onRefresh}
          />
        )}

        {projectorState.scene === 'qr_poster' && (
          <section className="projector-qr-poster">
            <svg className="lb-rings-svg" viewBox="0 0 900 420" fill="none" aria-hidden="true">
              <ellipse
                cx="450"
                cy="210"
                rx="420"
                ry="162"
                transform="rotate(-5 450 210)"
                stroke="rgba(92, 225, 230, 0.36)"
                strokeWidth="1.9"
                strokeDasharray="3 11"
                strokeLinecap="round"
                className="lb-ring-cw-slow"
              />
              <ellipse
                cx="450"
                cy="210"
                rx="345"
                ry="128"
                transform="rotate(6 450 210)"
                stroke="rgba(255, 126, 182, 0.38)"
                strokeWidth="1.8"
                strokeDasharray="3 9"
                strokeLinecap="round"
                className="lb-ring-ccw"
              />
              <ellipse
                cx="450"
                cy="210"
                rx="265"
                ry="92"
                transform="rotate(-3 450 210)"
                stroke="rgba(245, 197, 99, 0.4)"
                strokeWidth="1.6"
                strokeDasharray="2 8"
                strokeLinecap="round"
                className="lb-ring-cw-fast"
              />
            </svg>

            <span className="hero-ambient-star star-a" aria-hidden="true">✦</span>
            <span className="hero-ambient-star star-b" aria-hidden="true">✦</span>
            <span className="hero-ambient-star star-c" aria-hidden="true">✦</span>
            <span className="hero-ambient-star star-d" aria-hidden="true">✦</span>

            <div className="projector-qr-poster-grid">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'flex-start' }}>
                <div className="tv-debate-hero-crest">
                  <DebateClubIcon size={44} />
                  <div>
                    <div className="font-pixel" style={{ fontSize: '0.6rem', color: 'var(--past-color)' }}>
                      CREATED &amp; HOSTED BY
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '1.05rem', color: '#ffffff' }}>
                      GUtech Debate Club
                    </div>
                  </div>
                </div>

                <TimeVerseLogo width={340} animated whimsicalParticles />

                <h1 className="font-display-slant" style={{ fontSize: 'clamp(2.2rem, 4.4vw, 3.6rem)', lineHeight: 1.05 }}>
                  SCAN TO ENTER THE{' '}
                  <span style={{ color: 'var(--present-color)' }}>SCAVENGER HUNT</span>
                </h1>

                <p style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', maxWidth: 540 }}>
                  Form a squad of <strong style={{ color: '#ffffff' }}>1 to 4 players</strong> using
                  your 4-character join code. Conquer 12 missions across{' '}
                  <strong style={{ color: 'var(--past-color)' }}>PAST</strong>,{' '}
                  <strong style={{ color: 'var(--present-color)' }}>PRESENT</strong> &amp;{' '}
                  <strong style={{ color: 'var(--future-color)' }}>FUTURE</strong>!
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
                  <span
                    className="font-pixel"
                    style={{
                      fontSize: '0.68rem',
                      padding: '8px 14px',
                      borderRadius: 999,
                      background: registrationOpen ? 'rgba(74, 222, 128, 0.14)' : 'rgba(245, 197, 99, 0.14)',
                      border: `1px solid ${registrationOpen ? 'rgba(74, 222, 128, 0.5)' : 'rgba(245, 197, 99, 0.45)'}`,
                      color: registrationOpen ? '#4ade80' : 'var(--past-color)',
                    }}
                  >
                    {registrationOpen
                      ? huntLive
                        ? '● HUNT LIVE — SCAN TO PLAY'
                        : `● REGISTRATION OPEN · STARTS ${EVENT_INFO.huntLaunchLabel}`
                      : '● REGISTRATION CLOSED'}
                  </span>
                  {!huntLive && (
                    <span
                      className="font-mono"
                      style={{
                        fontSize: '1.35rem',
                        fontWeight: 700,
                        color: 'var(--past-color)',
                        padding: '4px 12px',
                        borderRadius: 10,
                        background: 'rgba(245, 197, 99, 0.12)',
                        border: '1px solid rgba(245, 197, 99, 0.4)',
                      }}
                    >
                      ⏱ {huntLaunchMode === 'locked' ? 'STANDBY' : formatCountdownHMS(msUntilLaunch)}
                    </span>
                  )}
                  <span className="font-mono" style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    <strong style={{ color: '#ffffff' }}>{teams.length}</strong>{' '}
                    {teams.length === 1 ? 'Squad' : 'Squads'} ({totalPlayers}{' '}
                    {totalPlayers === 1 ? 'Player' : 'Players'}) ·{' '}
                    <strong style={{ color: 'var(--past-color)' }}>{finisherCount}</strong> Finishers
                  </span>
                </div>
              </div>

              <div className="projector-giant-qr-box">
                <div className="font-pixel" style={{ fontSize: '0.68rem', color: 'var(--future-color)', letterSpacing: '0.18em' }}>
                  POINT CAMERA TO PLAY
                </div>
                <div className="qr-frame-plate" style={{ padding: 14 }}>
                  {giantQrUrl ? (
                    <img
                      src={giantQrUrl}
                      alt="Scan to join TIMEVERSE Scavenger Hunt"
                      style={{ width: 290, height: 290, display: 'block', borderRadius: 8 }}
                    />
                  ) : (
                    <div style={{ width: 290, height: 290, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0b0a1c' }}>
                      Generating QR...
                    </div>
                  )}
                </div>
                <div className="font-mono" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', wordBreak: 'break-all', textAlign: 'center' }}>
                  {signupHost}
                </div>
                <div className="font-pixel" style={{ fontSize: '0.58rem', color: 'var(--text-muted)' }}>
                  {EVENT_INFO.handle} · {EVENT_INFO.dateLabel}
                </div>
              </div>
            </div>
          </section>
        )}

        {projectorState.scene === 'eras' && (
          <EventShowcaseView onJumpToEra={() => {}} />
        )}
      </main>

      {/* Ultra-discreet corner dock (faded until hovered so audience only sees the stage) */}
      <div className="projector-corner-dock" aria-label="Projector screen controls">
        <button
          type="button"
          className="lb-side-util-btn"
          onClick={toggleBrowserFullscreen}
          title={isFullscreen ? 'Exit browser fullscreen' : 'Make fullscreen on projector'}
        >
          {isFullscreen ? '⤢ Windowed' : '⛶ Fullscreen'}
        </button>
        <button
          type="button"
          className="lb-side-util-btn"
          onClick={onRefresh}
          title="Refresh data"
        >
          ↻
        </button>
        {!isStandaloneWindow && onExit && (
          <button
            type="button"
            className="lb-side-util-btn"
            onClick={onExit}
            title="Exit projector view"
          >
            ✕ Exit
          </button>
        )}
      </div>
    </div>
  );
};
