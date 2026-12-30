import type { GameIconProps } from '@/core/types';

export default function IconWaterSort({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-water-sort-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0EA5E9" />
          <stop offset="52%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id="oa-water-sort-glass" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.42)" />
          <stop offset="30%" stopColor="rgba(255,255,255,0.12)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.28)" />
        </linearGradient>
        <clipPath id="oa-water-sort-tube1">
          <path d="M2 8 H22 V52 A10 10 0 0 1 2 52 Z" />
        </clipPath>
        <clipPath id="oa-water-sort-tube2">
          <path d="M2 8 H22 V56 A10 10 0 0 1 2 56 Z" />
        </clipPath>
        <clipPath id="oa-water-sort-tube3">
          <path d="M2 8 H22 V52 A10 10 0 0 1 2 52 Z" />
        </clipPath>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-water-sort-bg)" />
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

      {/* Ambient circles */}
      <circle cx="94" cy="24" r="18" fill="rgba(186,230,253,0.18)" />
      <circle cx="24" cy="94" r="14" fill="rgba(186,230,253,0.12)" />

      {/* Ground reflection shadow */}
      <ellipse cx="60" cy="97" rx="40" ry="5" fill="rgba(15,23,42,0.28)" />

      {/* Left tilted glass tube */}
      <g transform="translate(22 30) rotate(-10 12 32)">
        <g clipPath="url(#oa-water-sort-tube1)">
          <rect x="0" y="0" width="24" height="66" fill="rgba(15,23,42,0.24)" />
          <rect x="0" y="45" width="24" height="20" fill="#FB7185" />
          <rect x="0" y="31" width="24" height="14" fill="#FBBF24" />
          <rect x="0" y="19" width="24" height="12" fill="#34D399" />
          <rect x="0" y="19" width="24" height="2" fill="#A7F3D0" />
          <circle cx="8" cy="51" r="1.8" fill="rgba(255,255,255,0.65)" />
          <circle cx="15" cy="37" r="1.5" fill="rgba(255,255,255,0.6)" />
        </g>
        <path
          d="M2 8 H22 V52 A10 10 0 0 1 2 52 Z"
          fill="url(#oa-water-sort-glass)"
          stroke="#E0F2FE"
          strokeWidth="2.4"
        />
        <rect x="0" y="4" width="24" height="5" rx="2.5" fill="#F0F9FF" />
        <line x1="6" y1="13" x2="6" y2="48" stroke="rgba(255,255,255,0.65)" strokeWidth="2.2" strokeLinecap="round" />
      </g>

      {/* Middle upright hero tube */}
      <g transform="translate(48 22)">
        <g clipPath="url(#oa-water-sort-tube2)">
          <rect x="0" y="0" width="24" height="70" fill="rgba(15,23,42,0.24)" />
          <rect x="0" y="48" width="24" height="22" fill="#38BDF8" />
          <rect x="0" y="33" width="24" height="15" fill="#FB7185" />
          <rect x="0" y="18" width="24" height="15" fill="#FBBF24" />
          <rect x="0" y="18" width="24" height="2.2" fill="#FEF08A" />
          <circle cx="15" cy="56" r="2" fill="rgba(255,255,255,0.72)" />
          <circle cx="9" cy="41" r="1.6" fill="rgba(255,255,255,0.65)" />
          <circle cx="14" cy="25" r="1.8" fill="rgba(255,255,255,0.7)" />
        </g>
        <path
          d="M2 8 H22 V56 A10 10 0 0 1 2 56 Z"
          fill="url(#oa-water-sort-glass)"
          stroke="#FFFFFF"
          strokeWidth="2.5"
        />
        <rect x="0" y="4" width="24" height="5" rx="2.5" fill="#FFFFFF" />
        <line x1="6" y1="13" x2="6" y2="52" stroke="rgba(255,255,255,0.72)" strokeWidth="2.3" strokeLinecap="round" />
      </g>

      {/* Right tilted glass tube */}
      <g transform="translate(74 30) rotate(10 12 32)">
        <g clipPath="url(#oa-water-sort-tube3)">
          <rect x="0" y="0" width="24" height="66" fill="rgba(15,23,42,0.24)" />
          <rect x="0" y="44" width="24" height="22" fill="#34D399" />
          <rect x="0" y="30" width="24" height="14" fill="#38BDF8" />
          <rect x="0" y="30" width="24" height="2" fill="#BAE6FD" />
          <circle cx="14" cy="51" r="1.8" fill="rgba(255,255,255,0.68)" />
          <circle cx="9" cy="36" r="1.4" fill="rgba(255,255,255,0.62)" />
        </g>
        <path
          d="M2 8 H22 V52 A10 10 0 0 1 2 52 Z"
          fill="url(#oa-water-sort-glass)"
          stroke="#E0F2FE"
          strokeWidth="2.4"
        />
        <rect x="0" y="4" width="24" height="5" rx="2.5" fill="#F0F9FF" />
        <line x1="6" y1="13" x2="6" y2="48" stroke="rgba(255,255,255,0.65)" strokeWidth="2.2" strokeLinecap="round" />
      </g>

      {/* Floating sparkling droplets above */}
      <circle cx="44" cy="18" r="2.6" fill="#FEF08A" />
      <circle cx="77" cy="20" r="2.2" fill="#A7F3D0" />
      <circle cx="60" cy="15" r="1.8" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );
}
