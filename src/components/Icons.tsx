import React from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

/**
 * Custom vector recreation of the official TIMEVERSE emblem:
 * Pixel hourglass + intersecting white orbital rings + 4-point sparkles
 * + hollow slanted "TIME" + pink-to-gold gradient "VERSE".
 */
export const TimeVerseLogo: React.FC<{ width?: number; compact?: boolean }> = ({
  width = 165,
  compact = false,
}) => (
  <svg
    width={width}
    viewBox="0 0 260 116"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-label="TIMEVERSE Logo"
    style={{ display: 'block', height: 'auto', flexShrink: 0 }}
  >
    <defs>
      <linearGradient id="tvVerseGrad" x1="20" y1="68" x2="195" y2="68" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ff7eb6" />
        <stop offset="52%" stopColor="#f5a57a" />
        <stop offset="100%" stopColor="#f5dc63" />
      </linearGradient>
      <filter id="tvLogoGlow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="2.5" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>

    {/* Orbit Ellipse 1 */}
    <ellipse
      cx="126"
      cy="58"
      rx="92"
      ry="24"
      transform="rotate(-14 126 58)"
      stroke="#FFFFFF"
      strokeWidth="3.2"
      strokeOpacity="0.92"
    />
    {/* Orbit Ellipse 2 */}
    <ellipse
      cx="116"
      cy="60"
      rx="72"
      ry="22"
      transform="rotate(34 116 60)"
      stroke="#FFFFFF"
      strokeWidth="2.8"
      strokeOpacity="0.88"
    />

    {/* Pixel Hourglass */}
    <g transform="translate(172, 12)">
      <rect x="0" y="0" width="28" height="4" fill="#FFFFFF" />
      <rect x="3" y="4" width="3" height="10" fill="#FFFFFF" />
      <rect x="22" y="4" width="3" height="10" fill="#FFFFFF" />
      <rect x="6" y="14" width="4" height="4" fill="#FFFFFF" />
      <rect x="18" y="14" width="4" height="4" fill="#FFFFFF" />
      <rect x="10" y="18" width="8" height="4" fill="#FFFFFF" />
      <rect x="6" y="22" width="4" height="4" fill="#FFFFFF" />
      <rect x="18" y="22" width="4" height="4" fill="#FFFFFF" />
      <rect x="3" y="26" width="3" height="10" fill="#FFFFFF" />
      <rect x="22" y="26" width="3" height="10" fill="#FFFFFF" />
      {/* Sand pixels */}
      <rect x="8" y="9" width="12" height="4" fill="#f5c563" />
      <rect x="12" y="21" width="3" height="4" fill="#f5c563" />
      <rect x="7" y="31" width="14" height="5" fill="#FFFFFF" />
      <rect x="0" y="36" width="28" height="4" fill="#FFFFFF" />
    </g>

    {/* TIME (Hollow italic display) */}
    <text
      x="32"
      y="54"
      fill="#0d0b1f"
      stroke="#FFFFFF"
      strokeWidth="2.1"
      fontFamily="Chakra Petch, sans-serif"
      fontWeight="700"
      fontStyle="italic"
      fontSize="31"
      letterSpacing="3"
    >
      TIME
    </text>

    {/* VERSE (Pink-to-Gold gradient italic display) */}
    <text
      x="18"
      y="82"
      fill="url(#tvVerseGrad)"
      fontFamily="Chakra Petch, sans-serif"
      fontWeight="700"
      fontStyle="italic"
      fontSize="36"
      letterSpacing="2.5"
      filter="url(#tvLogoGlow)"
    >
      VERSE
    </text>

    {/* 4-Point Sparkles */}
    {!compact && (
      <>
        <path
          d="M140 82 L143 93 L154 96 L143 99 L140 110 L137 99 L126 96 L137 93 Z"
          fill="#FFFFFF"
        />
        <path
          d="M118 96 L120 102 L126 104 L120 106 L118 112 L116 106 L110 104 L116 102 Z"
          fill="#FFFFFF"
          opacity="0.88"
        />
        <path
          d="M84 18 L86 24 L92 26 L86 28 L84 34 L82 28 L76 26 L82 24 Z"
          fill="#f5c563"
        />
      </>
    )}
  </svg>
);

/**
 * Compact "POWERED BY SQUAD UP" typographic lockup matching posters 4–11
 */
export const SquadUpLockup: React.FC<{ darkText?: boolean; scale?: number }> = ({
  darkText = false,
  scale = 1,
}) => (
  <div
    style={{
      display: 'inline-flex',
      flexDirection: 'column',
      alignItems: 'center',
      lineHeight: 1,
      transform: `scale(${scale})`,
      transformOrigin: 'left center',
      color: darkText ? '#161524' : '#ffffff',
    }}
  >
    <span
      style={{
        fontSize: '0.52rem',
        letterSpacing: '0.2em',
        opacity: 0.78,
        marginBottom: 3,
        fontWeight: 600,
      }}
    >
      POWERED BY
    </span>
    <span
      style={{
        fontFamily: 'var(--font-display)',
        fontWeight: 700,
        fontSize: '1.15rem',
        letterSpacing: '0.02em',
        textTransform: 'uppercase',
      }}
    >
      SQU<span style={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}>A</span>D UP
    </span>
  </div>
);

