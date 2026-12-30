import type { GameIconProps } from '@/core/types';

export default function IconShipBattle({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-ship-battle-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0F766E" />
          <stop offset="52%" stopColor="#0E7490" />
          <stop offset="100%" stopColor="#083344" />
        </linearGradient>
        <linearGradient id="oa-ship-battle-sweep" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#5EEAD4" stopOpacity="0.48" />
        </linearGradient>
        <linearGradient id="oa-ship-battle-hull" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#CBD5E1" />
          <stop offset="55%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <radialGradient id="oa-ship-battle-hit" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#DC2626" stopOpacity="0.9" />
        </radialGradient>
        <clipPath id="oa-ship-battle-radar-clip">
          <circle cx="60" cy="60" r="42" />
        </clipPath>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-ship-battle-bg)" />

      {/* Sonar screen recessed circle */}
      <circle cx="60" cy="60" r="44" fill="#042F2E" fillOpacity="0.65" />
      <circle cx="60" cy="60" r="42" fill="#083344" stroke="#2DD4BF" strokeOpacity="0.45" strokeWidth="1.5" />

      {/* Radar grid & sweep wedge clipped inside circle */}
      <g clipPath="url(#oa-ship-battle-radar-clip)">
        {/* Crosshair lines */}
        <line x1="18" y1="60" x2="102" y2="60" stroke="#2DD4BF" strokeOpacity="0.22" strokeWidth="1" />
        <line x1="60" y1="18" x2="60" y2="102" stroke="#2DD4BF" strokeOpacity="0.22" strokeWidth="1" />

        {/* Radar sweep wedge */}
        <path d="M60 60 L60 18 A42 42 0 0 1 97 40 Z" fill="url(#oa-ship-battle-sweep)" />
        <line x1="60" y1="60" x2="97" y2="40" stroke="#5EEAD4" strokeWidth="1.8" strokeOpacity="0.85" />

        {/* Concentric sonar rings */}
        <circle cx="60" cy="60" r="30" fill="none" stroke="#2DD4BF" strokeOpacity="0.32" strokeWidth="1.2" />
        <circle cx="60" cy="60" r="18" fill="none" stroke="#2DD4BF" strokeOpacity="0.36" strokeWidth="1.2" />
        <circle cx="60" cy="60" r="6" fill="none" stroke="#2DD4BF" strokeOpacity="0.4" strokeWidth="1.2" />
      </g>

      {/* Top-down destroyer silhouette tilted diagonally */}
      <g transform="translate(59, 60) rotate(-32)">
        {/* Wake ripples */}
        <path d="M-38 0 L-22 -8 M-38 0 L-22 8" stroke="#99F6E4" strokeOpacity="0.35" strokeWidth="1.8" strokeLinecap="round" />
        {/* Hull shadow */}
        <path
          d="M-32 -6 L14 -9 Q29 -6 36 0 Q29 6 14 9 L-32 6 Z"
          fill="#020617"
          fillOpacity="0.45"
          transform="translate(1, 2.5)"
        />
        {/* Main hull */}
        <path
          d="M-32 -6 L14 -9 Q29 -6 36 0 Q29 6 14 9 L-32 6 Z"
          fill="url(#oa-ship-battle-hull)"
          stroke="#E2E8F0"
          strokeOpacity="0.5"
          strokeWidth="1"
        />
        {/* Deck superstructure */}
        <rect x="-20" y="-4.5" width="28" height="9" rx="2.5" fill="#64748B" />
        <rect x="-8" y="-3.2" width="12" height="6.4" rx="1.5" fill="#334155" />
        {/* Forward turret */}
        <circle cx="17" cy="0" r="3" fill="#475569" />
        <line x1="19" y1="0" x2="26" y2="0" stroke="#E2E8F0" strokeWidth="1.8" strokeLinecap="round" />
      </g>

      {/* Orange hit burst star on deck */}
      <g transform="translate(65, 56)">
        <polygon
          points="0,-13 3.5,-4.5 12,-6 5.8,0.5 10.5,8.5 2,5.5 -2,12 -3.8,4 -12,4.5 -5.5,-1.5 -9.5,-9 -2,-5"
          fill="url(#oa-ship-battle-hit)"
        />
        <polygon
          points="0,-6.5 2,-2 6.5,-2.5 3,1 5,5 0.5,3 -2.5,6 -2.5,1.5 -6.5,1.5 -2.8,-1.5 -4,-5.5 -0.8,-2.5"
          fill="#FEF9C3"
        />
      </g>

      {/* Small radar blip dots */}
      <circle cx="80" cy="44" r="2.6" fill="#5EEAD4" />
      <circle cx="80" cy="44" r="5" fill="none" stroke="#5EEAD4" strokeOpacity="0.4" strokeWidth="1" />
      <circle cx="38" cy="79" r="2.2" fill="#38BDF8" fillOpacity="0.8" />

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
