import type { GameIconProps } from '@/core/types';

export default function IconPool({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-pool-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0D9488" />
          <stop offset="52%" stopColor="#115E59" />
          <stop offset="100%" stopColor="#042F2E" />
        </linearGradient>
        <radialGradient id="oa-pool-felt" cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#042F2E" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="oa-pool-eight" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="30%" stopColor="#1E293B" />
          <stop offset="72%" stopColor="#020617" />
          <stop offset="100%" stopColor="#000000" />
        </radialGradient>
        <radialGradient id="oa-pool-amber" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </radialGradient>
        <linearGradient id="oa-pool-cue" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="55%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <clipPath id="oa-pool-stripe-clip">
          <circle cx="84" cy="40" r="15" />
        </clipPath>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-pool-bg)" />
      <rect width="120" height="120" rx="26" fill="url(#oa-pool-felt)" />

      {/* Subtle table diamond accents */}
      <g fill="#99F6E4" fillOpacity="0.28">
        <polygon points="36,16 39,19 36,22 33,19" />
        <polygon points="60,16 63,19 60,22 57,19" />
        <polygon points="84,16 87,19 84,22 81,19" />
      </g>

      {/* Striped amber ball (9-ball style) upper right */}
      <g>
        <ellipse cx="85" cy="54" rx="12" ry="4" fill="#022C22" fillOpacity="0.45" />
        <circle cx="84" cy="40" r="15" fill="#F8FAFC" />
        <g clipPath="url(#oa-pool-stripe-clip)">
          <rect x="66" y="31" width="36" height="18" fill="url(#oa-pool-amber)" transform="rotate(-18 84 40)" />
        </g>
        <circle cx="86" cy="39" r="5.5" fill="#FFFFFF" />
        <text
          x="86"
          y="42.5"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontWeight="900"
          fontSize="8.5"
          fill="#0F172A"
        >
          9
        </text>
        <ellipse cx="78" cy="32" rx="4.2" ry="2.2" fill="#FFFFFF" fillOpacity="0.65" transform="rotate(-32 78 32)" />
      </g>

      {/* Tapered cue stick with chalk tip aiming toward 8-ball */}
      <g transform="translate(15, 96) rotate(-36)">
        <polygon points="0,-2.6 58,-1.5 58,1.5 0,2.6" fill="#022C22" fillOpacity="0.42" transform="translate(1, 3)" />
        {/* Wooden shaft */}
        <polygon points="-2,-3.4 48,-2.1 48,2.1 -2,3.4" fill="url(#oa-pool-cue)" />
        {/* Dark butt wrap */}
        <polygon points="-2,-3.4 16,-3 16,3 -2,3.4" fill="#1E293B" />
        {/* Ivory ferrule */}
        <rect x="48" y="-2.1" width="4" height="4.2" fill="#F8FAFC" />
        {/* Blue chalk tip */}
        <rect x="52" y="-2.1" width="2.8" height="4.2" rx="1" fill="#38BDF8" />
        {/* Shaft gloss */}
        <line x1="16" y1="-1.2" x2="47" y2="-0.8" stroke="#FEF9C3" strokeOpacity="0.55" strokeWidth="1" />
      </g>

      {/* Centerpiece glossy black 8-ball */}
      <g>
        <ellipse cx="52" cy="87" rx="22" ry="6.5" fill="#022C22" fillOpacity="0.5" />
        <circle cx="51" cy="63" r="24" fill="url(#oa-pool-eight)" stroke="#334155" strokeOpacity="0.6" strokeWidth="1" />
        {/* White number disc */}
        <circle cx="54" cy="61" r="10.2" fill="#F8FAFC" />
        <text
          x="54"
          y="67"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontWeight="900"
          fontSize="16"
          fill="#020617"
        >
          8
        </text>
        {/* Glossy specular arc & spot */}
        <ellipse cx="42" cy="49" rx="7.5" ry="3.8" fill="#FFFFFF" fillOpacity="0.45" transform="rotate(-34 42 49)" />
        <circle cx="36" cy="56" r="1.8" fill="#FFFFFF" fillOpacity="0.32" />
      </g>

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