/**
 * Custom subtle Debate Club emblem: speech-spark + balanced gavel/scales motif
 */
export const DebateClubIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M12 3V19M7 19H17"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M5 7.5L12 5.5L19 7.5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M3.5 13C3.5 14.4 4.8 15.3 6.2 15.3C7.6 15.3 8.9 14.4 8.9 13L6.2 7.5L3.5 13Z"
      stroke="#f5c563"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path
      d="M15.1 13C15.1 14.4 16.4 15.3 17.8 15.3C19.2 15.3 20.5 14.4 20.5 13L17.8 7.5L15.1 13Z"
      stroke="#ff7eb6"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="3" r="1.4" fill="#5ce1e6" />
  </svg>
);

export const PixelHourglassIcon: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
    <rect x="4" y="2" width="16" height="2.5" fill="currentColor" />
    <rect x="6" y="4.5" width="2" height="4.5" fill="currentColor" />
    <rect x="16" y="4.5" width="2" height="4.5" fill="currentColor" />
    <rect x="8" y="9" width="2" height="2" fill="currentColor" />
    <rect x="14" y="9" width="2" height="2" fill="currentColor" />
    <rect x="10" y="11" width="4" height="2" fill="currentColor" />
    <rect x="8" y="13" width="2" height="2" fill="currentColor" />
    <rect x="14" y="13" width="2" height="2" fill="currentColor" />
    <rect x="6" y="15" width="2" height="4.5" fill="currentColor" />
    <rect x="16" y="15" width="2" height="4.5" fill="currentColor" />
    <rect x="8.5" y="17" width="7" height="2.5" fill="#f5c563" />
    <rect x="4" y="19.5" width="16" height="2.5" fill="currentColor" />
  </svg>
);

export const CassetteIcon: React.FC<IconProps> = ({ size = 24, className }) => (
  <svg width={size} height={size} viewBox="0 0 28 20" fill="none" className={className}>
    <rect x="1.5" y="1.5" width="25" height="17" rx="3" stroke="#f5c563" strokeWidth="1.8" fill="rgba(245,197,99,0.12)" />
    <rect x="5" y="4.5" width="18" height="7" rx="1.5" fill="#23192d" stroke="#f7ebd2" strokeWidth="1.2" />
    <circle cx="9.5" cy="8" r="2.1" stroke="#f5c563" strokeWidth="1.4" />
    <circle cx="18.5" cy="8" r="2.1" stroke="#f5c563" strokeWidth="1.4" />
    <path d="M8 18.5L10 14.5H18L20 18.5" stroke="#f5c563" strokeWidth="1.5" />
  </svg>
);

