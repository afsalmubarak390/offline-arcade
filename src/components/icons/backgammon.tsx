import type { GameIconProps } from '@/core/types';

export default function IconBackgammon({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-backgammon-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#92400E" />
          <stop offset="52%" stopColor="#78350F" />
          <stop offset="100%" stopColor="#3B1A06" />
        </linearGradient>
        <linearGradient id="oa-backgammon-felt" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#14532D" />
          <stop offset="100%" stopColor="#052E16" />
        </linearGradient>
        <linearGradient id="oa-backgammon-die" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F1F5F9" />
        </linearGradient>
        <clipPath id="oa-backgammon-inner">
          <rect x="20" y="20" width="80" height="80" rx="10" />
        </clipPath>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-backgammon-bg)" />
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

      {/* Wooden board frame */}
      <rect x="16" y="18" width="88" height="88" rx="14" fill="rgba(20,8,2,0.5)" />
      <rect x="16" y="16" width="88" height="88" rx="14" fill="#451A03" stroke="#D97706" strokeWidth="1.8" />

      {/* Green felt interior with alternating ivory/terracotta points */}
      <g clipPath="url(#oa-backgammon-inner)">
        <rect x="20" y="20" width="80" height="80" fill="url(#oa-backgammon-felt)" />

        {/* Top 4 triangles */}
        <polygon points="20,20 40,20 30,54" fill="#FEF3C7" />
        <polygon points="40,20 60,20 50,54" fill="#EA580C" />
        <polygon points="60,20 80,20 70,54" fill="#FEF3C7" />
        <polygon points="80,20 100,20 90,54" fill="#EA580C" />

        {/* Bottom 4 triangles */}
        <polygon points="20,100 40,100 30,66" fill="#EA580C" />
        <polygon points="40,100 60,100 50,66" fill="#FEF3C7" />
        <polygon points="60,100 80,100 70,66" fill="#EA580C" />
        <polygon points="80,100 100,100 90,66" fill="#FEF3C7" />

        {/* Stacked checkers on top points */}
        <circle cx="30" cy="27" r="6.5" fill="#1C1917" stroke="#78716C" strokeWidth="1.2" />
        <circle cx="30" cy="37" r="6.5" fill="#1C1917" stroke="#78716C" strokeWidth="1.2" />
        <circle cx="90" cy="27" r="6.5" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.2" />

        {/* Stacked checkers on bottom points */}
        <circle cx="30" cy="93" r="6.5" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.2" />
        <circle cx="90" cy="93" r="6.5" fill="#1C1917" stroke="#78716C" strokeWidth="1.2" />
        <circle cx="90" cy="83" r="6.5" fill="#1C1917" stroke="#78716C" strokeWidth="1.2" />
      </g>

      {/* Center vertical hinge line subtle */}
      <line x1="60" y1="20" x2="60" y2="100" stroke="rgba(69,26,3,0.45)" strokeWidth="2" />

      {/* Hero Die 1: 5 (left center) */}
      <g transform="translate(33 49) rotate(-14 13 13)">
        <rect x="0" y="2.5" width="26" height="26" rx="5.5" fill="rgba(0,0,0,0.4)" />
        <rect width="26" height="26" rx="5.5" fill="url(#oa-backgammon-die)" stroke="#CBD5E1" strokeWidth="1" />
        <circle cx="7" cy="7" r="2.3" fill="#0F172A" />
        <circle cx="19" cy="7" r="2.3" fill="#0F172A" />
        <circle cx="13" cy="13" r="2.3" fill="#DC2626" />
        <circle cx="7" cy="19" r="2.3" fill="#0F172A" />
        <circle cx="19" cy="19" r="2.3" fill="#0F172A" />
      </g>

      {/* Hero Die 2: 3 (right center) */}
      <g transform="translate(61 46) rotate(12 13 13)">
        <rect x="0" y="2.5" width="26" height="26" rx="5.5" fill="rgba(0,0,0,0.4)" />
        <rect width="26" height="26" rx="5.5" fill="url(#oa-backgammon-die)" stroke="#CBD5E1" strokeWidth="1" />
        <circle cx="7" cy="7" r="2.3" fill="#0F172A" />
        <circle cx="13" cy="13" r="2.3" fill="#0F172A" />
        <circle cx="19" cy="19" r="2.3" fill="#0F172A" />
      </g>
    </svg>
  );
}
