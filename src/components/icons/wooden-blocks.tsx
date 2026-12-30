import type { GameIconProps } from '@/core/types';

export default function IconWoodenBlocks({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-wooden-blocks-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#B45309" />
          <stop offset="52%" stopColor="#92400E" />
          <stop offset="100%" stopColor="#451A03" />
        </linearGradient>
        <linearGradient id="oa-wooden-blocks-tray" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#3B1A08" />
          <stop offset="100%" stopColor="#271004" />
        </linearGradient>
        <linearGradient id="oa-wooden-blocks-light" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FCD34D" />
          <stop offset="50%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="oa-wooden-blocks-med" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FDBA74" />
          <stop offset="55%" stopColor="#C2410C" />
          <stop offset="100%" stopColor="#9A3412" />
        </linearGradient>
        <linearGradient id="oa-wooden-blocks-cream" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-wooden-blocks-bg)" />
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

      {/* Recessed wooden tray */}
      <rect x="16" y="18" width="88" height="88" rx="15" fill="rgba(20,8,2,0.5)" />
      <rect x="16" y="16" width="88" height="88" rx="15" fill="url(#oa-wooden-blocks-tray)" />
      <rect
        x="17"
        y="17"
        width="86"
        height="86"
        rx="14"
        fill="none"
        stroke="#78350F"
        strokeWidth="2"
      />

      {/* Empty slot outlines (3x3 layout, cell 25, gap 2.5, start 20) */}
      <rect x="75" y="20" width="25" height="25" rx="4" fill="#451A03" opacity="0.7" />
      <rect x="47.5" y="47.5" width="25" height="25" rx="4" fill="#451A03" opacity="0.7" />

      {/* Top horizontal plank (0,0) + (0,1) */}
      <g transform="translate(20 20)">
        <rect width="25" height="25" rx="4" fill="url(#oa-wooden-blocks-light)" />
        <path d="M4 9 Q12 7 21 9" stroke="rgba(120,53,15,0.28)" strokeWidth="1.4" fill="none" />
        <path d="M4 16 Q13 18 21 15" stroke="rgba(120,53,15,0.24)" strokeWidth="1.4" fill="none" />
        <rect x="1.5" y="1.5" width="22" height="5" rx="2.5" fill="rgba(255,255,255,0.38)" />

        <rect x="27.5" y="0" width="25" height="25" rx="4" fill="url(#oa-wooden-blocks-light)" />
        <path d="M31 10 Q40 12 49 9" stroke="rgba(120,53,15,0.28)" strokeWidth="1.4" fill="none" />
        <path d="M31 17 Q39 15 49 18" stroke="rgba(120,53,15,0.22)" strokeWidth="1.4" fill="none" />
        <rect x="29" y="1.5" width="22" height="5" rx="2.5" fill="rgba(255,255,255,0.38)" />
      </g>

      {/* Left vertical plank (1,0) + (2,0) */}
      <g transform="translate(20 47.5)">
        <rect width="25" height="25" rx="4" fill="url(#oa-wooden-blocks-med)" />
        <path d="M8 4 Q10 12 8 21" stroke="rgba(67,20,7,0.32)" strokeWidth="1.4" fill="none" />
        <path d="M16 4 Q14 13 17 21" stroke="rgba(67,20,7,0.24)" strokeWidth="1.4" fill="none" />
        <rect x="1.5" y="1.5" width="22" height="5" rx="2.5" fill="rgba(255,255,255,0.3)" />

        <rect y="27.5" width="25" height="25" rx="4" fill="url(#oa-wooden-blocks-med)" />
        <path d="M9 32 Q7 40 9 48" stroke="rgba(67,20,7,0.32)" strokeWidth="1.4" fill="none" />
        <path d="M16 32 Q18 39 16 48" stroke="rgba(67,20,7,0.24)" strokeWidth="1.4" fill="none" />
        <rect x="1.5" y="29" width="22" height="5" rx="2.5" fill="rgba(255,255,255,0.3)" />
      </g>

      {/* Right-lower interlocking L plank: (1,2), (2,2), (2,1) */}
      <g transform="translate(47.5 47.5)">
        <rect x="27.5" y="0" width="25" height="25" rx="4" fill="url(#oa-wooden-blocks-cream)" />
        <path d="M31 10 Q40 8 49 11" stroke="rgba(120,53,15,0.24)" strokeWidth="1.4" fill="none" />
        <rect x="29" y="1.5" width="22" height="5" rx="2.5" fill="rgba(255,255,255,0.42)" />

        <rect x="27.5" y="27.5" width="25" height="25" rx="4" fill="url(#oa-wooden-blocks-cream)" />
        <path d="M31 38 Q40 40 49 37" stroke="rgba(120,53,15,0.24)" strokeWidth="1.4" fill="none" />
        <rect x="29" y="29" width="22" height="5" rx="2.5" fill="rgba(255,255,255,0.42)" />

        <rect x="0" y="27.5" width="25" height="25" rx="4" fill="url(#oa-wooden-blocks-cream)" />
        <path d="M4 37 Q13 35 21 38" stroke="rgba(120,53,15,0.24)" strokeWidth="1.4" fill="none" />
        <rect x="1.5" y="29" width="22" height="5" rx="2.5" fill="rgba(255,255,255,0.42)" />
      </g>

      {/* Highlighted dashed target slot center (1,1) */}
      <rect
        x="50"
        y="50"
        width="20"
        height="20"
        rx="3"
        fill="rgba(253,224,71,0.16)"
        stroke="#FCD34D"
        strokeWidth="1.6"
        strokeDasharray="3.5 2.5"
      />
    </svg>
  );
}
