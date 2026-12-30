import type { GameIconProps } from '@/core/types';

export default function IconSandFall({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-sand-fall-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="52%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <radialGradient id="oa-sand-fall-glow" cx="50%" cy="18%" r="65%">
          <stop offset="0%" stopColor="#FEF9C3" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#78350F" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oa-sand-fall-bar" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#64748B" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <clipPath id="oa-sand-fall-well">
          <rect x="16" y="16" width="88" height="88" rx="16" />
        </clipPath>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-sand-fall-bg)" />
      <rect width="120" height="120" rx="26" fill="url(#oa-sand-fall-glow)" />

      {/* Dark container well so sand dunes pop with vibrant contrast */}
      <rect x="16" y="16" width="88" height="88" rx="16" fill="#291709" fillOpacity="0.62" />

      <g clipPath="url(#oa-sand-fall-well)">
        {/* Layered bottom sand dunes (coral, ochre, amber) */}
        <path d="M12 88 Q36 68 62 84 T108 76 L108 108 L12 108 Z" fill="#FB7185" fillOpacity="0.88" />
        <path d="M12 94 Q40 78 66 90 T108 84 L108 108 L12 108 Z" fill="#F59E0B" />
        <path d="M12 100 Q44 88 74 96 T108 92 L108 108 L12 108 Z" fill="#FDE047" />

        {/* Falling stream of pixel sand grains */}
        <g fill="#FEF08A">
          <rect x="55" y="16" width="4" height="4" rx="1" />
          <rect x="61" y="19" width="4" height="4" rx="1" />
          <rect x="58" y="25" width="4" height="4" rx="1" />
          <rect x="52" y="27" width="4" height="4" rx="1" />
          <rect x="64" y="29" width="4" height="4" rx="1" />
          <rect x="57" y="34" width="4" height="4" rx="1" />
          <rect x="49" y="37" width="4" height="4" rx="1" />
          <rect x="59" y="42" width="4" height="4" rx="1" />
        </g>

        <g fill="#FBBF24">
          <rect x="50" y="21" width="4" height="4" rx="1" />
          <rect x="65" y="22" width="4" height="4" rx="1" />
          <rect x="55" y="49" width="4" height="4" rx="1" />
          <rect x="63" y="48" width="4" height="4" rx="1" />
          <rect x="61" y="57" width="4" height="4" rx="1" />
          <rect x="54" y="64" width="4" height="4" rx="1" />
          <rect x="60" y="70" width="4" height="4" rx="1" />
          <rect x="56" y="76" width="4" height="4" rx="1" />
        </g>

        <g fill="#FB7185">
          <rect x="44" y="41" width="4" height="4" rx="1" />
          <rect x="46" y="50" width="4" height="4" rx="1" />
          <rect x="70" y="54" width="4" height="4" rx="1" />
          <rect x="66" y="62" width="4" height="4" rx="1" />
          <rect x="51" y="72" width="4" height="4" rx="1" />
          <rect x="64" y="74" width="4" height="4" rx="1" />
        </g>

        {/* Sand piling on top of left tilted bar */}
        <path d="M18 33 L49 48 L47 51 L18 37 Z" fill="#FDE047" />
        {/* Sand piling on top of right tilted bar */}
        <path d="M102 47 L67 63 L69 66 L102 51 Z" fill="#FBBF24" />

        {/* Two tilted slate obstacle bars */}
        <g transform="translate(34, 44) rotate(25)">
          <rect x="-22" y="-3" width="44" height="8" rx="4" fill="#0F172A" fillOpacity="0.45" transform="translate(0, 2)" />
          <rect x="-22" y="-4" width="44" height="8" rx="4" fill="url(#oa-sand-fall-bar)" stroke="#CBD5E1" strokeOpacity="0.45" strokeWidth="1" />
        </g>
        <g transform="translate(86, 58) rotate(-24)">
          <rect x="-22" y="-3" width="44" height="8" rx="4" fill="#0F172A" fillOpacity="0.45" transform="translate(0, 2)" />
          <rect x="-22" y="-4" width="44" height="8" rx="4" fill="url(#oa-sand-fall-bar)" stroke="#CBD5E1" strokeOpacity="0.45" strokeWidth="1" />
        </g>

        {/* Subtle pixel texture blocks inside dunes */}
        <g fill="#FEF9C3" fillOpacity="0.55">
          <rect x="24" y="87" width="4" height="4" rx="1" />
          <rect x="34" y="83" width="4" height="4" rx="1" />
          <rect x="86" y="88" width="4" height="4" rx="1" />
          <rect x="74" y="92" width="4" height="4" rx="1" />
        </g>
      </g>

      {/* Container border rim */}
      <rect x="16" y="16" width="88" height="88" rx="16" fill="none" stroke="#FEF3C7" strokeOpacity="0.35" strokeWidth="1.5" />

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
