import type { GameIconProps } from '@/core/types';

export default function IconHoopFlyer({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-hoop-flyer-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F43F5E" />
          <stop offset="52%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#9F1239" />
        </linearGradient>
        <radialGradient id="oa-hoop-flyer-glow" cx="30%" cy="22%" r="65%">
          <stop offset="0%" stopColor="#FECDD3" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#9F1239" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="oa-hoop-flyer-ball" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="35%" stopColor="#FB923C" />
          <stop offset="78%" stopColor="#EA580C" />
          <stop offset="100%" stopColor="#9A3412" />
        </radialGradient>
        <clipPath id="oa-hoop-flyer-ball-clip">
          <circle cx="42" cy="40" r="18" />
        </clipPath>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-hoop-flyer-bg)" />
      <rect width="120" height="120" rx="26" fill="url(#oa-hoop-flyer-glow)" />

      {/* Dotted trajectory arc into the hoop */}
      <path
        d="M22 62 Q48 10 83 56"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.72"
        strokeWidth="3"
        strokeDasharray="3 6"
        strokeLinecap="round"
      />

      {/* Backboard angled mount */}
      <g transform="translate(88, 52)">
        <rect x="-12" y="-14" width="22" height="24" rx="4" fill="#FFFFFF" fillOpacity="0.92" stroke="#881337" strokeOpacity="0.25" strokeWidth="1.2" />
        <rect x="-7" y="-8" width="12" height="12" rx="1.5" fill="none" stroke="#E11D48" strokeWidth="2" />
      </g>

      {/* Back rim ellipse half */}
      <ellipse cx="77" cy="68" rx="19" ry="5.5" fill="#450A0A" fillOpacity="0.4" />
      <path d="M58 68 A19 5.5 0 0 1 96 68" fill="none" stroke="#DC2626" strokeWidth="4.2" />

      {/* White diamond net */}
      <g stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        {/* Outer net silhouette */}
        <path d="M60 70 L66 96 L88 96 L94 70" fill="none" />
        {/* Criss-cross diamond lattice */}
        <path d="M60 70 L77 96 M68 72 L86 96 M77 72 L91 89 M94 70 L77 96 M86 72 L68 96 M77 72 L63 89" fill="none" />
        {/* Lower hoop tie ring */}
        <path d="M65 89 Q77 92 89 89" fill="none" strokeOpacity="0.65" strokeWidth="1.4" />
      </g>

      {/* Front rim ellipse half */}
      <path d="M58 68 A19 5.5 0 0 0 96 68" fill="none" stroke="#EF4444" strokeWidth="4.8" strokeLinecap="round" />
      <path d="M61 69 A16 4.2 0 0 0 92 69" fill="none" stroke="#FCA5A5" strokeOpacity="0.7" strokeWidth="1.4" strokeLinecap="round" />

      {/* Striped orange basketball */}
      <circle cx="42" cy="43" r="18" fill="#450A0A" fillOpacity="0.32" />
      <circle cx="42" cy="40" r="18" fill="url(#oa-hoop-flyer-ball)" />
      <g clipPath="url(#oa-hoop-flyer-ball-clip)" fill="none" stroke="#431407" strokeWidth="2.1">
        {/* Vertical & horizontal seams */}
        <path d="M27 32 Q42 36 57 48" />
        <path d="M46 21 Q38 40 38 59" />
        {/* Curved side seams */}
        <path d="M29 53 Q37 45 27 25" />
        <path d="M55 28 Q47 36 57 54" />
      </g>
      <circle cx="42" cy="40" r="18" fill="none" stroke="#7C2D12" strokeOpacity="0.5" strokeWidth="1.2" />

      {/* Gloss specular highlight on basketball */}
      <ellipse cx="35.5" cy="31.5" rx="5.5" ry="2.8" fill="#FFFFFF" fillOpacity="0.58" transform="rotate(-32 35.5 31.5)" />

      {/* Action sparkles */}
      <circle cx="88" cy="24" r="2.2" fill="#FEF08A" />
      <circle cx="24" cy="84" r="2" fill="#FED7AA" fillOpacity="0.8" />

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
