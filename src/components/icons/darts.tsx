import type { GameIconProps } from '@/core/types';

export default function IconDarts({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-darts-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#DC2626" />
          <stop offset="55%" stopColor="#7F1D1D" />
          <stop offset="100%" stopColor="#18181B" />
        </linearGradient>
        <radialGradient id="oa-darts-glow" cx="50%" cy="25%" r="68%">
          <stop offset="0%" stopColor="#FCA5A5" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#18181B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oa-darts-flight" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-darts-bg)" />
      <rect width="120" height="120" rx="26" fill="url(#oa-darts-glow)" />

      {/* Dartboard shadow */}
      <circle cx="58" cy="63" r="42" fill="#090D16" fillOpacity="0.5" />

      {/* Outer cabinet ring */}
      <circle cx="58" cy="60" r="42" fill="#18181B" stroke="#3F3F46" strokeWidth="2" />

      {/* Radial target rings: crimson/emerald double ring, cream/charcoal sectors */}
      <circle cx="58" cy="60" r="36" fill="#F5F5DC" />

      {/* Alternating charcoal wedge slices (8 crisp sectors for clean readability at small icon sizes) */}
      <g fill="#1E293B">
        <path d="M58 60 L58 24 A36 36 0 0 1 83.5 34.5 Z" />
        <path d="M58 60 L94 60 A36 36 0 0 1 83.5 85.5 Z" />
        <path d="M58 60 L58 96 A36 36 0 0 1 32.5 85.5 Z" />
        <path d="M58 60 L22 60 A36 36 0 0 1 32.5 34.5 Z" />
      </g>

      {/* Outer double ring (crimson & emerald dashed overlay) */}
      <circle cx="58" cy="60" r="33.5" fill="none" stroke="#DC2626" strokeWidth="5" strokeDasharray="26.3 26.3" />
      <circle cx="58" cy="60" r="33.5" fill="none" stroke="#10B981" strokeWidth="5" strokeDasharray="26.3 26.3" strokeDashoffset="26.3" />

      {/* Inner treble ring */}
      <circle cx="58" cy="60" r="21" fill="none" stroke="#10B981" strokeWidth="4.5" strokeDasharray="16.5 16.5" />
      <circle cx="58" cy="60" r="21" fill="none" stroke="#DC2626" strokeWidth="4.5" strokeDasharray="16.5 16.5" strokeDashoffset="16.5" />

      {/* Wire divider rings */}
      <g fill="none" stroke="#CBD5E1" strokeOpacity="0.5" strokeWidth="0.9">
        <circle cx="58" cy="60" r="36" />
        <circle cx="58" cy="60" r="31" />
        <circle cx="58" cy="60" r="23.3" />
        <circle cx="58" cy="60" r="18.7" />
      </g>

      {/* Bullseye rings */}
      <circle cx="58" cy="60" r="10.5" fill="#10B981" stroke="#E2E8F0" strokeWidth="1" />
      <circle cx="58" cy="60" r="5.5" fill="#DC2626" stroke="#E2E8F0" strokeWidth="1" />

      {/* Cyan dart planted straight into bullseye */}
      <g transform="translate(58, 60) rotate(-42)">
        {/* Shadow */}
        <line x1="2" y1="3" x2="48" y2="6" stroke="#090D16" strokeOpacity="0.45" strokeWidth="4" strokeLinecap="round" />
        {/* Steel needle tip */}
        <line x1="0" y1="0" x2="10" y2="0" stroke="#E2E8F0" strokeWidth="2.2" strokeLinecap="round" />
        {/* Brass/silver barrel */}
        <rect x="9" y="-2.8" width="14" height="5.6" rx="2.5" fill="#CBD5E1" stroke="#0F172A" strokeWidth="0.8" />
        <line x1="12" y1="-2.2" x2="12" y2="2.2" stroke="#06B6D4" strokeWidth="1.5" />
        <line x1="17" y1="-2.2" x2="17" y2="2.2" stroke="#06B6D4" strokeWidth="1.5" />
        {/* Shaft */}
        <rect x="22" y="-1.6" width="16" height="3.2" fill="#0E7490" />
        {/* Cyan flights */}
        <polygon points="33,-1.5 46,-11 53,-10 47,-1.5" fill="url(#oa-darts-flight)" stroke="#E0F2FE" strokeWidth="0.9" strokeLinejoin="round" />
        <polygon points="33,1.5 46,11 53,10 47,1.5" fill="url(#oa-darts-flight)" stroke="#E0F2FE" strokeWidth="0.9" strokeLinejoin="round" />
        {/* Highlight edge */}
        <line x1="35" y1="-2" x2="48" y2="-9" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.2" strokeLinecap="round" />
      </g>

      {/* Impact spark at bullseye */}
      <circle cx="58" cy="60" r="2.2" fill="#FEF08A" />

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
