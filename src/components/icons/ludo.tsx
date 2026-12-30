import type { GameIconProps } from '@/core/types';

export default function IconLudo({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-ludo-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="52%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </linearGradient>
        <linearGradient id="oa-ludo-board" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-ludo-bg)" />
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

      {/* Board shadow */}
      <rect x="16" y="19" width="88" height="88" rx="18" fill="rgba(15,23,42,0.4)" />
      {/* White cross-lane board base */}
      <rect x="16" y="16" width="88" height="88" rx="18" fill="url(#oa-ludo-board)" />

      {/* Four colored quadrant yards */}
      <rect x="20" y="20" width="33" height="33" rx="11" fill="#EF4444" />
      <rect x="67" y="20" width="33" height="33" rx="11" fill="#22C55E" />
      <rect x="20" y="67" width="33" height="33" rx="11" fill="#3B82F6" />
      <rect x="67" y="67" width="33" height="33" rx="11" fill="#F59E0B" />

      {/* Inner soft white home yard circles */}
      <rect x="24" y="24" width="25" height="25" rx="7" fill="rgba(255,255,255,0.9)" />
      <rect x="71" y="24" width="25" height="25" rx="7" fill="rgba(255,255,255,0.9)" />
      <rect x="24" y="71" width="25" height="25" rx="7" fill="rgba(255,255,255,0.9)" />
      <rect x="71" y="71" width="25" height="25" rx="7" fill="rgba(255,255,255,0.9)" />

      {/* Cross path colored center strips */}
      <rect x="55" y="22" width="10" height="25" rx="2" fill="#22C55E" opacity="0.28" />
      <rect x="55" y="73" width="10" height="25" rx="2" fill="#3B82F6" opacity="0.28" />
      <rect x="22" y="55" width="25" height="10" rx="2" fill="#EF4444" opacity="0.28" />
      <rect x="73" y="55" width="25" height="10" rx="2" fill="#F59E0B" opacity="0.28" />

      {/* Center triangles + crisp white star medallion */}
      <g transform="translate(60 60)">
        <polygon points="-13,-13 13,-13 0,0" fill="#22C55E" />
        <polygon points="13,-13 13,13 0,0" fill="#F59E0B" />
        <polygon points="13,13 -13,13 0,0" fill="#3B82F6" />
        <polygon points="-13,13 -13,-13 0,0" fill="#EF4444" />
        <path
          d="M0 -8.5 L2.4 -2.8 L8.5 -2.2 L3.8 1.9 L5.2 8 L0 4.8 L-5.2 8 L-3.8 1.9 L-8.5 -2.2 L-2.4 -2.8 Z"
          fill="#FFFFFF"
        />
      </g>

      {/* 4 Teardrop Pawns */}
      {/* Red pawn (top-left) */}
      <g transform="translate(36.5 36.5)">
        <path d="M0 -9 C6 -9 8 -3 5 3 L0 10 L-5 3 C-8 -3 -6 -9 0 -9 Z" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.6" />
        <circle cx="-2" cy="-3.5" r="2" fill="#FCA5A5" />
      </g>
      {/* Green pawn (top-right) */}
      <g transform="translate(83.5 36.5)">
        <path d="M0 -9 C6 -9 8 -3 5 3 L0 10 L-5 3 C-8 -3 -6 -9 0 -9 Z" fill="#16A34A" stroke="#FFFFFF" strokeWidth="1.6" />
        <circle cx="-2" cy="-3.5" r="2" fill="#86EFAC" />
      </g>
      {/* Blue pawn (bottom-left) */}
      <g transform="translate(36.5 83.5)">
        <path d="M0 -9 C6 -9 8 -3 5 3 L0 10 L-5 3 C-8 -3 -6 -9 0 -9 Z" fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.6" />
        <circle cx="-2" cy="-3.5" r="2" fill="#93C5FD" />
      </g>
      {/* Amber pawn (bottom-right) */}
      <g transform="translate(83.5 83.5)">
        <path d="M0 -9 C6 -9 8 -3 5 3 L0 10 L-5 3 C-8 -3 -6 -9 0 -9 Z" fill="#D97706" stroke="#FFFFFF" strokeWidth="1.6" />
        <circle cx="-2" cy="-3.5" r="2" fill="#FDE68A" />
      </g>
    </svg>
  );
}
