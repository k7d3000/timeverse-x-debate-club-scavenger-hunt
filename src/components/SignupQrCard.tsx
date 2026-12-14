import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { DebateClubIcon } from './Icons';

interface SignupQrCardProps {
  compact?: boolean;
}

export const SignupQrCard: React.FC<SignupQrCardProps> = ({ compact = false }) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [signupUrl, setSignupUrl] = useState<string>('');

  useEffect(() => {
    const cleanOrigin =
      window.location.origin && window.location.origin !== 'null'
        ? `${window.location.origin}/`
        : 'https://timeverse-x-debate-club-scavenger-hunt.vercel.app/';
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
  }, [compact]);

  const displayHost = signupUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');

  return (
    <aside className={`qr-signup-card ${compact ? 'compact' : ''}`} aria-label="Scan QR code to sign up">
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
  );
};
