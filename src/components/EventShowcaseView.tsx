import React from 'react';
import { ERAS, EVENT_INFO, SNOONU_TICKET_STEPS } from '../data/huntConfig';
import type { EraId } from '../types/hunt';
import { DebateClubIcon, SquadUpLockup, TimeVerseLogo } from './Icons';

interface EventShowcaseViewProps {
  onJumpToEra: (era: EraId) => void;
}

export const EventShowcaseView: React.FC<EventShowcaseViewProps> = ({ onJumpToEra }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* Poster-Faithful 3-Era Breakdown (Posters 7, 8, 9) */}
      <section className="tv-panel tv-panel-padded">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 14, marginBottom: 22 }}>
          <div>
            <div className="font-pixel" style={{ fontSize: '0.68rem', color: 'var(--past-color)' }}>
              THE IDEA · THREE ERAS AT GUTECH
            </div>
            <h2 className="font-display-slant" style={{ fontSize: 'clamp(1.9rem, 4vw, 2.9rem)', marginTop: 6 }}>
              EXPLORE EVERY ZONE
            </h2>
          </div>
          <span className="tv-gold-pill">{EVENT_INFO.eligibility}</span>
        </div>

        <div className="showcase-grid-3">
          {ERAS.map((era) => {
            const titleClass =
              era.id === 'past'
                ? 'era-title-past'
                : era.id === 'present'
                  ? 'era-title-present'
                  : 'era-title-future';
            const accentColor =
              era.id === 'past'
                ? 'var(--past-color)'
                : era.id === 'present'
                  ? 'var(--present-color)'
                  : 'var(--future-color)';

            return (
              <div key={era.id} className={`gaming-era-col ${era.id}`} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div className="font-pixel" style={{ fontSize: '0.62rem', color: accentColor }}>
                    {era.code}
                  </div>
                  <div className={titleClass} style={{ fontSize: '2.1rem', marginTop: 6 }}>
                    {era.label}
                  </div>
                  <div className="font-display-slant" style={{ fontSize: '1.15rem', marginTop: 4, marginBottom: 14 }}>
                    {era.tagline}
                  </div>

                  <ul className="poster-diamond-list">
                    {era.activities.map((act) => (
                      <li key={act}>
                        <span className={`diamond-marker ${era.id}`} />
                        <span>{act}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  className={`tv-btn tv-btn-${era.id} tv-btn-sm`}
                  style={{ width: '100%', marginTop: 18 }}
                  onClick={() => onJumpToEra(era.id)}
                >
                  Hunt in {era.label} Zone ►
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* SQUAD UP GAMING: PLAY THROUGH TIME (Poster 10 Exact Homage) */}
      <section className="tv-panel tv-panel-padded">
        <div className="font-pixel" style={{ fontSize: '0.68rem', color: 'var(--present-color)' }}>
          SQUAD UP GAMING
        </div>
        <h2 className="font-display-slant" style={{ fontSize: 'clamp(2rem, 4.5vw, 3.2rem)', marginTop: 6, marginBottom: 20 }}>
          PLAY THROUGH <span style={{ color: 'var(--present-color)' }}>TIME.</span>
        </h2>

        <div className="showcase-grid-3">
          {ERAS.map((era) => {
            const color =
              era.id === 'past'
                ? 'var(--past-color)'
                : era.id === 'present'
                  ? 'var(--present-color)'
                  : 'var(--future-color)';

            return (
              <div key={era.id} className={`gaming-era-col ${era.id}`}>
                <div className="font-display-slant" style={{ fontSize: '1.6rem', color }}>
                  {era.label}
                </div>

                <div className="gaming-sublabel">PLAY</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600 }}>
                  {era.gamingPlay.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </div>

                <div className="gaming-sublabel">TOURNAMENT</div>
                <div style={{ fontWeight: 700, color }}>{era.gamingTournament}</div>

                {era.gamingMcGame && (
                  <>
                    <div className="gaming-sublabel">MC GAME</div>
                    <div style={{ fontWeight: 700, color }}>{era.gamingMcGame}</div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 22, flexWrap: 'wrap' }}>
          <span className="font-pixel" style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>
            FORMAT
          </span>
          <span
            style={{
              padding: '7px 20px',
              borderRadius: 'var(--radius-pill)',
              background: 'var(--pill-gradient)',
              color: '#0b0a1c',
              fontWeight: 800,
              fontSize: '0.92rem',
              letterSpacing: '0.06em',
            }}
          >
            1v1 · 2v2 · 4v4
          </span>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginLeft: 'auto' }}>
            FOOD &amp; DRINKS · RESTAURANTS, CAFÉS &amp; STALLS
          </span>
        </div>

        <div className="tv-poster-footer-bar">
          <span>{EVENT_INFO.handle}</span>
          <span className="right-tag">SEE YOU IN TIME</span>
        </div>
      </section>

      {/* Tickets & Event Info + Official Sponsors Board (Posters 11 & 12) */}
      <section className="tv-panel tv-panel-padded">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24, marginBottom: 28, alignItems: 'center' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 14, flexWrap: 'wrap' }}>
              <TimeVerseLogo width={168} animated />
              <div className="tv-brand-divider" style={{ display: 'block' }} />
              <SquadUpLockup />
            </div>

            <div className="font-display-slant" style={{ fontSize: 'clamp(2rem, 4vw, 2.8rem)' }}>
              WED <span style={{ color: 'var(--present-color)' }}>16 DEC</span>
            </div>
            <div className="font-pixel" style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: 6 }}>
              {EVENT_INFO.timeRange} · {EVENT_INFO.venue.toUpperCase()}
            </div>
            <div className="font-pixel" style={{ fontSize: '0.62rem', color: 'var(--past-color)', marginTop: 8 }}>
              FOR {EVENT_INFO.eligibility}
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                marginTop: 16,
                padding: '10px 18px',
                borderRadius: 'var(--radius-pill)',
                background: '#ffffff',
                color: '#161524',
                fontWeight: 700,
                fontSize: '0.86rem',
              }}
            >
              <span className="font-pixel" style={{ fontSize: '0.6rem', color: '#45435c' }}>
                TICKETS ON THE
              </span>
              <span
                style={{
                  background: '#d91f26',
                  color: '#ffffff',
                  padding: '2px 8px',
                  borderRadius: 6,
                  fontWeight: 800,
                }}
              >
                S snoonu
              </span>
              <span className="font-pixel" style={{ fontSize: '0.6rem', color: '#45435c' }}>
                APP · {EVENT_INFO.ticketPrice}
              </span>
            </div>
          </div>

          {/* 6-step Snoonu guide from Poster 12 */}
          <div
            style={{
              padding: 20,
              borderRadius: 'var(--radius-md)',
              background: 'rgba(255,255,255,0.035)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div className="font-pixel" style={{ fontSize: '0.64rem', color: 'var(--past-color)', marginBottom: 12 }}>
              HOW TO GRAB YOUR TICKET
            </div>
            <ol style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 9 }}>
              {SNOONU_TICKET_STEPS.map((step, i) => (
                <li key={step} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.88rem' }}>
                  <span
                    className="font-mono"
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 6,
                      background: 'rgba(255,126,182,0.16)',
                      color: 'var(--present-bright)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: '0.75rem',
                      flexShrink: 0,
                    }}
                  >
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Clean White Sponsors Board matching Poster 11 */}
        <div className="sponsors-board" aria-label="TimeVerse Event Sponsors">
          <div className="sponsor-tier-row">
            <div className="sponsor-tier-label">
              TITLE
              <br />
              SPONSOR
            </div>
            <div className="sponsor-logos-wrap">
              <SquadUpLockup darkText scale={1.15} />
            </div>
          </div>

          <div className="sponsor-tier-row">
            <div className="sponsor-tier-label">
              OUR
              <br />
              SPONSORS
            </div>
            <div className="sponsor-logos-wrap">
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 800, color: '#2b2533', fontSize: '1.05rem' }}>
                <span style={{ color: '#c8102e', fontSize: '1.25rem' }}>◢</span>
                <span>bank muscat</span>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 800, color: '#1a3c78', fontSize: '1.05rem' }}>
                <span style={{ border: '2px solid #1a3c78', padding: '1px 6px', borderRadius: 4, fontSize: '0.88rem' }}>
                  T
                </span>
                <span>Towell Group</span>
              </div>
              <div style={{ fontWeight: 800, fontSize: '1.15rem', letterSpacing: '0.06em' }}>
                <span style={{ color: '#00a9b7' }}>AWA</span>
                <span style={{ color: '#a61c7c' }}>SR</span>
              </div>
            </div>
          </div>

          <div className="sponsor-tier-row">
            <div className="sponsor-tier-label">
              IN-KIND
              <br />
              SPONSORS
            </div>
            <div className="sponsor-logos-wrap">
              <div style={{ lineHeight: 0.95, textAlign: 'center' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.35rem', color: '#202028', fontStyle: 'italic' }}>
                  MDK
                </div>
                <div style={{ fontSize: '0.58rem', letterSpacing: '0.24em', fontWeight: 700, color: '#4f4f5c' }}>
                  RACING
                </div>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 800, fontSize: '1.15rem', color: '#d91f26' }}>
                <span style={{ background: '#d91f26', color: '#ffffff', width: 26, height: 26, borderRadius: 6, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.95rem' }}>
                  S
                </span>
                <span>snoonu</span>
              </div>
            </div>
          </div>
        </div>

        {/* Subtle Debate Club Original Credit */}
        <div
          style={{
            marginTop: 22,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            color: 'var(--text-secondary)',
            fontSize: '0.86rem',
          }}
        >
          <DebateClubIcon size={18} />
          <span>
            Interactive Scavenger Hunt Experience ·{' '}
            <strong style={{ color: 'var(--text-primary)' }}>{EVENT_INFO.debateCredit}</strong>
          </span>
        </div>
      </section>
    </div>
  );
};
