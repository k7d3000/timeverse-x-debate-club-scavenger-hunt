import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import {
  EVENT_INFO,
  formatCountdownHMS,
  getMsUntilHuntLaunch,
  isHuntLiveNow,
} from '../data/huntConfig';
import type { HuntLaunchMode, TeamRecord } from '../types/hunt';
import { DebateClubIcon, SquadEmblemIcon, TimeVerseLogo } from './Icons';

interface RegisterHypeViewProps {
  teams: TeamRecord[];
  totalStations: number;
  registrationOpen: boolean;
  huntLaunchMode: HuntLaunchMode;
  standalone?: boolean;
  onRefresh?: () => void;
}

export const RegisterHypeView: React.FC<RegisterHypeViewProps> = ({
  teams,
  totalStations,
  registrationOpen,
  huntLaunchMode,
  standalone = false,
  onRefresh,
}) => {
  const [nowMs, setNowMs] = useState(Date.now());
  const [qrUrl, setQrUrl] = useState('');
  const [largeQrUrl, setLargeQrUrl] = useState('');
  const [signupHost, setSignupHost] = useState('');
  const [qrExpanded, setQrExpanded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tickerIdx, setTickerIdx] = useState(0);

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const cleanOrigin =
      window.location.origin && window.location.origin !== 'null'
        ? `${window.location.origin}/`
        : 'https://timeverse-x-debate-club-scavenger-h.vercel.app/';
    setSignupHost(cleanOrigin.replace(/^https?:\/\//, '').replace(/\/$/, ''));

    QRCode.toDataURL(cleanOrigin, {
      width: 340,
      margin: 2,
      color: { dark: '#0b0a1c', light: '#ffffff' },
      errorCorrectionLevel: 'H',
    })
      .then((u) => setQrUrl(u))
      .catch(() => {});

    QRCode.toDataURL(cleanOrigin, {
      width: 520,
      margin: 2,
      color: { dark: '#0b0a1c', light: '#ffffff' },
      errorCorrectionLevel: 'H',
    })
      .then((u) => setLargeQrUrl(u))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    if (!qrExpanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQrExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [qrExpanded]);

  // Sort newest registered squads first for the live hype join ticker
  const recentTeams = useMemo(
    () => [...teams].sort((a, b) => b.startedAt - a.startedAt).slice(0, 8),
    [teams]
  );

  useEffect(() => {
    if (recentTeams.length <= 1) return;
    const id = window.setInterval(() => {
      setTickerIdx((i) => (i + 1) % recentTeams.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [recentTeams.length]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore if blocked
    }
  };

  const huntLive = isHuntLiveNow(huntLaunchMode, nowMs);
  const msUntilLaunch = getMsUntilHuntLaunch(nowMs);
  const totalPlayers = teams.reduce((sum, t) => sum + Math.max(1, t.members?.length || 1), 0);
  const spotlightTeam = recentTeams.length > 0 ? recentTeams[tickerIdx % recentTeams.length] : null;

  const content = (
    <section className={`hype-stage ${standalone ? 'is-standalone' : 'is-embedded'}`} aria-label="TIMEVERSE Pre-Launch Registration Screen">
      {/* Animated Cosmic Backdrop: 3 Rotating Orbital Rings + Shooting Stars + Floating Orbs */}
      <div className="hype-ambient-backdrop" aria-hidden="true">
        <svg className="hype-rings-svg" viewBox="0 0 1200 720" fill="none">
          <ellipse
            cx="600"
            cy="360"
            rx="560"
            ry="240"
            transform="rotate(-7 600 360)"
            stroke="rgba(92, 225, 230, 0.28)"
            strokeWidth="2"
            strokeDasharray="4 14"
            strokeLinecap="round"
            className="lb-ring-cw-slow"
          />
          <ellipse
            cx="600"
            cy="360"
            rx="460"
            ry="190"
            transform="rotate(8 600 360)"
            stroke="rgba(255, 126, 182, 0.3)"
            strokeWidth="1.8"
            strokeDasharray="3 11"
            strokeLinecap="round"
            className="lb-ring-ccw"
          />
          <ellipse
            cx="600"
            cy="360"
            rx="340"
            ry="136"
            transform="rotate(-4 600 360)"
            stroke="rgba(245, 197, 99, 0.32)"
            strokeWidth="1.6"
            strokeDasharray="2 9"
            strokeLinecap="round"
            className="lb-ring-cw-fast"
          />
        </svg>

        <span className="hype-shooting-star shoot-1" />
        <span className="hype-shooting-star shoot-2" />
        <span className="hype-shooting-star shoot-3" />

        <span className="hype-sparkle sp-1">✦</span>
        <span className="hype-sparkle sp-2">✦</span>
        <span className="hype-sparkle sp-3">✦</span>
        <span className="hype-sparkle sp-4">✦</span>
        <span className="hype-sparkle sp-5">✦</span>
        <span className="hype-sparkle sp-6">✦</span>
      </div>

      {/* Main 2-Column Unscrollable Attract Grid */}
      <div className="hype-main-grid">
        {/* LEFT COLUMN: Glowing Logo + Hype Headline + Giant Launch Countdown + 3 Simple Info Cards */}
        <div className="hype-left-col">
          {/* Top Brand Strip */}
          <div className="hype-brand-row">
            <div className="tv-debate-hero-crest" style={{ padding: '7px 14px 7px 9px' }}>
              <DebateClubIcon size={40} />
              <div>
                <div className="font-pixel" style={{ fontSize: '0.54rem', color: 'var(--past-color)', letterSpacing: '0.1em' }}>
                  A GUTECH DEBATE CLUB ORIGINAL
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#ffffff' }}>
                  {EVENT_INFO.venue} · {EVENT_INFO.dateLabel} · FREE TO PLAY
                </div>
              </div>
            </div>

            <div className="hype-era-chips" aria-label="Three Eras">
              <span className="hype-era-chip past">📼 PAST</span>
              <span className="hype-era-chip present">🏎️ PRESENT</span>
              <span className="hype-era-chip future">🤖 FUTURE</span>
            </div>
          </div>

          {/* Centerpiece Glowing TIMEVERSE Logo + Headline */}
          <div className="hype-hero-lockup">
            <div className="hype-logo-float">
              <TimeVerseLogo width={258} animated whimsicalParticles />
            </div>
            <div className="hype-headline-block">
              <div className="font-pixel hype-kicker">
                LIVE CAMPUS SCAVENGER HUNT
              </div>
              <h1 className="font-display-slant hype-title">
                RACE ACROSS <span className="hype-title-accent">TIME</span>.<br />
                WIN THE <span style={{ color: 'var(--past-color)' }}>PRIZES</span>.
              </h1>
            </div>
          </div>

          {/* MASSIVE GLOWING LAUNCH COUNTDOWN CARD */}
          <div className="hype-countdown-card" aria-live="polite">
            <div className="hype-countdown-left">
              <div className="hype-status-row">
                <span className={`hype-open-pill ${registrationOpen ? 'is-open' : 'is-closed'}`}>
                  <span className="sync-dot" />
                  {registrationOpen
                    ? huntLive
                      ? 'HUNT IS LIVE NOW!'
                      : 'REGISTRATION OPEN NOW'
                    : 'REGISTRATION CLOSED'}
                </span>
                <span className="hype-live-tally font-mono">
                  <strong>{teams.length}</strong> {teams.length === 1 ? 'Squad' : 'Squads'} ·{' '}
                  <strong>{totalPlayers}</strong> {totalPlayers === 1 ? 'Player' : 'Players'} Ready
                </span>
              </div>
              <p className="hype-countdown-sub">
                {huntLive ? (
                  <>
                    All <strong style={{ color: '#ffffff' }}>{totalStations} missions</strong> are unlocked right now — scan the QR to jump in!
                  </>
                ) : (
                  <>
                    Register your squad now &amp; lock your spot — game launches at{' '}
                    <strong style={{ color: 'var(--past-color)' }}>{EVENT_INFO.huntLaunchLabel}</strong>!
                  </>
                )}
              </p>
            </div>

            <div className="hype-clock-box">
              <span className="font-pixel" style={{ fontSize: '0.52rem', color: 'var(--future-color)', letterSpacing: '0.14em' }}>
                {huntLive ? 'GAME STATUS' : 'LAUNCHES IN'}
              </span>
              <span className="hype-clock-digits font-mono">
                {huntLive
                  ? 'LIVE!'
                  : huntLaunchMode === 'locked'
                    ? 'STANDBY'
                    : formatCountdownHMS(msUntilLaunch)}
              </span>
            </div>
          </div>

          {/* 3 Simple, Quick-to-Read Animated Info Cards */}
          <div className="hype-info-cards">
            <div className="hype-info-card card-1">
              <div className="hype-info-badge" style={{ color: 'var(--future-color)', borderColor: 'rgba(92,225,230,0.45)' }}>
                01
              </div>
              <div>
                <h3 className="hype-info-title">Team Up (1–4 Players)</h3>
                <p className="hype-info-text">
                  Create a squad or enter a friend&apos;s <strong>4-letter Join Code</strong> — progress syncs live on every phone!
                </p>
              </div>
            </div>

            <div className="hype-info-card card-2">
              <div className="hype-info-badge" style={{ color: 'var(--present-color)', borderColor: 'rgba(255,126,182,0.45)' }}>
                02
              </div>
              <div>
                <h3 className="hype-info-title">{totalStations} Missions · 3 Eras</h3>
                <p className="hype-info-text">
                  Hunt hidden cutouts across campus, tune retro radios, beat buzzers &amp; crack cyber ciphers!
                </p>
              </div>
            </div>

            <div className="hype-info-card card-3">
              <div className="hype-info-badge" style={{ color: 'var(--past-color)', borderColor: 'rgba(245,197,99,0.45)' }}>
                03
              </div>
              <div>
                <h3 className="hype-info-title">Fastest = Top Prizes</h3>
                <p className="hype-info-text">
                  Faster answers earn higher points! Climb the live podium &amp; claim rewards at the <strong>Debate Club Booth</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Animated Glowing QR Portal + Live Joined Ticker */}
        <div className="hype-right-col">
          <button
            type="button"
            id="hype-qr-portal-btn"
            className="hype-qr-portal-card"
            onClick={() => setQrExpanded(true)}
            title="Click to enlarge QR code fullscreen"
          >
            <div className="hype-qr-pulse-ring ring-a" aria-hidden="true" />
            <div className="hype-qr-pulse-ring ring-b" aria-hidden="true" />

            <div className="font-pixel hype-qr-kicker">
              ⚡ SCAN TO REGISTER ⚡
            </div>

            <div className="hype-qr-plate">
              {qrUrl ? (
                <img
                  src={qrUrl}
                  alt="Scan QR code to register for TIMEVERSE Scavenger Hunt"
                  className="hype-qr-img"
                />
              ) : (
                <div className="hype-qr-img" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0b0a1c' }}>
                  Generating QR...
                </div>
              )}
              <div className="hype-qr-scanline" aria-hidden="true" />
            </div>

            <div className="hype-qr-cta">
              <div className="font-display-slant" style={{ fontSize: '1.35rem', color: '#ffffff', lineHeight: 1.1 }}>
                POINT YOUR CAMERA HERE!
              </div>
              <div className="font-mono" style={{ fontSize: '0.78rem', color: 'var(--future-color)', marginTop: 4, wordBreak: 'break-all' }}>
                {signupHost}
              </div>
              <div className="font-mono" style={{ fontSize: '0.68rem', color: 'var(--past-cream)', marginTop: 6, opacity: 0.85 }}>
                ⤢ Click QR to enlarge
              </div>
            </div>
          </button>

          {/* Live "Just Registered" Ticker */}
          <div className="hype-joined-ticker" aria-live="polite">
            <span className="hype-ticker-dot" />
            {spotlightTeam ? (
              <div key={spotlightTeam.id} className="hype-ticker-item">
                <span style={{ color: 'var(--past-color)', display: 'inline-flex', alignItems: 'center' }}>
                  <SquadEmblemIcon emblem={spotlightTeam.emblem} size={18} />
                </span>
                <span className="hype-ticker-text">
                  <strong>{spotlightTeam.name}</strong> ({Math.max(1, spotlightTeam.members?.length || 1)}/4) is locked in!
                </span>
              </div>
            ) : (
              <span className="hype-ticker-text">
                Be the <strong>#1 squad</strong> to register on the big screen!
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Enlarged Fullscreen QR Lightbox */}
      {qrExpanded &&
        createPortal(
          <div
            className="qr-lightbox-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Enlarged Registration QR Code"
            onClick={() => setQrExpanded(false)}
          >
            <div className="qr-lightbox-modal" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                id="hype-qr-close-btn"
                className="qr-lightbox-close"
                onClick={() => setQrExpanded(false)}
              >
                ✕ Close
              </button>
              <TimeVerseLogo width={210} animated whimsicalParticles />
              <div className="font-pixel" style={{ fontSize: '0.78rem', color: 'var(--future-color)', letterSpacing: '0.2em' }}>
                SCAN TO REGISTER YOUR SQUAD
              </div>
              <div className="qr-lightbox-plate">
                <img
                  src={largeQrUrl || qrUrl}
                  alt="Enlarged TIMEVERSE Registration QR Code"
                  className="qr-lightbox-img"
                />
              </div>
              <div className="font-mono" style={{ fontSize: '0.88rem', color: 'var(--future-color)' }}>
                {signupHost}
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );

  if (!standalone) {
    return content;
  }

  return (
    <div className="tv-app-shell projector-fullscreen-shell">
      <div className="tv-light-beams" aria-hidden="true" />
      <main className="projector-main">{content}</main>

      {/* Discreet bottom-right fullscreen & refresh dock */}
      <div className="projector-corner-dock" aria-label="Display controls">
        <button
          type="button"
          className="lb-side-util-btn"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen display'}
        >
          {isFullscreen ? '⤢ Windowed' : '⛶ Fullscreen'}
        </button>
        {onRefresh && (
          <button
            type="button"
            className="lb-side-util-btn"
            onClick={onRefresh}
            title="Refresh squad count"
          >
            ↻
          </button>
        )}
      </div>
    </div>
  );
};
