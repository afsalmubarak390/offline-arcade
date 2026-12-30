import type { GameIconProps } from '@/core/types';

export default function IconMinesweeper({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-minesweeper-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="52%" stopColor="#334155" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <linearGradient id="oa-minesweeper-bevel" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <radialGradient id="oa-minesweeper-sphere" cx="35%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#64748B" />
          <stop offset="45%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#020617" />
        </radialGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-minesweeper-bg)" />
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

      {/* Board recess */}
      <rect x="16" y="16" width="88" height="88" rx="14" fill="#0F172A" opacity="0.55" />

      {/* Row 0 */}
      {/* (0,0) beveled covered tile */}
      <g transform="translate(19 19)">
        <rect width="25" height="25" rx="4" fill="#475569" />
        <rect x="1" y="1" width="23" height="23" rx="3" fill="url(#oa-minesweeper-bevel)" />
        <rect x="3" y="3" width="19" height="19" rx="2" fill="#64748B" />
      </g>

      {/* (0,1) revealed tile with "2" */}
      <g transform="translate(47.5 19)">
        <rect width="25" height="25" rx="4" fill="#CBD5E1" />
        <rect x="1.5" y="1.5" width="22" height="22" rx="3" fill="#E2E8F0" />
        <text
          x="12.5"
          y="19"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="18"
          fontWeight="900"
          fill="#15803D"
        >
          2
        </text>
      </g>

      {/* (0,2) beveled tile with crimson flag */}
      <g transform="translate(76 19)">
        <rect width="25" height="25" rx="4" fill="url(#oa-minesweeper-bevel)" />
        <rect x="3" y="3" width="19" height="19" rx="2" fill="#64748B" />
        <rect x="10.5" y="5" width="2.2" height="14" rx="1" fill="#0F172A" />
        <rect x="7" y="18" width="9.5" height="2.6" rx="1.2" fill="#0F172A" />
        <path d="M12.5 5.2 L21.2 9.2 L12.5 13 Z" fill="#EF4444" />
        <path d="M12.5 5.2 L18 7.7 L12.5 8.8 Z" fill="#FCA5A5" opacity="0.6" />
      </g>

      {/* Row 1 */}
      {/* (1,0) revealed blank */}
      <rect x="19" y="47.5" width="25" height="25" rx="4" fill="#CBD5E1" opacity="0.92" />

      {/* (1,1) crimson alert revealed tile with 8-spike mine */}
      <rect x="47.5" y="47.5" width="25" height="25" rx="4" fill="#DC2626" opacity="0.28" />
      <rect x="47.5" y="47.5" width="25" height="25" rx="4" fill="none" stroke="#EF4444" strokeWidth="1.5" opacity="0.7" />

      {/* (1,2) covered tile */}
      <g transform="translate(76 47.5)">
        <rect width="25" height="25" rx="4" fill="url(#oa-minesweeper-bevel)" />
        <rect x="3" y="3" width="19" height="19" rx="2" fill="#64748B" />
      </g>

      {/* Row 2 */}
      {/* (2,0) covered tile */}
      <g transform="translate(19 76)">
        <rect width="25" height="25" rx="4" fill="url(#oa-minesweeper-bevel)" />
        <rect x="3" y="3" width="19" height="19" rx="2" fill="#64748B" />
      </g>

      {/* (2,1) covered tile */}
      <g transform="translate(47.5 76)">
        <rect width="25" height="25" rx="4" fill="url(#oa-minesweeper-bevel)" />
        <rect x="3" y="3" width="19" height="19" rx="2" fill="#64748B" />
      </g>

      {/* (2,2) revealed tile with subtle "1" */}
      <g transform="translate(76 76)">
        <rect width="25" height="25" rx="4" fill="#CBD5E1" />
        <rect x="1.5" y="1.5" width="22" height="22" rx="3" fill="#E2E8F0" />
        <text
          x="12.5"
          y="19"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="17"
          fontWeight="900"
          fill="#2563EB"
        >
          1
        </text>
      </g>

      {/* Hero 8-spike sphere mine centered boldly over (1,1) */}
      <g transform="translate(60 60)">
        <circle cx="0" cy="2" r="20" fill="rgba(2,6,23,0.42)" />
        {/* 8 spikes */}
        <line x1="0" y1="-22" x2="0" y2="22" stroke="#0F172A" strokeWidth="4.6" strokeLinecap="round" />
        <line x1="-22" y1="0" x2="22" y2="0" stroke="#0F172A" strokeWidth="4.6" strokeLinecap="round" />
        <line x1="-15.5" y1="-15.5" x2="15.5" y2="15.5" stroke="#0F172A" strokeWidth="4.2" strokeLinecap="round" />
        <line x1="15.5" y1="-15.5" x2="-15.5" y2="15.5" stroke="#0F172A" strokeWidth="4.2" strokeLinecap="round" />
        {/* Main glossy sphere */}
        <circle cx="0" cy="0" r="14.5" fill="url(#oa-minesweeper-sphere)" />
        {/* Danger ring dot */}
        <circle cx="0" cy="0" r="3" fill="#EF4444" opacity="0.88" />
        {/* Crisp white specular glint */}
        <circle cx="-5.5" cy="-5.5" r="3.6" fill="#FFFFFF" opacity="0.85" />
        <circle cx="-2.2" cy="-8.2" r="1.4" fill="#FFFFFF" opacity="0.65" />
      </g>
    </svg>
  );
}
