import type { GameIconProps } from '@/core/types';

export default function IconMemoryMatch({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-memory-match-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EC4899" />
          <stop offset="52%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#3730A3" />
        </linearGradient>
        <radialGradient id="oa-memory-match-glow" cx="28%" cy="22%" r="68%">
          <stop offset="0%" stopColor="#FBCFE8" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#3730A3" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oa-memory-match-back" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id="oa-memory-match-front" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F5F3FF" />
        </linearGradient>
        <linearGradient id="oa-memory-match-star" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-memory-match-bg)" />
      <rect width="120" height="120" rx="26" fill="url(#oa-memory-match-glow)" />

      {/* Back tilted face-down card with geometric diamond motif */}
      <g transform="translate(46, 56) rotate(-13)">
        <rect x="-24" y="-33" width="48" height="66" rx="10" fill="#1E1B4B" fillOpacity="0.4" transform="translate(2, 4)" />
        <rect x="-24" y="-33" width="48" height="66" rx="10" fill="#FFFFFF" />
        <rect x="-20" y="-29" width="40" height="58" rx="7" fill="url(#oa-memory-match-back)" />
        {/* Geometric pattern inside card back */}
        <rect x="-15" y="-24" width="30" height="48" rx="4" fill="none" stroke="#E0F2FE" strokeOpacity="0.5" strokeWidth="1.4" strokeDasharray="3 3" />
        <polygon points="0,-16 12,0 0,16 -12,0" fill="#FFFFFF" fillOpacity="0.22" stroke="#E0F2FE" strokeWidth="1.4" />
        <polygon points="0,-8 6,0 0,8 -6,0" fill="#FFFFFF" fillOpacity="0.85" />
      </g>

      {/* Front tilted face-up card with gold star emblem */}
      <g transform="translate(71, 64) rotate(9)">
        <rect x="-24" y="-33" width="48" height="66" rx="10" fill="#1E1B4B" fillOpacity="0.44" transform="translate(2, 4)" />
        <rect x="-24" y="-33" width="48" height="66" rx="10" fill="url(#oa-memory-match-front)" stroke="#DDD6FE" strokeWidth="1.2" />
        {/* Inner tinted panel */}
        <rect x="-19" y="-28" width="38" height="56" rx="6" fill="#FDF2F8" stroke="#FBCFE8" strokeWidth="1.2" />
        {/* Subtle gloss diagonal */}
        <path d="M-19 -14 L-6 -28 L12 -28 L-19 3 Z" fill="#FFFFFF" fillOpacity="0.55" />
        {/* Gold star shadow */}
        <polygon
          points="0,-15 4.3,-5.8 14.5,-4.6 7,2.4 9,12.5 0,7.5 -9,12.5 -7,2.4 -14.5,-4.6 -4.3,-5.8"
          fill="#B45309"
          fillOpacity="0.25"
          transform="translate(0, 2.2)"
        />
        {/* Gold star emblem */}
        <polygon
          points="0,-15 4.3,-5.8 14.5,-4.6 7,2.4 9,12.5 0,7.5 -9,12.5 -7,2.4 -14.5,-4.6 -4.3,-5.8"
          fill="url(#oa-memory-match-star)"
          stroke="#FEF9C3"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        {/* Corner mini stars */}
        <circle cx="-12.5" cy="-21.5" r="1.9" fill="#EC4899" />
        <circle cx="12.5" cy="21.5" r="1.9" fill="#EC4899" />
      </g>

      {/* Match sparkles */}
      <g fill="#FEF08A">
        <path d="M88 22 L89.5 26.5 L94 28 L89.5 29.5 L88 34 L86.5 29.5 L82 28 L86.5 26.5 Z" />
        <circle cx="24" cy="88" r="2" fill="#FBCFE8" />
        <circle cx="96" cy="96" r="1.8" fill="#BAE6FD" />
      </g>

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
