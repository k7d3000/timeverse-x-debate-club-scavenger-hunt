import React, { useEffect, useState } from 'react';
import { ERAS, EVENT_INFO, SQUAD_EMBLEMS } from '../data/huntConfig';
import { isAdminSquadName } from '../lib/supabaseStore';
import type { DeviceLockRecord, EraId, SquadEmblemId, TeamRecord } from '../types/hunt';
import {
  CassetteIcon,
  CyberCubeIcon,
  DebateClubIcon,
  GamepadIcon,
  HeadphonesIcon,
  SquadEmblemIcon,
  SquadUpLockup,
  TimeVerseLogo,
  VinylIcon,
  VRHeadsetIcon,
} from './Icons';

interface HeroLandingProps {
  activeTeam: TeamRecord | null;
  totalStations: number;
  registrationOpen: boolean;
  deviceLock: DeviceLockRecord | null;
  onStartSquad: (name: string, memberTag: string, emblem: SquadEmblemId) => void;
  onResumeHunt: (era?: EraId) => void;
  onExploreShowcase: () => void;
  onOpenHowToPlay: () => void;
}

function getCountdownLabel() {
  const now = Date.now();
  const start = new Date(EVENT_INFO.eventStartISO).getTime();
  const end = new Date(EVENT_INFO.eventEndISO).getTime();
  if (now >= start && now <= end) {
    return { status: 'LIVE NOW', detail: 'GUtech · Ends 9 PM' };
  }
  if (now > end) {
    return { status: 'REPLAY MODE', detail: 'GUtech Archive' };
  }
  const diff = Math.max(0, start - now);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  return {
    status: days > 0 ? `${days}D ${hours}H ${mins}M` : `${hours}H ${mins}M`,
    detail: 'UNTIL WED 16 DEC',
  };
}

