import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import { DebateClubIcon, TimeVerseLogo } from './Icons';

interface SignupQrCardProps {
  compact?: boolean;
  variant?: 'card' | 'corner';
  projectorMode?: boolean;
}

export const SignupQrCard: React.FC<SignupQrCardProps> = ({
  compact = false,
  variant = 'card',
  projectorMode = false,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [largeQrDataUrl, setLargeQrDataUrl] = useState<string>('');
  const [signupUrl, setSignupUrl] = useState<string>('');
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const cleanOrigin =
      window.location.origin && window.location.origin !== 'null'
        ? `${window.location.origin}/`
        : 'https://timeverse-x-debate-club-scavenger-h.vercel.app/';
    setSignupUrl(cleanOrigin);

    QRCode.toDataURL(cleanOrigin, {
      width: compact ? 220 : 280,
      margin: 2,
      color: {
        dark: '#0b0a1c',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => {});

    QRCode.toDataURL(cleanOrigin, {
      width: 520,
      margin: 2,
      color: {
        dark: '#0b0a1c',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'H',
    })
      .then((url) => setLargeQrDataUrl(url))
      .catch(() => {});
  }, [compact]);

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded]);

  const displayHost = signupUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');

  const enlargedModal = expanded
    ? createPortal(
        <div
          className="qr-lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged Sign-Up QR Code"
          onClick={() => setExpanded(false)}
        >
          <div
            className="qr-lightbox-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              id="qr-lightbox-close-btn"
              className="qr-lightbox-close"
              onClick={() => setExpanded(false)}
              aria-label="Close enlarged QR code"
            >
              ✕ Close
            </button>

            <TimeVerseLogo width={210} animated whimsicalParticles />

            <div className="font-pixel" style={{ fontSize: '0.78rem', color: 'var(--future-color)', letterSpacing: '0.2em' }}>
              SCAN TO JOIN THE SCAVENGER HUNT
            </div>

            <div className="qr-lightbox-plate">
              {largeQrDataUrl || qrDataUrl ? (
                <img
                  src={largeQrDataUrl || qrDataUrl}
                  alt="Enlarged QR code to sign up for TIMEVERSE Scavenger Hunt"
                  className="qr-lightbox-img"
                />
              ) : (
                <div style={{ width: 340, height: 340, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0b0a1c' }}>
                  Generating QR...
                </div>
              )}
            </div>

            <div style={{ textAlign: 'center' }}>
              <div className="font-display-slant" style={{ fontSize: '1.55rem', color: '#ffffff' }}>
                FORM YOUR SQUAD (1–4 PLAYERS) &amp; PLAY LIVE!
              </div>
              <div className="font-mono" style={{ fontSize: '0.86rem', color: 'var(--future-color)', marginTop: 6 }}>
                {displayHost}
              </div>
            </div>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: 'var(--past-cream)', opacity: 0.9 }}>
              <DebateClubIcon size={24} />
              <span>A GUtech Debate Club Original · Click outside or press Esc to shrink</span>
            </div>
          </div>
        </div>,
        document.body
      )
    : null;

  if (variant === 'corner') {
    return (
      <>
        <button
          type="button"
          id="leaderboard-qr-corner-btn"
          className={`qr-corner-dock ${projectorMode ? 'is-projector' : ''}`}
          onClick={() => setExpanded(true)}
          title="Click to enlarge QR code for the crowd"
          aria-label="Scan QR code to join — click to enlarge"
        >
          <div className="qr-corner-plate">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="QR code to sign up for TIMEVERSE"
                className="qr-corner-img"
              />
            ) : (
              <div className="qr-corner-img" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0b0a1c', fontSize: '0.6rem' }}>
                QR...
              </div>
            )}
          </div>
          <div className="qr-corner-meta">
            <span className="font-pixel qr-corner-kicker">SCAN TO JOIN</span>
            <span className="qr-corner-hint">⤢ Click to enlarge</span>
          </div>
        </button>
        {enlargedModal}
      </>
    );
  }

  return (
    <>
      <aside
        className={`qr-signup-card ${compact ? 'compact' : ''} qr-clickable`}
        aria-label="Scan QR code to sign up — click to enlarge"
        role="button"
        tabIndex={0}
        onClick={() => setExpanded(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setExpanded(true);
          }
        }}
        title="Click to enlarge QR code"
      >
        <div className="qr-card-ring-deco" aria-hidden="true" />
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <div className="font-pixel" style={{ fontSize: '0.62rem', color: 'var(--future-color)', letterSpacing: '0.16em' }}>
            SCAN TO JOIN LIVE
          </div>

          <div className="qr-frame-plate">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="QR code to sign up for the TIMEVERSE Scavenger Hunt"
                className="qr-code-img"
              />
            ) : (
              <div style={{ width: 170, height: 170, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0b0a1c' }}>
                Generating QR...
              </div>
            )}
          </div>

          <span className="qr-corner-hint">⤢ Click QR to enlarge</span>

          <div style={{ textAlign: 'center' }}>
            <div className="font-display-slant" style={{ fontSize: compact ? '1.1rem' : '1.3rem', color: '#ffffff' }}>
              PLAY &amp; WATCH YOUR SQUAD CLIMB!
            </div>
            <div className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: 4, wordBreak: 'break-all' }}>
              {displayHost}
            </div>
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: '0.74rem', color: 'var(--past-cream)' }}>
            <DebateClubIcon size={20} />
            <span>GUtech Debate Club</span>
          </div>
        </div>
      </aside>
      {enlargedModal}
    </>
  );
};