export const VinylIcon: React.FC<IconProps> = ({ size = 24, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
    <circle cx="12" cy="12" r="10" fill="#17142b" stroke="#f5c563" strokeWidth="1.7" />
    <circle cx="12" cy="12" r="6.5" stroke="#f5c563" strokeOpacity="0.4" strokeWidth="1" />
    <circle cx="12" cy="12" r="3.2" fill="#f5c563" />
    <circle cx="12" cy="12" r="1" fill="#0d0b1f" />
  </svg>
);

export const GamepadIcon: React.FC<IconProps> = ({ size = 24, className }) => (
  <svg width={size} height={size} viewBox="0 0 26 22" fill="none" className={className}>
    <path
      d="M5.5 5.5H20.5C22.4 5.5 23.8 7.1 24 9L24.7 15.2C24.9 17.3 23.2 19 21.1 19C19.8 19 18.6 18.2 18 17L17.1 15.2H8.9L8 17C7.4 18.2 6.2 19 4.9 19C2.8 19 1.1 17.3 1.3 15.2L2 9C2.2 7.1 3.6 5.5 5.5 5.5Z"
      stroke="#ff7eb6"
      strokeWidth="1.8"
      fill="rgba(255,126,182,0.12)"
    />
    <path d="M7.5 9.2V13.2M5.5 11.2H9.5" stroke="#ffffff" strokeWidth="1.7" strokeLinecap="round" />
    <circle cx="17.2" cy="10.2" r="1.2" fill="#ff7eb6" />
    <circle cx="19.6" cy="12.2" r="1.2" fill="#5ce1e6" />
  </svg>
);

export const HeadphonesIcon: React.FC<IconProps> = ({ size = 24, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M4 13V12C4 7.58 7.58 4 12 4C16.42 4 20 7.58 20 12V13" stroke="#ff7eb6" strokeWidth="2" strokeLinecap="round" />
    <rect x="2.5" y="12.5" width="4.2" height="7" rx="2" fill="rgba(255,126,182,0.22)" stroke="#ff7eb6" strokeWidth="1.7" />
    <rect x="17.3" y="12.5" width="4.2" height="7" rx="2" fill="rgba(255,126,182,0.22)" stroke="#ff7eb6" strokeWidth="1.7" />
  </svg>
);

export const CyberCubeIcon: React.FC<IconProps> = ({ size = 24, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M12 2.5L20.5 7.2V16.8L12 21.5L3.5 16.8V7.2L12 2.5Z" stroke="#5ce1e6" strokeWidth="1.8" fill="rgba(92,225,230,0.12)" />
    <path d="M12 2.5V12M12 12L20.5 7.2M12 12L3.5 7.2M12 12V21.5" stroke="#5ce1e6" strokeWidth="1.4" strokeOpacity="0.78" />
  </svg>
);

export const VRHeadsetIcon: React.FC<IconProps> = ({ size = 24, className }) => (
  <svg width={size} height={size} viewBox="0 0 26 20" fill="none" className={className}>
    <rect x="2" y="4" width="22" height="12" rx="4" stroke="#5ce1e6" strokeWidth="1.8" fill="rgba(92,225,230,0.12)" />
    <path d="M9.5 16L11.2 13.4C11.9 12.4 14.1 12.4 14.8 13.4L16.5 16" stroke="#5ce1e6" strokeWidth="1.6" />
    <circle cx="8.5" cy="9.8" r="2" fill="#5ce1e6" />
    <circle cx="17.5" cy="9.8" r="2" fill="#5ce1e6" />
  </svg>
);

export const CompassRadarIcon: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
    <circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="1.8" />
    <polygon points="15.8,8.2 13.6,13.6 8.2,15.8 10.4,10.4" stroke="currentColor" strokeWidth="1.6" fill="currentColor" fillOpacity="0.22" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" />
  </svg>
);

export const TrophySparkIcon: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M7 4H17V10C17 12.8 14.8 15 12 15C9.2 15 7 12.8 7 10V4Z" stroke="currentColor" strokeWidth="1.8" />
    <path d="M7 6H4V8.5C4 10.2 5.3 11.5 7 11.5M17 6H20V8.5C20 10.2 18.7 11.5 17 11.5" stroke="currentColor" strokeWidth="1.7" />
    <path d="M12 15V19M8.5 20H15.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const ShieldAdminIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M12 2.8L19.5 6V11.6C19.5 16.4 16.3 20.2 12 21.5C7.7 20.2 4.5 16.4 4.5 11.6V6L12 2.8Z" stroke="currentColor" strokeWidth="1.8" />
    <path d="M9.2 12.2L11.2 14.2L15.2 10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const QrCodeIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
    <rect x="3" y="3" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="1.8" />
    <rect x="14" y="3" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="1.8" />
    <rect x="3" y="14" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="1.8" />
    <rect x="5.5" y="5.5" width="2" height="2" fill="currentColor" />
    <rect x="16.5" y="5.5" width="2" height="2" fill="currentColor" />
    <rect x="5.5" y="16.5" width="2" height="2" fill="currentColor" />
    <path d="M14 14H17V17H14V14ZM18 18H21V21H18V18ZM14 19H16V21H14V19ZM19 14H21V16H19V14Z" fill="currentColor" />
  </svg>
);

export const KeyCipherIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
    <circle cx="8" cy="14" r="4.2" stroke="currentColor" strokeWidth="1.8" />
    <path d="M11.2 11L19.5 3.5M16.5 6.3L19 8.8M14 8.5L16 10.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const TvRetroIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M8 3L12 7L16 3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    <rect x="3" y="7" width="18" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
    <rect x="6" y="10" width="9" height="7" rx="1" stroke="currentColor" strokeWidth="1.4" />
    <circle cx="18" cy="12" r="1" fill="currentColor" />
    <circle cx="18" cy="15.5" r="1" fill="currentColor" />
  </svg>
);

export const HintBulbIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M9 18H15M10 21H14M12 3C8.7 3 6 5.6 6 8.8C6 11 7.2 12.6 8.4 13.9C9 14.5 9.3 15.2 9.4 16H14.6C14.7 15.2 15 14.5 15.6 13.9C16.8 12.6 18 11 18 8.8C18 5.6 15.3 3 12 3Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const CheckStampIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
    <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.8" />
    <path d="M8.2 12.3L10.8 14.9L16 9.4" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const SparkleStar: React.FC<{ size?: number; color?: string; className?: string }> = ({
  size = 18,
  color = '#ffffff',
  className,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z" fill={color} />
  </svg>
);

export const SquadEmblemIcon: React.FC<{ emblem: string; size?: number }> = ({ emblem, size = 20 }) => {
  switch (emblem) {
    case 'hourglass':
      return <PixelHourglassIcon size={size} />;
    case 'debate':
      return <DebateClubIcon size={size} />;
    case 'cassette':
      return <CassetteIcon size={size} />;
    case 'gamepad':
      return <GamepadIcon size={size} />;
    case 'cyber':
      return <CyberCubeIcon size={size} />;
    default:
      return <CompassRadarIcon size={size} />;
  }
};
