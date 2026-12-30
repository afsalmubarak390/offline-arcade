import type { GameIconProps } from '@/core/types';

export default function IconCrossSums({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-cross-sums-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="52%" stopColor="#0D9488" />
          <stop offset="100%" stopColor="#065F46" />
        </linearGradient>
        <linearGradient id="oa-cross-sums-clue" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0F766E" />
          <stop offset="100%" stopColor="#064E3B" />
        </linearGradient>
        <linearGradient id="oa-cross-sums-tile" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#D1FAE5" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-cross-sums-bg)" />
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

      {/* Board frame shadow */}
      <rect x="16" y="19" width="88" height="88" rx="15" fill="rgba(2,44,34,0.45)" />
      {/* Board frame */}
      <rect x="16" y="16" width="88" height="88" rx="15" fill="#064E3B" />

      {/* 3x3 Kakuro grid: cell size 26, gap 2, origin (19,19) */}
      {/* (0,0) solid corner cell */}
      <rect x="19" y="19" width="26" height="26" rx="5" fill="#022C22" />
      <path d="M27 32 H37 M32 27 V37" stroke="#10B981" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />

      {/* (0,1) diagonal clue cell: down 16 */}
      <g transform="translate(47 19)">
        <rect width="26" height="26" rx="5" fill="url(#oa-cross-sums-clue)" />
        <line x1="2" y1="2" x2="24" y2="24" stroke="#5EEAD4" strokeWidth="1.6" strokeLinecap="round" />
        <text
          x="8.5"
          y="22.5"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="10.5"
          fontWeight="800"
          fill="#FEF08A"
        >
          16
        </text>
      </g>

      {/* (0,2) diagonal clue cell: down 9 */}
      <g transform="translate(75 19)">
        <rect width="26" height="26" rx="5" fill="url(#oa-cross-sums-clue)" />
        <line x1="2" y1="2" x2="24" y2="24" stroke="#5EEAD4" strokeWidth="1.6" strokeLinecap="round" />
        <text
          x="8"
          y="22.5"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="11"
          fontWeight="800"
          fill="#FFFFFF"
        >
          9
        </text>
      </g>

      {/* (1,0) diagonal clue cell: across 16 */}
      <g transform="translate(19 47)">
        <rect width="26" height="26" rx="5" fill="url(#oa-cross-sums-clue)" />
        <line x1="2" y1="2" x2="24" y2="24" stroke="#5EEAD4" strokeWidth="1.6" strokeLinecap="round" />
        <text
          x="18"
          y="12"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="10.5"
          fontWeight="800"
          fill="#FEF08A"
        >
          16
        </text>
      </g>

      {/* (1,1) white digit tile: 7 */}
      <g transform="translate(47 47)">
        <rect width="26" height="26" rx="5" fill="url(#oa-cross-sums-tile)" />
        <rect x="1.5" y="1.5" width="23" height="9" rx="3.5" fill="rgba(255,255,255,0.65)" />
        <text
          x="13"
          y="19.5"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="18"
          fontWeight="900"
          fill="#065F46"
        >
          7
        </text>
      </g>

      {/* (1,2) white digit tile: 9 */}
      <g transform="translate(75 47)">
        <rect width="26" height="26" rx="5" fill="url(#oa-cross-sums-tile)" />
        <rect x="1.5" y="1.5" width="23" height="9" rx="3.5" fill="rgba(255,255,255,0.65)" />
        <text
          x="13"
          y="19.5"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="18"
          fontWeight="900"
          fill="#0F766E"
        >
          9
        </text>
      </g>

      {/* (2,0) diagonal clue cell: across 9 */}
      <g transform="translate(19 75)">
        <rect width="26" height="26" rx="5" fill="url(#oa-cross-sums-clue)" />
        <line x1="2" y1="2" x2="24" y2="24" stroke="#5EEAD4" strokeWidth="1.6" strokeLinecap="round" />
        <text
          x="18.5"
          y="12"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="11"
          fontWeight="800"
          fill="#FFFFFF"
        >
          9
        </text>
      </g>

      {/* (2,1) white digit tile: 9 */}
      <g transform="translate(47 75)">
        <rect width="26" height="26" rx="5" fill="url(#oa-cross-sums-tile)" />
        <rect x="1.5" y="1.5" width="23" height="9" rx="3.5" fill="rgba(255,255,255,0.65)" />
        <text
          x="13"
          y="19.5"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="18"
          fontWeight="900"
          fill="#0F766E"
        >
          9
        </text>
      </g>

      {/* (2,2) dark corner */}
      <rect x="75" y="75" width="26" height="26" rx="5" fill="#022C22" />
      <circle cx="88" cy="88" r="5" fill="#10B981" opacity="0.28" />
      <circle cx="88" cy="88" r="2.2" fill="#5EEAD4" opacity="0.8" />
    </svg>
  );
}
