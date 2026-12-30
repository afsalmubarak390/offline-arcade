import type { GameIconProps } from '@/core/types';

export default function IconChess({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-chess-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3F3F46" />
          <stop offset="52%" stopColor="#27272A" />
          <stop offset="100%" stopColor="#18181B" />
        </linearGradient>
        <linearGradient id="oa-chess-ivory" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="60%" stopColor="#F4EFE6" />
          <stop offset="100%" stopColor="#D6CFC2" />
        </linearGradient>
        <linearGradient id="oa-chess-gold" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <clipPath id="oa-chess-board-clip">
          <rect x="16" y="16" width="88" height="88" rx="16" />
        </clipPath>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-chess-bg)" />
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

      {/* Subtle diagonal checkerboard texture */}
      <g clipPath="url(#oa-chess-board-clip)" opacity="0.24">
        <rect x="16" y="16" width="88" height="88" fill="#09090B" />
        <g transform="rotate(45 60 60)" fill="#71717A">
          <rect x="10" y="10" width="24" height="24" />
          <rect x="58" y="10" width="24" height="24" />
          <rect x="34" y="34" width="24" height="24" />
          <rect x="82" y="34" width="24" height="24" />
          <rect x="10" y="58" width="24" height="24" />
          <rect x="58" y="58" width="24" height="24" />
          <rect x="34" y="82" width="24" height="24" />
        </g>
      </g>
      <rect
        x="16"
        y="16"
        width="88"
        height="88"
        rx="16"
        fill="none"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="1.5"
      />

      {/* Gold-rimmed king crown (upper-right hero badge) */}
      <g transform="translate(80 35) rotate(12)">
        <path
          d="M-15 11 L-17 -5 L-7 3 L0 -12 L7 3 L17 -5 L15 11 Z"
          transform="translate(0 2.5)"
          fill="rgba(9,9,11,0.5)"
        />
        <path
          d="M-15 11 L-17 -5 L-7 3 L0 -12 L7 3 L17 -5 L15 11 Z"
          fill="url(#oa-chess-gold)"
          stroke="#FEF9C3"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <rect x="-15" y="11" width="30" height="5" rx="2" fill="#D97706" stroke="#FEF08A" strokeWidth="1" />
        <circle cx="-17" cy="-6" r="2.4" fill="#FEF08A" />
        <circle cx="0" cy="-13" r="2.8" fill="#FEF08A" />
        <circle cx="17" cy="-6" r="2.4" fill="#FEF08A" />
        <circle cx="0" cy="6" r="2.2" fill="#FFFFFF" opacity="0.8" />
      </g>

      {/* Minimalist ivory knight silhouette */}
      <g transform="translate(50 61)">
        {/* Shadow */}
        <path
          d="M-21 31 H21 V26 L16 21 C18 7 19 -8 11 -21 C6 -29 -2 -31 -7 -27 L-9 -34 L-15 -26 C-21 -21 -27 -11 -29 -4 L-23 3 L-11 -2 L-16 14 L-21 21 Z"
          transform="translate(0 3)"
          fill="rgba(9,9,11,0.55)"
        />
        {/* Sculpted ivory body */}
        <path
          d="M-20 31 H20 V26 L15 21 C17 7 18 -8 10 -21 C5 -29 -2 -31 -7 -27 L-9 -33 L-14 -25 C-20 -20 -26 -11 -28 -4 L-22 3 L-10 -2 L-15 14 L-20 21 Z"
          fill="url(#oa-chess-ivory)"
          stroke="#52525B"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Subtle mane curve */}
        <path
          d="M-1 -26 C8 -15 10 0 8 18"
          fill="none"
          stroke="#A8A29E"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* Crisp eye */}
        <circle cx="-13" cy="-16" r="2" fill="#27272A" />
        {/* Pedestal base band */}
        <rect x="-23" y="29" width="46" height="8" rx="3" fill="url(#oa-chess-gold)" stroke="#FEF9C3" strokeWidth="1.2" />
        <rect x="-20" y="30.5" width="40" height="2" rx="1" fill="rgba(255,255,255,0.4)" />
      </g>
    </svg>
  );
}
