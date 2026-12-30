import type { GameIconProps } from '@/core/types';

export default function IconConnectFour({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-connect-four-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1D4ED8" />
          <stop offset="55%" stopColor="#1E40AF" />
          <stop offset="100%" stopColor="#172554" />
        </linearGradient>
        <radialGradient id="oa-connect-four-glow" cx="50%" cy="20%" r="65%">
          <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#172554" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oa-connect-four-rack" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="50%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <radialGradient id="oa-connect-four-amber" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>
        <radialGradient id="oa-connect-four-coral" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="50%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#BE123C" />
        </radialGradient>
        <radialGradient id="oa-connect-four-hole" cx="50%" cy="60%" r="60%">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#172554" />
        </radialGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-connect-four-bg)" />
      <rect width="120" height="120" rx="26" fill="url(#oa-connect-four-glow)" />

      {/* Ground shadow */}
      <ellipse cx="60" cy="100" rx="44" ry="6" fill="#090D16" fillOpacity="0.45" />

      {/* Side stands */}
      <path d="M16 90 L22 90 L22 98 L16 98 Q14 98 14 96 L14 92 Q14 90 16 90 Z" fill="#1E3A8A" />
      <path d="M98 90 L104 90 Q106 90 106 92 L106 96 Q106 98 104 98 L98 98 Z" fill="#1E3A8A" />

      {/* Dropping amber disc above rack */}
      <circle cx="84" cy="21" r="8" fill="#0F172A" fillOpacity="0.3" />
      <circle cx="84" cy="19.5" r="7.5" fill="url(#oa-connect-four-amber)" stroke="#FEF3C7" strokeOpacity="0.5" strokeWidth="1" />
      <circle cx="84" cy="19.5" r="4.8" fill="none" stroke="#B45309" strokeOpacity="0.4" strokeWidth="1.2" />

      {/* Vertical slotted arcade rack */}
      <rect x="18" y="30" width="84" height="68" rx="10" fill="#0F172A" fillOpacity="0.4" transform="translate(0, 2)" />
      <rect x="18" y="29" width="84" height="68" rx="10" fill="url(#oa-connect-four-rack)" stroke="#93C5FD" strokeOpacity="0.45" strokeWidth="1.5" />

      {/* Top bevel highlight on rack */}
      <rect x="22" y="31" width="76" height="3" rx="1.5" fill="#FFFFFF" fillOpacity="0.35" />

      {/* 4x4 grid of slots: x = 32, 50, 68, 86; y = 41, 57, 73, 89 (wait 4 rows fits neatly in 68px height: 40, 55, 70, 85 -> wait let's center nicely) */}
      {/* Let's use 4 cols (31, 50, 69, 88) and 4 rows (41, 57, 73, 89) inside y=[29..97] */}
      {/* Diagonal win line halo for Amber (31,89 -> 50,73 -> 69,57 -> 88,41) */}
      <line x1="31" y1="87" x2="88" y2="39" stroke="#FDE047" strokeOpacity="0.32" strokeWidth="16" strokeLinecap="round" />

      {/* Row 1 (y=41) */}
      <circle cx="31" cy="40" r="6.8" fill="url(#oa-connect-four-hole)" />
      <circle cx="50" cy="40" r="6.8" fill="url(#oa-connect-four-hole)" />
      <circle cx="69" cy="40" r="6.8" fill="url(#oa-connect-four-hole)" />
      <circle cx="88" cy="40" r="6.8" fill="url(#oa-connect-four-amber)" stroke="#FEF08A" strokeWidth="1.2" />

      {/* Row 2 (y=56) */}
      <circle cx="31" cy="56" r="6.8" fill="url(#oa-connect-four-hole)" />
      <circle cx="50" cy="56" r="6.8" fill="url(#oa-connect-four-coral)" />
      <circle cx="69" cy="56" r="6.8" fill="url(#oa-connect-four-amber)" stroke="#FEF08A" strokeWidth="1.2" />
      <circle cx="88" cy="56" r="6.8" fill="url(#oa-connect-four-coral)" />

      {/* Row 3 (y=72) */}
      <circle cx="31" cy="72" r="6.8" fill="url(#oa-connect-four-coral)" />
      <circle cx="50" cy="72" r="6.8" fill="url(#oa-connect-four-amber)" stroke="#FEF08A" strokeWidth="1.2" />
      <circle cx="69" cy="72" r="6.8" fill="url(#oa-connect-four-coral)" />
      <circle cx="88" cy="72" r="6.8" fill="url(#oa-connect-four-coral)" />

      {/* Row 4 (y=88) */}
      <circle cx="31" cy="88" r="6.8" fill="url(#oa-connect-four-amber)" stroke="#FEF08A" strokeWidth="1.2" />
      <circle cx="50" cy="88" r="6.8" fill="url(#oa-connect-four-coral)" />
      <circle cx="69" cy="88" r="6.8" fill="url(#oa-connect-four-amber)" />
      <circle cx="88" cy="88" r="6.8" fill="url(#oa-connect-four-amber)" />

      {/* Crisp inner embossed rings on winning amber discs */}
      <g fill="none" stroke="#92400E" strokeOpacity="0.35" strokeWidth="1.2">
        <circle cx="31" cy="88" r="4.3" />
        <circle cx="50" cy="72" r="4.3" />
        <circle cx="69" cy="56" r="4.3" />
        <circle cx="88" cy="40" r="4.3" />
      </g>

      {/* Gloss arcs on front discs */}
      <g fill="none" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.2" strokeLinecap="round">
        <path d="M27.5 85 A5 5 0 0 1 32 83.5" />
        <path d="M46.5 69 A5 5 0 0 1 51 67.5" />
        <path d="M65.5 53 A5 5 0 0 1 70 51.5" />
        <path d="M84.5 37 A5 5 0 0 1 89 35.5" />
      </g>

      {/* Connecting win streak line */}
      <line x1="31" y1="88" x2="88" y2="40" stroke="#FEF9C3" strokeOpacity="0.8" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="3 5" />

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
