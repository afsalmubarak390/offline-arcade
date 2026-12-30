import type { GameIconProps } from '@/core/types';

export default function IconSoccerPool({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-soccer-pool-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#16A34A" />
          <stop offset="55%" stopColor="#15803D" />
          <stop offset="100%" stopColor="#14532D" />
        </linearGradient>
        <radialGradient id="oa-soccer-pool-glow" cx="50%" cy="22%" r="68%">
          <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#14532D" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="oa-soccer-pool-puck" cx="35%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="55%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </radialGradient>
        <radialGradient id="oa-soccer-pool-ball" cx="34%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#F1F5F9" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </radialGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-soccer-pool-bg)" />
      <rect width="120" height="120" rx="26" fill="url(#oa-soccer-pool-glow)" />

      {/* Pitch mowing stripes */}
      <g fill="#FFFFFF" fillOpacity="0.06">
        <rect x="16" y="34" width="88" height="14" />
        <rect x="16" y="62" width="88" height="14" />
        <rect x="16" y="90" width="88" height="14" />
      </g>

      {/* Overhead pitch markings */}
      <g fill="none" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="2.2">
        <rect x="17" y="21" width="86" height="82" rx="10" />
        {/* Penalty box */}
        <rect x="36" y="21" width="48" height="22" />
        {/* Penalty arc */}
        <path d="M47 43 A14 10 0 0 0 73 43" />
        {/* Midline & center circle */}
        <line x1="17" y1="88" x2="103" y2="88" strokeOpacity="0.35" />
        <circle cx="60" cy="88" r="14" strokeOpacity="0.35" />
      </g>

      {/* White goal net arc at top */}
      <g>
        <path d="M40 21 L40 15 Q40 12 43 12 L77 12 Q80 12 80 15 L80 21 Z" fill="#FFFFFF" fillOpacity="0.22" stroke="#FFFFFF" strokeWidth="2.6" strokeLinejoin="round" />
        <g stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="1">
          <line x1="48" y1="12" x2="48" y2="21" />
          <line x1="56" y1="12" x2="56" y2="21" />
          <line x1="64" y1="12" x2="64" y2="21" />
          <line x1="72" y1="12" x2="72" y2="21" />
          <line x1="40" y1="16.5" x2="80" y2="16.5" />
        </g>
      </g>

      {/* Aiming dotted shot path */}
      <line x1="46" y1="76" x2="70" y2="49" stroke="#FEF08A" strokeWidth="2.8" strokeDasharray="3 5" strokeLinecap="round" />
      <polygon points="73,45 64,47 70,54" fill="#FEF08A" />

      {/* Classic football near penalty spot */}
      <g transform="translate(76, 44)">
        <circle cx="0" cy="3" r="13.5" fill="#052E16" fillOpacity="0.4" />
        <circle cx="0" cy="0" r="13.5" fill="url(#oa-soccer-pool-ball)" stroke="#1E293B" strokeWidth="1.2" />
        {/* Center pentagon */}
        <polygon points="0,-5 4.8,-1.5 3,4.2 -3,4.2 -4.8,-1.5" fill="#0F172A" />
        {/* Connecting panel seams */}
        <g stroke="#0F172A" strokeWidth="1.3">
          <line x1="0" y1="-5" x2="0" y2="-11" />
          <line x1="4.8" y1="-1.5" x2="10.5" y2="-3.5" />
          <line x1="3" y1="4.2" x2="7" y2="9" />
          <line x1="-3" y1="4.2" x2="-7" y2="9" />
          <line x1="-4.8" y1="-1.5" x2="-10.5" y2="-3.5" />
        </g>
        {/* Outer edge dark patches */}
        <path d="M-3 -12.5 L0 -10 L3 -12.5" fill="#0F172A" />
        <path d="M10.5 -5.5 L10 -2 L13 -1" fill="#0F172A" />
        <path d="M5 10.5 L7.5 8.5 L9.5 10" fill="#0F172A" />
        <path d="M-5 10.5 L-7.5 8.5 L-9.5 10" fill="#0F172A" />
        <path d="M-10.5 -5.5 L-10 -2 L-13 -1" fill="#0F172A" />
        {/* Gloss highlight */}
        <ellipse cx="-4.5" cy="-5.5" rx="3.5" ry="1.8" fill="#FFFFFF" fillOpacity="0.65" transform="rotate(-30 -4.5 -5.5)" />
      </g>

      {/* Hexagon striker puck */}
      <g transform="translate(42, 79)">
        <circle cx="0" cy="3.5" r="15.5" fill="#052E16" fillOpacity="0.45" />
        <circle cx="0" cy="0" r="15.5" fill="url(#oa-soccer-pool-puck)" stroke="#FFFFFF" strokeWidth="2.5" />
        <circle cx="0" cy="0" r="11" fill="none" stroke="#93C5FD" strokeOpacity="0.6" strokeWidth="1.2" />
        {/* Hexagon emblem */}
        <polygon points="0,-6.5 5.6,-3.2 5.6,3.2 0,6.5 -5.6,3.2 -5.6,-3.2" fill="#FFFFFF" />
        <polygon points="0,-3.2 2.8,-1.6 2.8,1.6 0,3.2 -2.8,1.6 -2.8,-1.6" fill="#2563EB" />
      </g>

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
