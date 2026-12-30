import type { GameIconProps } from '@/core/types';

export default function IconMysteryFace({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-mystery-face-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="50%" stopColor="#7E22CE" />
          <stop offset="100%" stopColor="#3B0764" />
        </linearGradient>
        <radialGradient id="oa-mystery-face-glow" cx="50%" cy="22%" r="65%">
          <stop offset="0%" stopColor="#E9D5FF" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#3B0764" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oa-mystery-face-card" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F3E8FF" />
        </linearGradient>
        <linearGradient id="oa-mystery-face-mystery" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-mystery-face-bg)" />
      <rect width="120" height="120" rx="26" fill="url(#oa-mystery-face-glow)" />

      {/* Left portrait card (glasses) tilted left */}
      <g transform="translate(32, 62) rotate(-10)">
        <rect x="-18" y="-26" width="36" height="52" rx="7" fill="#1E1B4B" fillOpacity="0.35" transform="translate(1, 2.5)" />
        <rect x="-18" y="-26" width="36" height="52" rx="7" fill="url(#oa-mystery-face-card)" stroke="#DDD6FE" strokeWidth="1" />
        <rect x="-14" y="-22" width="28" height="36" rx="4" fill="#38BDF8" fillOpacity="0.22" />
        {/* Shoulders */}
        <path d="M-11 14 Q0 5 11 14 Z" fill="#2563EB" />
        {/* Head */}
        <circle cx="0" cy="-3" r="9" fill="#FDE68A" />
        {/* Hair */}
        <path d="M-9 -5 Q-8 -13 0 -13 Q8 -13 9 -5 Q3 -9 -9 -5 Z" fill="#78350F" />
        {/* Glasses */}
        <g fill="none" stroke="#1E293B" strokeWidth="1.8">
          <rect x="-7.5" y="-5" width="6.2" height="4.8" rx="1.2" />
          <rect x="1.3" y="-5" width="6.2" height="4.8" rx="1.2" />
          <line x1="-1.3" y1="-2.6" x2="1.3" y2="-2.6" />
        </g>
        {/* Smile */}
        <path d="M-3 2 Q0 4.5 3 2" fill="none" stroke="#78350F" strokeWidth="1.4" strokeLinecap="round" />
        {/* Card label bar */}
        <rect x="-11" y="18" width="22" height="3.5" rx="1.75" fill="#94A3B8" fillOpacity="0.55" />
      </g>

      {/* Right portrait card (hat) tilted right */}
      <g transform="translate(88, 62) rotate(10)">
        <rect x="-18" y="-26" width="36" height="52" rx="7" fill="#1E1B4B" fillOpacity="0.35" transform="translate(-1, 2.5)" />
        <rect x="-18" y="-26" width="36" height="52" rx="7" fill="url(#oa-mystery-face-card)" stroke="#DDD6FE" strokeWidth="1" />
        <rect x="-14" y="-22" width="28" height="36" rx="4" fill="#FB7185" fillOpacity="0.2" />
        {/* Shoulders */}
        <path d="M-11 14 Q0 5 11 14 Z" fill="#059669" />
        {/* Head */}
        <circle cx="0" cy="-2" r="8.8" fill="#FDBA74" />
        {/* Hat */}
        <rect x="-11.5" y="-10" width="23" height="3.2" rx="1.6" fill="#E11D48" />
        <rect x="-7.5" y="-18" width="15" height="9" rx="3" fill="#E11D48" />
        <rect x="-7.5" y="-11.8" width="15" height="2" fill="#FDE047" />
        {/* Eyes */}
        <circle cx="-3.3" cy="-2" r="1.4" fill="#1E293B" />
        <circle cx="3.3" cy="-2" r="1.4" fill="#1E293B" />
        {/* Mustache / smile */}
        <path d="M-3.5 3 Q0 1.2 3.5 3" fill="none" stroke="#451A03" strokeWidth="1.6" strokeLinecap="round" />
        {/* Card label bar */}
        <rect x="-11" y="18" width="22" height="3.5" rx="1.75" fill="#94A3B8" fillOpacity="0.55" />
      </g>

      {/* Center flipped mystery '?' card */}
      <g transform="translate(60, 58)">
        <rect x="-21" y="-31" width="42" height="62" rx="9" fill="#1E1B4B" fillOpacity="0.45" transform="translate(0, 3.5)" />
        <rect x="-21" y="-31" width="42" height="62" rx="9" fill="url(#oa-mystery-face-mystery)" stroke="#FEF9C3" strokeWidth="1.8" />
        <rect x="-16" y="-26" width="32" height="52" rx="6" fill="none" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="3 3" />
        <text
          x="0"
          y="10"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontWeight="900"
          fontSize="36"
          fill="#FFFFFF"
        >
          ?
        </text>
      </g>

      {/* Subtle sparkles */}
      <circle cx="60" cy="18" r="2.2" fill="#FEF08A" />
      <circle cx="24" cy="28" r="1.6" fill="#E9D5FF" fillOpacity="0.85" />
      <circle cx="98" cy="27" r="1.8" fill="#E9D5FF" fillOpacity="0.85" />

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
