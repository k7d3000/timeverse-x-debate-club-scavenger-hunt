import React from 'react';
import { ERAS, EVENT_INFO } from '../data/huntConfig';
import type { EraId } from '../types/hunt';
import { DebateClubIcon } from './Icons';

interface EventShowcaseViewProps {
  onJumpToEra: (era: EraId) => void;
}

export const EventShowcaseView: React.FC<EventShowcaseViewProps> = ({ onJumpToEra }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Clean 3-Era Breakdown ONLY (Past · Present · Future — nothing extra after Future) */}
      <section className="tv-panel tv-panel-padded">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 14,
            marginBottom: 24,
          }}
        >
          <div>
            <div className="font-pixel" style={{ fontSize: '0.68rem', color: 'var(--past-color)' }}>
              THE IDEA · THREE ERAS AT GUTECH
            </div>
            <h2 className="font-display-slant" style={{ fontSize: 'clamp(1.9rem, 4vw, 2.9rem)', marginTop: 6 }}>
              EXPLORE EVERY ERA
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
              <div
                key={era.id}
                className={`gaming-era-col ${era.id}`}
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
              >
                <div>
                  <div className="font-pixel" style={{ fontSize: '0.62rem', color: accentColor }}>
                    {era.code} · 4 MISSIONS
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

        <div className="tv-poster-footer-bar">
          <span>{EVENT_INFO.handle}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--text-secondary)' }}>
            <DebateClubIcon size={20} />
            <span>{EVENT_INFO.debateCredit}</span>
          </span>
        </div>
      </section>
    </div>
  );
};