export const HeroLanding: React.FC<HeroLandingProps> = ({
  activeTeam,
  totalStations,
  registrationOpen,
  deviceLock,
  onStartSquad,
  onResumeHunt,
  onExploreShowcase,
  onOpenHowToPlay,
}) => {
  const [teamName, setTeamName] = useState('');
  const [memberTag, setMemberTag] = useState('');
  const [emblem, setEmblem] = useState<SquadEmblemId>('debate');
  const [formError, setFormError] = useState('');
  const [countdown, setCountdown] = useState(getCountdownLabel);

  useEffect(() => {
    const t = window.setInterval(() => setCountdown(getCountdownLabel()), 30000);
    return () => window.clearInterval(t);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = teamName.trim();
    if (cleaned.length < 2) {
      setFormError('Enter a squad or player name (at least 2 characters).');
      return;
    }

    const isAdminBypass = isAdminSquadName(cleaned);

    if (!registrationOpen && !isAdminBypass) {
      setFormError(
        'Squad registration is currently closed — check back when TIMEVERSE goes live (Wed 16 Dec · 3:00 PM at GUtech)!'
      );
      return;
    }

    if (deviceLock && !isAdminBypass) {
      setFormError(
        `This device has already been used for the scavenger hunt (${deviceLock.teamName}). Only one entry per device is allowed.`
      );
      return;
    }

    setFormError('');
    onStartSquad(cleaned, memberTag.trim(), emblem);
  };

  return (
    <section className="hero-shell">
      {/* Proud Top Debate Club Attribution Strip */}
      <div className="debate-club-hero-banner">
        <DebateClubIcon size={44} className="debate-hero-logo" />
        <div className="debate-hero-copy">
          <div className="font-pixel" style={{ fontSize: '0.62rem', color: 'var(--past-color)' }}>
            CREATED &amp; HOSTED BY
          </div>
          <div style={{ fontWeight: 700, fontSize: '1.02rem', color: '#ffffff' }}>
            GUtech Debate Club{' '}
            <span style={{ color: 'var(--present-bright)', fontWeight: 500 }}>
              · Official TIMEVERSE Scavenger Hunt
            </span>
          </div>
        </div>
        <span className="debate-hero-pill font-pixel">12 MISSIONS · 3 ERAS</span>
      </div>

      {/* Main Poster Hero Card (Poster 1, 4, 5 & 6 inspiration) */}
      <div className="hero-banner-card">
        <div className="hero-top-meta">
          <div className="hero-eyebrow">
            {EVENT_INFO.venue.toUpperCase()} PRESENTS · {EVENT_INFO.fullDateLabel} · {EVENT_INFO.timeRange}
          </div>
          <div className="hero-countdown-chip" aria-live="polite">
            <strong>{countdown.status}</strong>
            <span style={{ opacity: 0.72 }}>{countdown.detail}</span>
          </div>
        </div>

        {/* Centerpiece Animated TIMEVERSE Logo Stage (Poster 5 Homage) */}
        <div className="hero-logo-stage" aria-label="TIMEVERSE Powered by Squad Up">
          {/* Original clean tilted white dotted ellipse — smoothly rotating clockwise in place */}
          <svg className="hero-stage-orbit" viewBox="0 0 760 210" fill="none" aria-hidden="true">
            <ellipse
              cx="380"
              cy="108"
              rx="340"
              ry="72"
              transform="rotate(-7 380 108)"
              stroke="rgba(255,255,255,0.34)"
              strokeWidth="1.6"
              strokeDasharray="3 9"
              strokeLinecap="round"
              className="hero-dotted-orbit-cw"
            />
          </svg>

          {/* Subtle glowing ambient 4-point sparkles */}
          <span className="hero-ambient-star star-a" aria-hidden="true">✦</span>
          <span className="hero-ambient-star star-b" aria-hidden="true">✦</span>
          <span className="hero-ambient-star star-c" aria-hidden="true">✦</span>
          <span className="hero-ambient-star star-d" aria-hidden="true">✦</span>

          <div className="hero-logo-lockup">
            <div className="hero-logo-float">
              <TimeVerseLogo width={290} animated />
            </div>
            <div className="hero-logo-divider" aria-hidden="true" />
            <div className="hero-squadup-wrap">
              <SquadUpLockup scale={1.2} />
              <div className="hero-stage-journey">A JOURNEY THROUGH TIME</div>
            </div>
          </div>
        </div>

        <div className="hero-split-grid">
          <div>
            <h1 className="font-display-slant hero-headline">
              {EVENT_INFO.headlineTop}
              <span className="pink-line">{EVENT_INFO.headlineBottom}</span>
            </h1>

            <p className="hero-lead">
              A point-based journey through time — from the <span className="kw-past">past</span>,
              through the <span className="kw-present">present</span>, into the{' '}
              <span className="kw-future">future</span>. Conquer 12 missions across Standard, Hard,
              and Nightmare tiers — the faster you solve each puzzle, the higher your score!
            </p>

            <div className="hero-eligibility-row">
              <span className="tv-gold-pill">{EVENT_INFO.eligibility}</span>
              <span className="tv-debate-signature">
                <DebateClubIcon size={22} />
                <span>
                  A <strong>GUtech Debate Club</strong> Original
                </span>
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button
                type="button"
                id="hero-how-to-play-btn"
                className="tv-btn tv-btn-future tv-btn-sm"
                onClick={onOpenHowToPlay}
              >
                ? How to Play &amp; Points
              </button>
              <button
                type="button"
                id="hero-explore-zones-btn"
                className="tv-btn tv-btn-ghost tv-btn-sm"
                onClick={onExploreShowcase}
              >
                Explore TimeVerse Eras →
              </button>
            </div>
          </div>

          {/* Right Column: Squad Registration or Active Run Card */}
          <div className="squad-launch-card">
            {activeTeam ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="squad-launch-header" style={{ marginBottom: 4 }}>
                  <div>
                    <div className="font-pixel" style={{ fontSize: '0.62rem', color: 'var(--present-color)' }}>
                      ACTIVE MISSION IN PROGRESS
                    </div>
                    <h2 className="squad-launch-title" style={{ marginTop: 4 }}>
                      {activeTeam.name}
                    </h2>
                  </div>
                  <div className="hud-avatar">
                    <SquadEmblemIcon emblem={activeTeam.emblem} size={24} />
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 10,
                    padding: 12,
                    borderRadius: 10,
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div>
                    <div className="hud-stat-label">MISSIONS</div>
                    <div className="hud-stat-value">
                      {activeTeam.completedStations.length} / {totalStations}
                    </div>
                  </div>
                  <div>
                    <div className="hud-stat-label">SCORE</div>
                    <div className="hud-stat-value" style={{ color: 'var(--past-color)' }}>
                      {activeTeam.score} PTS
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  id="resume-hunt-btn"
                  className="tv-btn tv-btn-primary"
                  onClick={() => onResumeHunt()}
                >
                  {activeTeam.completedAt ? 'View Victory Pass ★' : 'Resume Scavenger Hunt ►'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="squad-launch-header">
                  <div>
                    <div className="font-pixel" style={{ fontSize: '0.62rem', color: 'var(--future-color)' }}>
                      SCAVENGER PASSPORT · 1 ENTRY / DEVICE
                    </div>
                    <h2 className="squad-launch-title" style={{ marginTop: 3 }}>
                      Register Your Squad
                    </h2>
                  </div>
                  <span
                    className="font-pixel"
                    style={{ fontSize: '0.6rem', color: 'var(--past-color)', whiteSpace: 'nowrap', flexShrink: 0 }}
                  >
                    {totalStations} MISSIONS
                  </span>
                </div>

                {deviceLock && (
                  <div className="feedback-banner error" style={{ marginBottom: 14 }}>
                    This device has already registered a squad ({deviceLock.teamName}). Only one entry per device is permitted.
                  </div>
                )}

                <div className="tv-field-group">
                  <label htmlFor="squad-name-input" className="tv-field-label">
                    SQUAD OR PLAYER NAME
                  </label>
                  <input
                    id="squad-name-input"
                    type="text"
                    className="tv-input"
                    placeholder="e.g., Chrono Orators"
                    maxLength={28}
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                  />
                </div>

                <div className="tv-field-group">
                  <label htmlFor="squad-handle-input" className="tv-field-label">
                    GUTECH ID OR INSTAGRAM (OPTIONAL)
                  </label>
                  <input
                    id="squad-handle-input"
                    type="text"
                    className="tv-input"
                    placeholder="e.g., @yourhandle or GU-2401"
                    maxLength={28}
                    value={memberTag}
                    onChange={(e) => setMemberTag(e.target.value)}
                  />
                </div>

                <div className="tv-field-group">
                  <span className="tv-field-label">CHOOSE SQUAD EMBLEM</span>
                  <div className="emblem-picker-grid" role="radiogroup" aria-label="Squad emblem">
                    {SQUAD_EMBLEMS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`emblem-option ${emblem === item.id ? 'selected' : ''}`}
                        onClick={() => setEmblem(item.id)}
                        title={item.label}
                        aria-label={item.label}
                        aria-checked={emblem === item.id}
                        role="radio"
                      >
                        <SquadEmblemIcon emblem={item.id} size={22} />
                      </button>
                    ))}
                  </div>
                </div>

                {formError && (
                  <div className="feedback-banner error" style={{ marginBottom: 12 }}>
                    {formError}
                  </div>
                )}

                <button type="submit" id="launch-hunt-btn" className="tv-btn tv-btn-primary" style={{ width: '100%' }}>
                  LAUNCH THE HUNT ►
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="tv-poster-footer-bar">
          <span>{EVENT_INFO.handle}</span>
          <span className="right-tag">SWIPE THROUGH TIME →</span>
        </div>
      </div>

      {/* 3-Era Interactive Triptych (Poster 1 & TimeVision+ Collection Homage) */}
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 14,
            padding: '0 4px',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <span className="font-pixel" style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
            TIMEVISION+ · THE SCAVENGER COLLECTION
          </span>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            4 tiered missions per era · Solve fast to maximize points!
          </span>
        </div>

        <div className="triptych-grid">
          {ERAS.map((era) => {
            const titleClass =
              era.id === 'past'
                ? 'era-title-past'
                : era.id === 'present'
                  ? 'era-title-present'
                  : 'era-title-future';

            return (
              <button
                key={era.id}
                type="button"
                id={`triptych-era-${era.id}`}
                className={`triptych-card ${era.id}`}
                onClick={() => {
                  if (activeTeam) {
                    onResumeHunt(era.id);
                  } else {
                    const input = document.getElementById('squad-name-input');
                    input?.focus();
                    input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }
                }}
                style={{ textAlign: 'left' }}
              >
                <div>
                  <div className="triptych-era-code">{era.code}</div>
                  <div className={`triptych-title ${titleClass}`}>{era.label}</div>
                  <div className="triptych-subtitle">{era.shortDesc}</div>
                  <p style={{ marginTop: 12, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    {era.id === 'past' &&
                      'Old-Style Baqala, Among Us live radio tuner, 16-bit cipher cartridge & the Lost Cassette Paradox.'}
                    {era.id === 'present' &&
                      'MDK Racing pit-lane, 3-round Time-Check + Debate Buzzer, tournament math & the Devil’s Advocate Vault.'}
                    {era.id === 'future' &&
                      'Robot Nexus, Chronos orbital override, Turing’s hex transmission & the Nightmare Singularity Axiom.'}
                  </p>
                </div>

                <div className="triptych-icons-row">
                  <div className="triptych-icon-pair">
                    {era.id === 'past' && (
                      <>
                        <CassetteIcon size={24} />
                        <VinylIcon size={22} />
                      </>
                    )}
                    {era.id === 'present' && (
                      <>
                        <GamepadIcon size={24} />
                        <HeadphonesIcon size={22} />
                      </>
                    )}
                    {era.id === 'future' && (
                      <>
                        <CyberCubeIcon size={23} />
                        <VRHeadsetIcon size={24} />
                      </>
                    )}
                  </div>
                  <span className="font-pixel" style={{ fontSize: '0.62rem', color: 'var(--text-secondary)' }}>
                    4 MISSIONS →
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
