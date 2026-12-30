import type { GameIconProps } from '@/core/types';

export default function IconSnake({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-snake-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#22C55E" />
          <stop offset="52%" stopColor="#15803D" />
          <stop offset="100%" stopColor="#052E16" />
        </linearGradient>
        <radialGradient id="oa-snake-glow" cx="30%" cy="22%" r="70%">
          <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#052E16" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oa-snake-body" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#BEF264" />
          <stop offset="50%" stopColor="#84CC16" />
          <stop offset="100%" stopColor="#4D7C0F" />
        </linearGradient>
        <radialGradient id="oa-snake-apple" cx="35%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#FCA5A5" />
          <stop offset="40%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#991B1B" />
        </radialGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-snake-bg)" />
      <rect width="120" height="120" rx="26" fill="url(#oa-snake-glow)" />

      {/* Subtle grid texture */}
      <g stroke="#052E16" strokeOpacity="0.16" strokeWidth="1.5">
        <line x1="36" y1="16" x2="36" y2="104" />
        <line x1="60" y1="16" x2="60" y2="104" />
        <line x1="84" y1="16" x2="84" y2="104" />
        <line x1="16" y1="36" x2="104" y2="36" />
        <line x1="16" y1="60" x2="104" y2="60" />
        <line x1="16" y1="84" x2="104" y2="84" />
      </g>

      {/* Glossy crimson apple orb */}
      <ellipse cx="89" cy="48" rx="11" ry="4" fill="#052E16" fillOpacity="0.4" />
      {/* Apple stem & leaf */}
      <path d="M89 24 Q91 18 94 17" fill="none" stroke="#78350F" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M90 23 Q98 16 102 22 Q96 26 90 23 Z" fill="#A3E635" stroke="#365314" strokeWidth="0.8" />
      {/* Apple body */}
      <circle cx="89" cy="36" r="12.5" fill="url(#oa-snake-apple)" />
      {/* Apple specular highlight */}
      <ellipse cx="84.5" cy="30.5" rx="4.2" ry="2.4" fill="#FFFFFF" fillOpacity="0.65" transform="rotate(-32 84.5 30.5)" />
      <circle cx="82" cy="35" r="1.2" fill="#FFFFFF" fillOpacity="0.55" />

      {/* Snake body shadow */}
      <path
        d="M24 91 C44 91, 66 91, 66 76 C66 61, 28 65, 28 48 C28 33, 50 32, 62 34"
        fill="none"
        stroke="#052E16"
        strokeOpacity="0.45"
        strokeWidth="18"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(0, 3.5)"
      />

      {/* S-curved lime snake outer outline */}
      <path
        d="M24 90 C44 90, 66 90, 66 75 C66 60, 28 64, 28 47 C28 32, 50 31, 62 33"
        fill="none"
        stroke="#365314"
        strokeWidth="18.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* S-curved lime snake fill */}
      <path
        d="M24 90 C44 90, 66 90, 66 75 C66 60, 28 64, 28 47 C28 32, 50 31, 62 33"
        fill="none"
        stroke="url(#oa-snake-body)"
        strokeWidth="15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Segmented dorsal stripes */}
      <g fill="none" stroke="#4D7C0F" strokeOpacity="0.42" strokeWidth="3.2" strokeLinecap="round">
        <path d="M35 84 L35 96" />
        <path d="M49 84 L49 95" />
        <path d="M62 79 L71 72" />
        <path d="M51 67 L55 58" />
        <path d="M37 64 L41 55" />
        <path d="M23 51 L33 48" />
        <path d="M36 41 L32 32" />
        <path d="M49 38 L48 28" />
      </g>

      {/* Gloss ridge along back */}
      <path
        d="M26 86 C44 86, 61 86, 62 75 C62 63, 25 65, 25 47 C25 34, 46 30, 58 31"
        fill="none"
        stroke="#ECFCCB"
        strokeOpacity="0.55"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Forked tongue flicking toward apple */}
      <path d="M70 34 L77 35 L80 32.5 M77 35 L80 37.5" fill="none" stroke="#FB7185" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

      {/* Snake head */}
      <g transform="translate(62, 33) rotate(8)">
        <ellipse cx="0" cy="0" rx="11.5" ry="10" fill="#A3E635" stroke="#365314" strokeWidth="1.6" />
        {/* Eyes */}
        <circle cx="3" cy="-5.2" r="3.4" fill="#FFFFFF" />
        <circle cx="3" cy="5.2" r="3.4" fill="#FFFFFF" />
        <circle cx="4.2" cy="-5.2" r="1.7" fill="#0F172A" />
        <circle cx="4.2" cy="5.2" r="1.7" fill="#0F172A" />
        <circle cx="4.8" cy="-5.9" r="0.6" fill="#FFFFFF" />
        <circle cx="4.8" cy="4.5" r="0.6" fill="#FFFFFF" />
        {/* Nostrils */}
        <circle cx="8.2" cy="-1.6" r="0.9" fill="#365314" />
        <circle cx="8.2" cy="1.6" r="0.9" fill="#365314" />
      </g>

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
