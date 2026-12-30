import type { GameIconProps } from '@/core/types';

export default function IconClassicSolitaire({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-classic-solitaire-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#15803D" />
          <stop offset="52%" stopColor="#166534" />
          <stop offset="100%" stopColor="#052E16" />
        </linearGradient>
        <linearGradient id="oa-classic-solitaire-card" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="100%" stopColor="#F3EAD8" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-classic-solitaire-bg)" />
      <rect
        x="1.5"
        y="1.5"
        width="117"
        height="117"
        rx="25"
        fill="none"
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="2"
      />

      {/* Subtle felt oval spotlight */}
      <ellipse cx="60" cy="60" rx="44" ry="38" fill="rgba(74,222,128,0.1)" />

      {/* Left fanned card: Ace of Diamonds */}
      <g transform="translate(21 31) rotate(-18 20 31)">
        <rect x="0" y="3" width="40" height="58" rx="6" fill="rgba(5,46,22,0.45)" />
        <rect width="40" height="58" rx="6" fill="url(#oa-classic-solitaire-card)" stroke="#E7E0CE" strokeWidth="1" />
        <text
          x="8"
          y="16"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="13"
          fontWeight="900"
          fill="#DC2626"
        >
          A
        </text>
        <path d="M8 20 L11.5 25 L8 30 L4.5 25 Z" fill="#DC2626" />
        <path d="M22 25 L30 37 L22 49 L14 37 Z" fill="#DC2626" />
      </g>

      {/* Right fanned card: Queen of Spades */}
      <g transform="translate(59 31) rotate(18 20 31)">
        <rect x="0" y="3" width="40" height="58" rx="6" fill="rgba(5,46,22,0.45)" />
        <rect width="40" height="58" rx="6" fill="url(#oa-classic-solitaire-card)" stroke="#E7E0CE" strokeWidth="1" />
        <text
          x="10"
          y="16"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="12.5"
          fontWeight="900"
          fill="#0F172A"
        >
          Q
        </text>
        <path d="M21 24 C14 32 13 38 17.5 39.5 C19.5 40 20.4 39 20.4 39 L19 45 H23 L21.6 39 C21.6 39 22.5 40 24.5 39.5 C29 38 28 32 21 24 Z" fill="#0F172A" />
      </g>

      {/* Center hero fanned card: King of Diamonds */}
      <g transform="translate(40 26)">
        <rect x="0" y="4" width="42" height="62" rx="6.5" fill="rgba(5,46,22,0.5)" />
        <rect width="42" height="62" rx="6.5" fill="url(#oa-classic-solitaire-card)" stroke="#FDE68A" strokeWidth="1.2" />
        <text
          x="9.5"
          y="17"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="14"
          fontWeight="900"
          fill="#DC2626"
        >
          K
        </text>
        <path d="M9.5 20.5 L12.8 25 L9.5 29.5 L6.2 25 Z" fill="#DC2626" />
        {/* Big crisp crimson diamond centerpiece */}
        <path d="M21 22 L32 36 L21 50 L10 36 Z" fill="#DC2626" />
        <path d="M21 22 L32 36 L21 36 Z" fill="#EF4444" />
        {/* Tiny gold crown accent */}
        <path d="M16 37 L18 32 L21 35 L24 32 L26 37 Z" fill="#FDE047" />
        <text
          x="32.5"
          y="55"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="12"
          fontWeight="900"
          fill="#DC2626"
        >
          K
        </text>
      </g>

      {/* Subtle gold trim star */}
      <path d="M60 95 L61.8 99 L66 101 L61.8 103 L60 107 L58.2 103 L54 101 L58.2 99 Z" fill="#FEF08A" />
    </svg>
  );
}
