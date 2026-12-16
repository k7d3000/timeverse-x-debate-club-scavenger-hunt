import React, { useId } from 'react';
import debateClubLogoUrl from '../assets/debate-club-logo.png';

interface IconProps {
  size?: number;
  className?: string;
}

interface TimeVerseLogoProps {
  width?: number;
  compact?: boolean;
  animated?: boolean;
  whimsicalParticles?: boolean;
  className?: string;
}

/**
 * Faithful vector recreation of the official TIMEVERSE emblem (Posters 1, 4, 5 & Live LED Stage):
 * - Tapered comet-style intersecting white orbital swooshes + orbit planet dot
 * - Wide extended slanted hollow white "TIME" beside crisp white pixel-art hourglass
 * - Bold extended slanted pink -> coral -> gold gradient "VERSE"
 * - Curved 4-point starbursts (top-middle, big lower-right, medium lower-left)
 * - Optional bright neon glow + whimsical orbiting comet streak & pearl-dot stardust trail
 */
export const TimeVerseLogo: React.FC<TimeVerseLogoProps> = ({
  width = 220,
  compact = false,
  animated = false,
  whimsicalParticles = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `tvVerseGrad_${uid}`;
  const grainId = `tvVerseGrain_${uid}`;
  const glowId = `tvLogoGlow_${uid}`;
  const neonBloomId = `tvNeonBloom_${uid}`;
  const pearlGlowId = `tvPearlGlow_${uid}`;
  const sharedOrbitPathId = `tvSharedOrbit_${uid}`;

  // Particle 1 (Comet Streak): runs from phase 0s around the ellipse
  const cometBeads = [
    { r: 5.2, opacity: 1.0, delay: '0s', fill: '#ffffff' },
    { r: 4.5, opacity: 0.92, delay: '-0.07s', fill: '#ffe0f7' },
    { r: 3.9, opacity: 0.82, delay: '-0.14s', fill: '#f398ff' },
    { r: 3.3, opacity: 0.7, delay: '-0.21s', fill: '#c874ff' },
    { r: 2.7, opacity: 0.56, delay: '-0.28s', fill: '#946bff' },
    { r: 2.0, opacity: 0.4, delay: '-0.35s', fill: '#6c7dff' },
    { r: 1.4, opacity: 0.24, delay: '-0.42s', fill: '#5ce1e6' },
  ];

  // Particle 2 (Glowing Pearl-Dot Trail): runs on the EXACT OPPOSITE SIDE (-3.8s on a 7.6s orbit = 180deg apart!)
  const pearlBeads = [
    { r: 5.2, opacity: 1.0, delay: '-3.8s', fill: '#ffffff' },
    { r: 4.6, opacity: 0.95, delay: '-3.91s', fill: '#fff5d4' },
    { r: 4.0, opacity: 0.88, delay: '-4.02s', fill: '#ffe3a8' },
    { r: 3.5, opacity: 0.8, delay: '-4.13s', fill: '#ffd1e5' },
    { r: 2.9, opacity: 0.7, delay: '-4.24s', fill: '#ffa4d0' },
    { r: 2.4, opacity: 0.58, delay: '-4.35s', fill: '#f082c8' },
    { r: 1.9, opacity: 0.44, delay: '-4.46s', fill: '#b88aff' },
    { r: 1.4, opacity: 0.28, delay: '-4.57s', fill: '#889cff' },
  ];

  return (
    <svg
      width={width}
      viewBox="0 0 320 176"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="TIMEVERSE Logo"
      className={`tv-logo-svg ${animated ? 'tv-logo-animated' : ''} ${whimsicalParticles ? 'tv-logo-stage-glow' : ''} ${className}`}
      style={{ display: 'block', maxWidth: '100%', height: 'auto', flexShrink: 0, overflow: 'visible' }}
    >
      <defs>
        <linearGradient id={gradId} x1="18" y1="92" x2="236" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff3fa4" />
          <stop offset="34%" stopColor="#ff749c" />
          <stop offset="68%" stopColor="#f7aa62" />
          <stop offset="100%" stopColor="#fae053" />
        </linearGradient>

        {/* Subtle retro halftone grain over VERSE matching Poster 5 */}
        <pattern id={grainId} width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="1.2" cy="1.2" r="0.65" fill="rgba(255,255,255,0.24)" />
          <circle cx="3.2" cy="3.1" r="0.55" fill="rgba(24,14,42,0.16)" />
        </pattern>

        <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation={whimsicalParticles ? '4.2' : '2.6'} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Bright live-stage pink/white neon bloom matching the GUtech LED screen */}
        <filter id={neonBloomId} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="4.6" result="alphaBlur" />
          <feFlood floodColor="#ff4db8" floodOpacity="0.88" result="pinkColor" />
          <feComposite in="pinkColor" in2="alphaBlur" operator="in" result="pinkGlow" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="1.6" result="softCore" />
          <feMerge>
            <feMergeNode in="pinkGlow" />
            <feMergeNode in="softCore" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id={pearlGlowId} x="-120%" y="-120%" width="340%" height="340%">
          <feGaussianBlur stdDeviation="3.4" result="pBlur" />
          <feMerge>
            <feMergeNode in="pBlur" />
            <feMergeNode in="pBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Single smooth elliptical orbit path shared by ONLY 2 opposing particles (180deg apart) */}
        <path
          id={sharedOrbitPathId}
          d="M 16 94 C 12 134, 72 166, 158 164 C 244 162, 308 124, 304 82 C 300 40, 238 12, 154 14 C 70 16, 20 54, 16 94 Z"
        />
      </defs>

      {/* Ambient radial stage halo behind the glowing logo */}
      {whimsicalParticles && (
        <ellipse
          cx="162"
          cy="92"
          rx="148"
          ry="80"
          fill="rgba(168, 56, 225, 0.24)"
          className="tv-logo-aura-pulse"
          style={{ filter: 'blur(22px)' }}
          aria-hidden="true"
        />
      )}

      {/* Ambient halo stars ONLY on non-whimsical hero logo (keep stage clean with just the 2 opposing particles) */}
      {animated && !compact && !whimsicalParticles && (
        <g className="tv-logo-halo-stars" aria-hidden="true">
          <path
            className="tv-star-twinkle tv-star-delay-1"
            d="M286 24 L288.2 31.8 L296 34 L288.2 36.2 L286 44 L283.8 36.2 L276 34 L283.8 31.8 Z"
            fill="#ffffff"
          />
          <path
            className="tv-star-twinkle tv-star-delay-2"
            d="M42 152 L43.8 158.2 L50 160 L43.8 161.8 L42 168 L40.2 161.8 L34 160 L40.2 158.2 Z"
            fill="#f5c563"
          />
          <path
            className="tv-star-twinkle tv-star-delay-3"
            d="M276 138 L277.6 143.4 L283 145 L277.6 146.6 L276 152 L274.4 146.6 L269 145 L274.4 143.4 Z"
            fill="#5ce1e6"
          />
          <path
            className="tv-star-twinkle tv-star-delay-4"
            d="M120 10 L121.4 14.6 L126 16 L121.4 17.4 L120 22 L118.6 17.4 L114 16 L118.6 14.6 Z"
            fill="#ff7eb6"
          />
        </g>
      )}

      {/* EXACTLY TWO GLOWING PARTICLES RUNNING ON OPPOSITE SIDES OF EACH OTHER (180° APART) */}
      {whimsicalParticles && (
        <g aria-hidden="true" className="tv-whimsical-particles-layer">
          {/* Particle 1: Glowing Violet-Pink Comet Streak */}
          <g filter={`url(#${pearlGlowId})`}>
            {cometBeads.map((bead, idx) => (
              <circle
                key={`comet-${idx}`}
                r={bead.r}
                fill={bead.fill}
                opacity={bead.opacity}
              >
                <animateMotion dur="7.6s" repeatCount="indefinite" begin={bead.delay}>
                  <mpath href={`#${sharedOrbitPathId}`} />
                </animateMotion>
              </circle>
            ))}
          </g>

          {/* Particle 2: Glowing Pearl-Dot Stardust Trail on the exact opposite side */}
          <g filter={`url(#${pearlGlowId})`}>
            {pearlBeads.map((bead, idx) => (
              <circle
                key={`pearl-${idx}`}
                r={bead.r}
                fill={bead.fill}
                opacity={bead.opacity}
              >
                <animateMotion dur="7.6s" repeatCount="indefinite" begin={bead.delay}>
                  <mpath href={`#${sharedOrbitPathId}`} />
                </animateMotion>
              </circle>
            ))}
          </g>
        </g>
      )}

      {/* BACK LAYER: Tapered Swoosh 1 & 2 with Neon Pink-White Glow */}
      <g
        className={animated ? 'tv-orbit-pulse' : ''}
        filter={whimsicalParticles ? `url(#${neonBloomId})` : undefined}
      >
        <path
          d="M126 42 C82 14, 52 10, 48 22 C44 36, 74 72, 134 114 C194 156, 240 168, 250 156 C258 145, 232 108, 178 70"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          opacity="0.95"
        />
        {/* Thick tapered outer comet arcs on Swoosh 1 */}
        <path
          d="M116 36 C78 13, 52 10, 48 22 C45 31, 61 52, 92 78 C66 51, 55 33, 59 26 C63 19, 86 24, 118 41 Z"
          fill="#FFFFFF"
        />
        <path
          d="M204 102 C237 132, 254 150, 248 158 C240 168, 208 156, 174 134 C205 150, 230 154, 235 147 C240 140, 224 120, 198 98 Z"
          fill="#FFFFFF"
        />

        {/* Tapered Swoosh 2 (bottom-left bold arc -> far right bold arc) */}
        <path
          d="M98 102 C54 112, 42 121, 48 126 C58 133, 128 118, 206 94 C272 73, 306 58, 300 52 C292 45, 246 53, 196 66"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          opacity="0.95"
        />
        {/* Thick tapered outer comet arcs on Swoosh 2 */}
        <path
          d="M104 115 C64 125, 44 128, 45 122 C46 116, 63 108, 92 100 C69 109, 57 115, 58 119 C60 123, 76 121, 106 113 Z"
          fill="#FFFFFF"
        />
        <path
          d="M238 56 C276 48, 300 47, 302 53 C304 59, 282 70, 244 83 C275 69, 290 59, 288 55 C285 51, 266 52, 236 58 Z"
          fill="#FFFFFF"
        />

        {/* Orbit planet dot right next to E */}
        <circle cx="239" cy="84" r="3.6" fill="#FFFFFF" />
      </g>

      {/* PIXEL HOURGLASS (Crisp white pixel-art right above E) */}
      <g transform="translate(198, 15)" filter={whimsicalParticles ? `url(#${neonBloomId})` : undefined}>
        <rect x="0" y="0" width="38" height="4.5" fill="#FFFFFF" />
        <rect x="0" y="51.5" width="38" height="4.5" fill="#FFFFFF" />
        <rect x="3" y="4.5" width="3.5" height="12" fill="#FFFFFF" />
        <rect x="31.5" y="4.5" width="3.5" height="12" fill="#FFFFFF" />
        <rect x="3" y="39.5" width="3.5" height="12" fill="#FFFFFF" />
        <rect x="31.5" y="39.5" width="3.5" height="12" fill="#FFFFFF" />
        <rect x="6.5" y="16.5" width="3.5" height="4" fill="#FFFFFF" />
        <rect x="28" y="16.5" width="3.5" height="4" fill="#FFFFFF" />
        <rect x="10" y="20.5" width="3.5" height="4" fill="#FFFFFF" />
        <rect x="24.5" y="20.5" width="3.5" height="4" fill="#FFFFFF" />
        <rect x="13.5" y="24.5" width="11" height="7" fill="#FFFFFF" />
        <rect x="16" y="26.5" width="6" height="3" fill="#0d0b1f" />
        <rect x="10" y="31.5" width="3.5" height="4" fill="#FFFFFF" />
        <rect x="24.5" y="31.5" width="3.5" height="4" fill="#FFFFFF" />
        <rect x="6.5" y="35.5" width="3.5" height="4" fill="#FFFFFF" />
        <rect x="28" y="35.5" width="3.5" height="4" fill="#FFFFFF" />
        <rect x="10" y="12.5" width="18" height="3.5" fill="#FFFFFF" />
        <rect x="13.5" y="16" width="11" height="3.5" fill="#FFFFFF" />
        <rect x="17" y="19.5" width="4" height="3" fill="#FFFFFF" />
        <rect className={animated ? 'tv-sand-fall-1' : ''} x="17.8" y="27" width="2.4" height="2.4" fill="#f5c563" />
        <rect className={animated ? 'tv-sand-fall-2' : ''} x="17.8" y="34" width="2.4" height="2.4" fill="#FFFFFF" />
        <rect x="15" y="39" width="8" height="3.5" fill="#FFFFFF" />
        <rect x="11.5" y="42.5" width="15" height="3.5" fill="#FFFFFF" />
        <rect x="8" y="46" width="22" height="5.5" fill="#FFFFFF" />
      </g>

      {/* "TIME" — Exact custom-drawn wide blocky slanted hollow white-outlined vector letterforms matching original TIMEVERSE logo */}
      <g
        transform="translate(41, 41) skewX(-20)"
        filter={whimsicalParticles ? `url(#${neonBloomId})` : undefined}
        fill="#130f29"
        stroke="#FFFFFF"
        strokeWidth="2.15"
        strokeLinejoin="miter"
        strokeMiterlimit="3"
      >
        {/* T */}
        <path d="M0 0 H39 V8.2 H25.2 V31.5 H13.8 V8.2 H0 Z" />
        {/* I */}
        <path d="M43.5 0 H54.8 V31.5 H43.5 Z" />
        {/* M */}
        <path d="M60.5 0 H74.2 L84.5 17.5 L94.8 0 H108.5 V31.5 H97.6 V13.2 L87.4 29.8 H81.6 L71.4 13.2 V31.5 H60.5 Z" />
        {/* E */}
        <path d="M114.5 0 H151 V7.8 H125.5 V12.2 H147.5 V19.5 H125.5 V23.8 H151 V31.5 H114.5 Z" />
      </g>

      {/* "VERSE" — Massive wide extended slanted Pink -> Coral -> Gold display letters */}
      <g transform="translate(18, 108) skewX(-16) scale(1.24, 0.96)" filter={`url(#${glowId})`}>
        <text
          x="0"
          y="0"
          fill={`url(#${gradId})`}
          fontFamily="Orbitron, Chakra Petch, sans-serif"
          fontWeight="900"
          fontSize="37"
          letterSpacing="2.2"
        >
          VERSE
        </text>
        <text
          x="0"
          y="0"
          fill={`url(#${grainId})`}
          fontFamily="Orbitron, Chakra Petch, sans-serif"
          fontWeight="900"
          fontSize="37"
          letterSpacing="2.2"
        >
          VERSE
        </text>
      </g>

      {/* ICONIC CURVED 4-POINT STARBURSTS with bright pink-white neon bloom */}
      <g filter={whimsicalParticles ? `url(#${neonBloomId})` : undefined}>
        {/* Top star resting on TIME */}
        <path
          className={animated ? 'tv-star-twinkle tv-star-delay-2' : ''}
          d="M125 27 Q126.5 41 140 42.5 Q126.5 44 125 58 Q123.5 44 110 42.5 Q123.5 41 125 27 Z"
          fill="#FFFFFF"
        />

        {/* Big curved 4-point starburst below VERSE */}
        <path
          className={animated ? 'tv-star-twinkle tv-star-big' : ''}
          d="M174 102 Q177.5 129 205 132.5 Q177.5 136 174 164 Q170.5 136 143 132.5 Q170.5 129 174 102 Z"
          fill="#FFFFFF"
        />

        {/* Medium curved 4-point starburst to bottom-left of big star */}
        <path
          className={animated ? 'tv-star-twinkle tv-star-delay-1' : ''}
          d="M144 134 Q146 147 159 149 Q146 151 144 164 Q142 151 129 149 Q142 147 144 134 Z"
          fill="#FFFFFF"
        />
      </g>
    </svg>
  );
};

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
 * Official GUtech Debate Club circular emblem artwork
 */
export const DebateClubIcon: React.FC<IconProps> = ({ size = 24, className = '' }) => (
  <img
    src={debateClubLogoUrl}
    alt="GUtech Debate Club Logo"
    width={size}
    height={size}
    className={`debate-club-logo-img ${className}`}
    style={{
      width: size,
      height: size,
      borderRadius: '50%',
      objectFit: 'cover',
      display: 'block',
      flexShrink: 0,
    }}
  />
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
