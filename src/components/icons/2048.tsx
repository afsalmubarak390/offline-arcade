import type { GameIconProps } from '@/core/types';

export default function Icon2048({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-2048-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="52%" stopColor="#EA580C" />
          <stop offset="100%" stopColor="#C2410C" />
        </linearGradient>
        <linearGradient id="oa-2048-tray" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#9A3412" />
          <stop offset="100%" stopColor="#7C2D12" />
        </linearGradient>
        <linearGradient id="oa-2048-t2" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="100%" stopColor="#FDE68A" />
        </linearGradient>
        <linearGradient id="oa-2048-t4" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FED7AA" />
          <stop offset="100%" stopColor="#FDBA74" />
        </linearGradient>
        <linearGradient id="oa-2048-t8" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id="oa-2048-hero" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="48%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-2048-bg)" />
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

      {/* Ambient corner highlight */}
      <circle cx="96" cy="24" r="22" fill="rgba(254,240,138,0.18)" />

      {/* Board tray */}
      <rect x="16" y="18" width="88" height="88" rx="16" fill="rgba(67,20,7,0.38)" />
      <rect x="16" y="16" width="88" height="88" rx="16" fill="url(#oa-2048-tray)" />
      <rect
        x="16.75"
        y="16.75"
        width="86.5"
        height="86.5"
        rx="15.25"
        fill="none"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="1.5"
      />

      {/* Tile 2 (top-left) */}
      <g transform="translate(22 22)">
        <rect y="2" width="35" height="35" rx="8" fill="#B45309" opacity="0.55" />
        <rect width="35" height="35" rx="8" fill="url(#oa-2048-t2)" />
        <rect x="2" y="2" width="31" height="14" rx="6" fill="rgba(255,255,255,0.55)" />
        <text
          x="17.5"
          y="25.5"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="22"
          fontWeight="800"
          fill="#78350F"
        >
          2
        </text>
      </g>

      {/* Tile 4 (top-right) */}
      <g transform="translate(63 22)">
        <rect y="2" width="35" height="35" rx="8" fill="#9A3412" opacity="0.55" />
        <rect width="35" height="35" rx="8" fill="url(#oa-2048-t4)" />
        <rect x="2" y="2" width="31" height="14" rx="6" fill="rgba(255,255,255,0.45)" />
        <text
          x="17.5"
          y="25.5"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="22"
          fontWeight="800"
          fill="#7C2D12"
        >
          4
        </text>
      </g>

      {/* Tile 8 (bottom-left) */}
      <g transform="translate(22 63)">
        <rect y="2" width="35" height="35" rx="8" fill="#7C2D12" opacity="0.65" />
        <rect width="35" height="35" rx="8" fill="url(#oa-2048-t8)" />
        <rect x="2" y="2" width="31" height="14" rx="6" fill="rgba(255,255,255,0.28)" />
        <text
          x="17.5"
          y="25.5"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="22"
          fontWeight="800"
          fill="#FFFFFF"
        >
          8
        </text>
      </g>

      {/* Hero Tile 2048 (bottom-right) */}
      <g transform="translate(61 61)">
        <rect y="2.5" width="39" height="39" rx="9" fill="#92400E" opacity="0.7" />
        <rect width="39" height="39" rx="9" fill="url(#oa-2048-hero)" stroke="#FEF9C3" strokeWidth="1.5" />
        <rect x="2.5" y="2.5" width="34" height="15" rx="6.5" fill="rgba(255,255,255,0.48)" />
        <text
          x="19.5"
          y="24.5"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="13.5"
          fontWeight="900"
          letterSpacing="-0.5"
          fill="#78350F"
        >
          2048
        </text>
        {/* Crisp star glint */}
        <path
          d="M33 4 L34 7 L37 8 L34 9 L33 12 L32 9 L29 8 L32 7 Z"
          fill="#FFFFFF"
        />
      </g>
    </svg>
  );
}
