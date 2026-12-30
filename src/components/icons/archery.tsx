import type { GameIconProps } from '@/core/types';

export default function IconArchery({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-archery-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0EA5E9" />
          <stop offset="52%" stopColor="#0369A1" />
          <stop offset="100%" stopColor="#0C4A6E" />
        </linearGradient>
        <radialGradient id="oa-archery-glow" cx="35%" cy="20%" r="68%">
          <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#0C4A6E" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="oa-archery-gold" cx="38%" cy="34%" r="68%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-archery-bg)" />
      <rect width="120" height="120" rx="26" fill="url(#oa-archery-glow)" />

      {/* Ground easel legs */}
      <g stroke="#78350F" strokeWidth="4.5" strokeLinecap="round">
        <line x1="36" y1="86" x2="29" y2="102" />
        <line x1="78" y1="86" x2="85" y2="102" />
      </g>

      {/* Target board shadow */}
      <circle cx="57" cy="64" r="39" fill="#082F49" fillOpacity="0.48" />

      {/* Concentric archery rings (white / sky / crimson / gold) */}
      <circle cx="57" cy="60" r="39" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
      <circle cx="57" cy="60" r="30" fill="#0EA5E9" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.2" />
      <circle cx="57" cy="60" r="21" fill="#EF4444" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="1.2" />
      <circle cx="57" cy="60" r="12" fill="url(#oa-archery-gold)" stroke="#FEF9C3" strokeWidth="1.2" />
      <circle cx="57" cy="60" r="3.5" fill="none" stroke="#92400E" strokeOpacity="0.4" strokeWidth="1" />

      {/* Subtle top sheen across target face */}
      <path d="M24 44 A36 36 0 0 1 90 44 A42 20 0 0 0 24 44 Z" fill="#FFFFFF" fillOpacity="0.16" />

      {/* Fletched arrow hitting dead gold center */}
      <g transform="translate(57, 60) rotate(-35)">
        {/* Shadow of arrow cast on target */}
        <line x1="2" y1="4" x2="51" y2="10" stroke="#0C4A6E" strokeOpacity="0.4" strokeWidth="3.5" strokeLinecap="round" />
        {/* Wooden arrow shaft */}
        <line x1="0" y1="0" x2="48" y2="0" stroke="#FDE68A" strokeWidth="3.4" strokeLinecap="round" />
        <line x1="0" y1="-0.8" x2="47" y2="-0.8" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.1" strokeLinecap="round" />
        {/* Fletching feathers (crimson + white) */}
        <polygon points="34,-1.5 44,-9 51,-8 44,-1.5" fill="#F43F5E" stroke="#FFE4E6" strokeWidth="0.8" strokeLinejoin="round" />
        <polygon points="34,1.5 44,9 51,8 44,1.5" fill="#F43F5E" stroke="#FFE4E6" strokeWidth="0.8" strokeLinejoin="round" />
        <line x1="39" y1="-1.5" x2="46" y2="-7.5" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.1" />
        <line x1="39" y1="1.5" x2="46" y2="7.5" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.1" />
        {/* Nock */}
        <circle cx="49.5" cy="0" r="1.8" fill="#FFFFFF" />
      </g>

      {/* Gold impact ring sparkle */}
      <circle cx="57" cy="60" r="2.2" fill="#FFFFFF" />
      <path d="M51 54 L47 50 M55 51 L54 46 M60 51 L62 47" stroke="#FEF9C3" strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.9" />

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
