import React from 'react';

export const TitleEmblem: React.FC = () => (
  <svg
    viewBox="0 0 380 112"
    className="w-[min(390px,84vw)] h-auto drop-shadow-[0_10px_22px_rgba(0,0,0,0.52)]"
    role="img"
    aria-label="Blockcraft"
  >
    {/* Isometric pixel grass block crest */}
    <g transform="translate(18, 18)">
      {/* Top grass face */}
      <polygon points="38,4 72,22 38,40 4,22" fill="#7ec84b" stroke="#2c4f17" strokeWidth="2.5" strokeLinejoin="round" />
      <polygon points="38,10 60,22 38,34 16,22" fill="#92d85d" opacity="0.55" />
      {/* Left dirt/grass face */}
      <polygon points="4,22 38,40 38,76 4,58" fill="#8b5f3c" stroke="#362213" strokeWidth="2.5" strokeLinejoin="round" />
      <polygon points="4,22 38,40 38,49 28,44 24,49 14,41 8,43 4,34" fill="#63a13b" />
      {/* Right shaded dirt/grass face */}
      <polygon points="38,40 72,22 72,58 38,76" fill="#69452a" stroke="#2d1c0f" strokeWidth="2.5" strokeLinejoin="round" />
      <polygon points="38,40 72,22 72,33 63,36 58,43 48,44 43,50 38,49" fill="#4f832f" />
    </g>

    {/* Beveled Wordmark */}
    <text
      x="110"
      y="68"
      fill="#f8f2e2"
      stroke="#231c15"
      strokeWidth="6"
      paintOrder="stroke fill"
      style={{
        fontFamily: '"Pixelify Sans", sans-serif',
        fontWeight: 700,
        fontSize: '52px',
        letterSpacing: '0.02em',
      }}
    >
      Blockcraft
    </text>
    {/* Subtle warm stone accent bar under lockup */}
    <rect x="112" y="80" width="244" height="5" fill="#f2c464" opacity="0.92" />
    <rect x="112" y="85" width="244" height="2" fill="#6b4b1e" opacity="0.85" />
  </svg>
);

export const HeartIcon: React.FC<{ state: 'full' | 'half' | 'empty' }> = ({ state }) => (
  <svg viewBox="0 0 12 12" className="w-4 h-4 shrink-0" aria-hidden="true">
    {/* Dark outline */}
    <path
      d="M2 1h3v1h2V1h3v1h1v4h-1v1H9v1H8v1H7v1H5V9H4V8H3V7H2V6H1V2h1V1z"
      fill="#1b1411"
    />
    {/* Interior base */}
    <path
      d="M2 2h3v1h2V2h3v4H9v1H8v1H7v1H5V8H4V7H3V6H2V2z"
      fill={state === 'empty' ? '#3a2d28' : '#e03a3a'}
    />
    {state === 'half' && (
      <path d="M6 3h1V2h3v4H9v1H8v1H7v1H6V3z" fill="#3a2d28" />
    )}
    {state !== 'empty' && <rect x="3" y="3" width="1" height="1" fill="#ff9e9e" />}
  </svg>
);

export const HungerIcon: React.FC<{ state: 'full' | 'half' | 'empty' }> = ({ state }) => (
  <svg viewBox="0 0 12 12" className="w-4 h-4 shrink-0" aria-hidden="true">
    <path d="M3 2h5v1h1v4H8v1H6v1H5v1H3v1H1V9h1V8h1V6H2V3h1V2z" fill="#1b1411" />
    <path
      d="M3 3h5v4H6v1H4v1H2V8h1V6H3V3z"
      fill={state === 'empty' ? '#3a3028' : '#c97e38'}
    />
    {state === 'half' && <path d="M5 3h3v4H6v1H5V3z" fill="#3a3028" />}
    {state !== 'empty' && (
      <>
        <rect x="4" y="4" width="2" height="1" fill="#ebb572" />
        <rect x="2" y="9" width="1" height="1" fill="#eee8d8" />
      </>
    )}
  </svg>
);
