import type { GameIconProps } from '@/core/types';

export default function IconMancala({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-mancala-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#C2410C" />
          <stop offset="52%" stopColor="#9A3412" />
          <stop offset="100%" stopColor="#7C2D12" />
        </linearGradient>
        <linearGradient id="oa-mancala-wood" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="18%" stopColor="#D97706" />
          <stop offset="85%" stopColor="#92400E" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <linearGradient id="oa-mancala-pit" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#271004" />
          <stop offset="100%" stopColor="#5C240E" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-mancala-bg)" />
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

      {/* Ambient highlight */}
      <ellipse cx="60" cy="30" rx="38" ry="18" fill="rgba(254,240,138,0.14)" />

      {/* Board shadow */}
      <rect x="14" y="37" width="92" height="54" rx="18" fill="rgba(41,14,4,0.48)" />

      {/* Carved wooden tray */}
      <rect x="14" y="33" width="92" height="54" rx="18" fill="url(#oa-mancala-wood)" stroke="#FDE68A" strokeWidth="1.2" />
      <rect x="17" y="35.5" width="86" height="6" rx="3" fill="rgba(255,255,255,0.24)" />

      {/* Left oval store (Kalah) */}
      <rect x="19" y="39" width="14" height="42" rx="7" fill="url(#oa-mancala-pit)" />
      <circle cx="24" cy="49" r="3.4" fill="#22D3EE" />
      <circle cx="23" cy="48" r="1.1" fill="#FFFFFF" opacity="0.8" />
      <circle cx="28" cy="56" r="3.4" fill="#FB7185" />
      <circle cx="27" cy="55" r="1.1" fill="#FFFFFF" opacity="0.8" />
      <circle cx="24" cy="64" r="3.4" fill="#A3E635" />
      <circle cx="23" cy="63" r="1.1" fill="#FFFFFF" opacity="0.8" />
      <circle cx="27.5" cy="72" r="3.2" fill="#FBBF24" />

      {/* Right oval store (Kalah) */}
      <rect x="87" y="39" width="14" height="42" rx="7" fill="url(#oa-mancala-pit)" />
      <circle cx="94" cy="48" r="3.4" fill="#C084FC" />
      <circle cx="93" cy="47" r="1.1" fill="#FFFFFF" opacity="0.8" />
      <circle cx="91.5" cy="58" r="3.3" fill="#38BDF8" />
      <circle cx="95.5" cy="65" r="3.3" fill="#FDE047" />
      <circle cx="94.5" cy="64" r="1" fill="#FFFFFF" opacity="0.8" />
      <circle cx="92" cy="73" r="3.2" fill="#34D399" />

      {/* 2x3 Center circular pits */}
      {/* Top row */}
      <circle cx="43" cy="49" r="8.2" fill="url(#oa-mancala-pit)" />
      <circle cx="60" cy="49" r="8.2" fill="url(#oa-mancala-pit)" />
      <circle cx="77" cy="49" r="8.2" fill="url(#oa-mancala-pit)" />

      {/* Bottom row */}
      <circle cx="43" cy="71" r="8.2" fill="url(#oa-mancala-pit)" />
      <circle cx="60" cy="71" r="8.2" fill="url(#oa-mancala-pit)" />
      <circle cx="77" cy="71" r="8.2" fill="url(#oa-mancala-pit)" />

      {/* Glass pebbles inside top pits */}
      <g>
        {/* Top-left */}
        <circle cx="40.5" cy="48" r="3.5" fill="#F43F5E" />
        <circle cx="39.5" cy="46.8" r="1.2" fill="#FFFFFF" opacity="0.85" />
        <circle cx="45.5" cy="51.2" r="3.4" fill="#38BDF8" />
        <circle cx="44.5" cy="50" r="1.1" fill="#FFFFFF" opacity="0.85" />

        {/* Top-mid */}
        <circle cx="58" cy="47.5" r="3.4" fill="#34D399" />
        <circle cx="57" cy="46.3" r="1.1" fill="#FFFFFF" opacity="0.85" />
        <circle cx="62.8" cy="51" r="3.4" fill="#FACC15" />
        <circle cx="61.8" cy="49.8" r="1.1" fill="#FFFFFF" opacity="0.85" />

        {/* Top-right */}
        <circle cx="75.2" cy="49.5" r="3.4" fill="#A78BFA" />
        <circle cx="74.2" cy="48.3" r="1.1" fill="#FFFFFF" opacity="0.85" />
        <circle cx="80" cy="47.5" r="3.3" fill="#FB923C" />
        <circle cx="79" cy="46.4" r="1.1" fill="#FFFFFF" opacity="0.85" />
      </g>

      {/* Glass pebbles inside bottom pits */}
      <g>
        {/* Bottom-left */}
        <circle cx="41" cy="71.5" r="3.4" fill="#2DD4BF" />
        <circle cx="40" cy="70.3" r="1.1" fill="#FFFFFF" opacity="0.85" />
        <circle cx="45.8" cy="69.5" r="3.4" fill="#FDE047" />
        <circle cx="44.8" cy="68.4" r="1.1" fill="#FFFFFF" opacity="0.85" />

        {/* Bottom-mid */}
        <circle cx="58" cy="72.5" r="3.5" fill="#FB7185" />
        <circle cx="57" cy="71.3" r="1.2" fill="#FFFFFF" opacity="0.85" />
        <circle cx="63" cy="69.8" r="3.4" fill="#E0F2FE" />
        <circle cx="62" cy="68.7" r="1.1" fill="#FFFFFF" opacity="0.85" />

        {/* Bottom-right */}
        <circle cx="75" cy="70" r="3.4" fill="#84CC16" />
        <circle cx="74" cy="68.9" r="1.1" fill="#FFFFFF" opacity="0.85" />
        <circle cx="79.5" cy="72.8" r="3.4" fill="#22D3EE" />
        <circle cx="78.5" cy="71.7" r="1.1" fill="#FFFFFF" opacity="0.85" />
      </g>

      {/* Sowing motion arc with floating glass pebble above board */}
      <path
        d="M43 32 Q60 17 77 32"
        fill="none"
        stroke="#FEF08A"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray="3.5 3.5"
      />
      <circle cx="60" cy="21" r="4.6" fill="#22D3EE" stroke="#FFFFFF" strokeWidth="1.2" />
      <circle cx="58.5" cy="19.5" r="1.5" fill="#FFFFFF" opacity="0.9" />
    </svg>
  );
}
