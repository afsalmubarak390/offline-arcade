import type { GameIconProps } from '@/core/types';

export default function IconDotsAndBoxes({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-dots-and-boxes-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="50%" stopColor="#6D28D9" />
          <stop offset="100%" stopColor="#4C1D95" />
        </linearGradient>
        <radialGradient id="oa-dots-and-boxes-glow" cx="25%" cy="20%" r="65%">
          <stop offset="0%" stopColor="#DDD6FE" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#4C1D95" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oa-dots-and-boxes-cyan" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="100%" stopColor="#0891B2" />
        </linearGradient>
        <linearGradient id="oa-dots-and-boxes-amber" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-dots-and-boxes-bg)" />
      <rect width="120" height="120" rx="26" fill="url(#oa-dots-and-boxes-glow)" />

      {/* Subtle board card */}
      <rect x="16" y="16" width="88" height="88" rx="18" fill="#2E1065" fillOpacity="0.38" />

      {/* Unclaimed faint lattice guides */}
      <g stroke="#DDD6FE" strokeOpacity="0.22" strokeWidth="3" strokeDasharray="3 5" strokeLinecap="round">
        <line x1="60" y1="28" x2="92" y2="28" />
        <line x1="92" y1="28" x2="92" y2="60" />
        <line x1="28" y1="60" x2="28" y2="92" />
        <line x1="28" y1="92" x2="60" y2="92" />
      </g>

      {/* Filled top-left box (Cyan) */}
      <rect x="30" y="30" width="28" height="28" rx="5" fill="url(#oa-dots-and-boxes-cyan)" fillOpacity="0.9" />
      <rect x="32" y="32" width="24" height="8" rx="3" fill="#FFFFFF" fillOpacity="0.25" />
      <circle cx="44" cy="44" r="6" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeOpacity="0.9" />

      {/* Filled bottom-right box (Amber) */}
      <rect x="62" y="62" width="28" height="28" rx="5" fill="url(#oa-dots-and-boxes-amber)" fillOpacity="0.95" />
      <rect x="64" y="64" width="24" height="8" rx="3" fill="#FFFFFF" fillOpacity="0.28" />
      <path d="M71 71 L81 81 M81 71 L71 81" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeOpacity="0.9" />

      {/* Colored claimed edges */}
      {/* Cyan box edges */}
      <g stroke="#67E8F9" strokeWidth="6" strokeLinecap="round">
        <line x1="28" y1="28" x2="60" y2="28" />
        <line x1="28" y1="28" x2="28" y2="60" />
        <line x1="60" y1="28" x2="60" y2="60" />
        <line x1="28" y1="60" x2="60" y2="60" />
      </g>

      {/* Amber box edges */}
      <g stroke="#FBBF24" strokeWidth="6" strokeLinecap="round">
        <line x1="60" y1="60" x2="92" y2="60" />
        <line x1="60" y1="60" x2="60" y2="92" />
        <line x1="92" y1="60" x2="92" y2="92" />
        <line x1="60" y1="92" x2="92" y2="92" />
      </g>

      {/* 3x3 peg dots with drop shadow and glossy top */}
      {[28, 60, 92].map((y) =>
        [28, 60, 92].map((x) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y + 1.8} r="5.5" fill="#1E1B4B" fillOpacity="0.48" />
            <circle cx={x} cy={y} r="5.5" fill="#F8FAFC" />
            <circle cx={x - 1.5} cy={y - 1.5} r="1.8" fill="#FFFFFF" />
          </g>
        ))
      )}

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
