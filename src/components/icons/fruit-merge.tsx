import type { GameIconProps } from '@/core/types';

export default function IconFruitMerge({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-fruit-merge-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="52%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#C2410C" />
        </linearGradient>
        <radialGradient id="oa-fruit-merge-glow" cx="50%" cy="18%" r="68%">
          <stop offset="0%" stopColor="#FED7AA" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#C2410C" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="oa-fruit-merge-cherry" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="45%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#881337" />
        </radialGradient>
        <radialGradient id="oa-fruit-merge-orange" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#C2410C" />
        </radialGradient>
        <linearGradient id="oa-fruit-merge-melon" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-fruit-merge-bg)" />
      <rect width="120" height="120" rx="26" fill="url(#oa-fruit-merge-glow)" />

      {/* Jar backdrop & glass rim */}
      <path
        d="M22 30 L22 86 Q22 102 38 102 L82 102 Q98 102 98 86 L98 30"
        fill="#FFFFFF"
        fillOpacity="0.16"
        stroke="#FFFFFF"
        strokeOpacity="0.65"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Jar bottom shadow */}
      <ellipse cx="60" cy="96" rx="28" ry="4" fill="#7C2D12" fillOpacity="0.35" />

      {/* Bottom tier: Watermelon slice with seeds */}
      <g transform="translate(60, 74)">
        {/* Rind green */}
        <path d="M-31 0 A31 24 0 0 0 31 0 Z" fill="#15803D" stroke="#052E16" strokeOpacity="0.3" strokeWidth="1" />
        {/* White pith */}
        <path d="M-26.5 0 A26.5 19.5 0 0 0 26.5 0 Z" fill="#ECFCCB" />
        {/* Red flesh */}
        <path d="M-23.5 0 A23.5 16.5 0 0 0 23.5 0 Z" fill="url(#oa-fruit-merge-melon)" />
        {/* Seeds */}
        <g fill="#1E1B4B">
          <ellipse cx="-12" cy="6.5" rx="1.5" ry="2.4" transform="rotate(-18 -12 6.5)" />
          <ellipse cx="-4" cy="10.5" rx="1.5" ry="2.4" />
          <ellipse cx="5" cy="10.5" rx="1.5" ry="2.4" />
          <ellipse cx="13" cy="6.5" rx="1.5" ry="2.4" transform="rotate(18 13 6.5)" />
          <ellipse cx="0" cy="4.5" rx="1.3" ry="2" />
        </g>
        {/* Top slice sheen */}
        <line x1="-22" y1="1.2" x2="22" y2="1.2" stroke="#FFE4E6" strokeOpacity="0.55" strokeWidth="1.8" strokeLinecap="round" />
      </g>

      {/* Middle tier: Glossy orange */}
      <g transform="translate(46, 56)">
        <circle cx="0" cy="2" r="15.5" fill="#7C2D12" fillOpacity="0.28" />
        <circle cx="0" cy="0" r="15" fill="url(#oa-fruit-merge-orange)" stroke="#FEF08A" strokeOpacity="0.45" strokeWidth="1" />
        {/* Little leaf */}
        <path d="M0 -14 Q6 -21 11 -16 Q5 -11 0 -14 Z" fill="#4ADE80" stroke="#166534" strokeWidth="0.9" />
        {/* Specular shine */}
        <ellipse cx="-5.5" cy="-6" rx="4.8" ry="2.5" fill="#FFFFFF" fillOpacity="0.6" transform="rotate(-30 -5.5 -6)" />
        <circle cx="-8.5" cy="-2" r="1.2" fill="#FFFFFF" fillOpacity="0.5" />
      </g>

      {/* Right tier: Glossy lime/grape mini orb */}
      <g transform="translate(76, 61)">
        <circle cx="0" cy="1.5" r="10.5" fill="#7C2D12" fillOpacity="0.26" />
        <circle cx="0" cy="0" r="10" fill="#A3E635" stroke="#ECFCCB" strokeOpacity="0.6" strokeWidth="1" />
        <ellipse cx="-3.5" cy="-3.5" rx="3" ry="1.6" fill="#FFFFFF" fillOpacity="0.65" transform="rotate(-32 -3.5 -3.5)" />
      </g>

      {/* Top tier: Dropping cherry pair */}
      <g transform="translate(65, 29)">
        <path d="M-2 -14 Q4 -7 7 3 M-2 -14 Q-9 -7 -9 4" fill="none" stroke="#166534" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M-2 -13 Q-10 -18 -13 -11 Q-7 -8 -2 -13 Z" fill="#4ADE80" stroke="#14532D" strokeWidth="0.8" />
        <circle cx="-9" cy="6" r="8" fill="url(#oa-fruit-merge-cherry)" />
        <circle cx="7" cy="5" r="7.5" fill="url(#oa-fruit-merge-cherry)" />
        <ellipse cx="-11.5" cy="3" rx="2.4" ry="1.4" fill="#FFFFFF" fillOpacity="0.65" transform="rotate(-30 -11.5 3)" />
        <ellipse cx="4.5" cy="2" rx="2.2" ry="1.3" fill="#FFFFFF" fillOpacity="0.65" transform="rotate(-30 4.5 2)" />
      </g>

      {/* Vertical jar glass reflection arc */}
      <path d="M27 38 L27 83 Q27 92 35 95" fill="none" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2.6" strokeLinecap="round" />

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
