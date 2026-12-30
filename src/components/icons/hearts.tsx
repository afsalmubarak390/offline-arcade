import type { GameIconProps } from '@/core/types';

export default function IconHearts({ className, size }: GameIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      width={size ?? '100%'}
      height={size ?? '100%'}
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="oa-hearts-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E11D48" />
          <stop offset="52%" stopColor="#BE123C" />
          <stop offset="100%" stopColor="#4C0519" />
        </linearGradient>
        <linearGradient id="oa-hearts-ruby" x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="42%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
        <linearGradient id="oa-hearts-facet" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FECDD3" />
          <stop offset="100%" stopColor="#F43F5E" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-hearts-bg)" />
      <rect
        x="1.5"
        y="1.5"
        width="117"
        height="117"
        rx="25"
        fill="none"
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="2"
      />

      {/* Decorative subtle card frame */}
      <rect
        x="18"
        y="18"
        width="84"
        height="84"
        rx="16"
        fill="rgba(255,255,255,0.08)"
        stroke="rgba(255,228,230,0.26)"
        strokeWidth="1.5"
      />

      {/* Corner card heart pips */}
      <path
        d="M29 36 C25 32 23 28 25.5 25.8 C27.2 24.4 29 25.8 29 27.2 C29 25.8 30.8 24.4 32.5 25.8 C35 28 33 32 29 36 Z"
        fill="#FFE4E6"
        opacity="0.9"
      />
      <path
        d="M91 84 C95 88 97 92 94.5 94.2 C92.8 95.6 91 94.2 91 92.8 C91 94.2 89.2 95.6 87.5 94.2 C85 92 87 88 91 84 Z"
        fill="#FFE4E6"
        opacity="0.9"
      />

      {/* Ambient halo behind heart */}
      <circle cx="60" cy="60" r="32" fill="rgba(251,113,133,0.18)" />

      {/* Hero faceted ruby heart */}
      <g transform="translate(60 61)">
        {/* Shadow */}
        <path
          d="M0 32 C-24 16 -34 2 -34 -12 C-34 -24 -24 -32 -13 -32 C-6 -32 -2 -28 0 -23 C2 -28 6 -32 13 -32 C24 -32 34 -24 34 -12 C34 2 24 16 0 32 Z"
          transform="translate(0 4)"
          fill="rgba(76,5,25,0.52)"
        />
        {/* Outer heart body */}
        <path
          d="M0 32 C-24 16 -34 2 -34 -12 C-34 -24 -24 -32 -13 -32 C-6 -32 -2 -28 0 -23 C2 -28 6 -32 13 -32 C24 -32 34 -24 34 -12 C34 2 24 16 0 32 Z"
          fill="url(#oa-hearts-ruby)"
          stroke="#FECDD3"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Layered crystal facet left */}
        <path
          d="M0 28 C-19 14 -27 1 -27 -10 C-27 -19 -19 -25 -11 -25 C-5 -25 -1 -20 0 -14 Z"
          fill="url(#oa-hearts-facet)"
          opacity="0.28"
        />
        {/* Inner deep diamond facet center */}
        <polygon points="0,-13 13,-2 0,20 -13,-2" fill="#9F1239" opacity="0.28" />
        {/* Lower right shadow facet */}
        <path
          d="M0 30 C12 20 26 7 30 -8 C22 2 10 12 0 18 Z"
          fill="#4C0519"
          opacity="0.3"
        />
        {/* Glossy white specular arc on upper-left lobe */}
        <path
          d="M-23 -10 C-23 -19 -16 -24 -10 -23"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3.6"
          strokeLinecap="round"
          opacity="0.88"
        />
        <circle cx="-6" cy="-21" r="1.8" fill="#FFFFFF" opacity="0.85" />
      </g>

      {/* Tiny sparkle */}
      <path d="M84 31 L85.6 34.5 L89 36 L85.6 37.5 L84 41 L82.4 37.5 L79 36 L82.4 34.5 Z" fill="#FFFFFF" />
    </svg>
  );
}
