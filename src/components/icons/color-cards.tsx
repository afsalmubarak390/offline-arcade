import type { GameIconProps } from '@/core/types';

export default function IconColorCards({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-color-cards-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="52%" stopColor="#3B0764" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id="oa-color-cards-coral" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
        <linearGradient id="oa-color-cards-amber" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FCD34D" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="oa-color-cards-emerald" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id="oa-color-cards-cyan" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-color-cards-bg)" />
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

      {/* Ambient violet glow */}
      <circle cx="60" cy="62" r="36" fill="rgba(168,85,247,0.18)" />

      {/* Card 1: Coral (far left) — Triangle colorblind mark */}
      <g transform="translate(22 31) rotate(-26 17 30)">
        <rect x="0" y="3" width="34" height="54" rx="6.5" fill="rgba(2,6,23,0.45)" />
        <rect width="34" height="54" rx="6.5" fill="#F8FAFC" />
        <rect x="3" y="3" width="28" height="48" rx="4.5" fill="url(#oa-color-cards-coral)" />
        <polygon points="10.5,8 15,15.5 6,15.5" fill="#FFFFFF" />
      </g>

      {/* Card 2: Amber (mid-left) — Circle colorblind mark */}
      <g transform="translate(34 25) rotate(-9 17 30)">
        <rect x="0" y="3" width="34" height="54" rx="6.5" fill="rgba(2,6,23,0.42)" />
        <rect width="34" height="54" rx="6.5" fill="#F8FAFC" />
        <rect x="3" y="3" width="28" height="48" rx="4.5" fill="url(#oa-color-cards-amber)" />
        <circle cx="10.5" cy="11.5" r="4.2" fill="#FFFFFF" />
      </g>

      {/* Card 3: Emerald (mid-right) — Square colorblind mark */}
      <g transform="translate(52 25) rotate(9 17 30)">
        <rect x="0" y="3" width="34" height="54" rx="6.5" fill="rgba(2,6,23,0.42)" />
        <rect width="34" height="54" rx="6.5" fill="#F8FAFC" />
        <rect x="3" y="3" width="28" height="48" rx="4.5" fill="url(#oa-color-cards-emerald)" />
        <rect x="19.5" y="7.5" width="7.6" height="7.6" rx="1.4" fill="#FFFFFF" />
      </g>

      {/* Card 4: Cyan (far right) — Diamond colorblind mark */}
      <g transform="translate(64 31) rotate(26 17 30)">
        <rect x="0" y="3" width="34" height="54" rx="6.5" fill="rgba(2,6,23,0.45)" />
        <rect width="34" height="54" rx="6.5" fill="#F8FAFC" />
        <rect x="3" y="3" width="28" height="48" rx="4.5" fill="url(#oa-color-cards-cyan)" />
        <polygon points="23,7.5 27.5,12 23,16.5 18.5,12" fill="#FFFFFF" />
      </g>

      {/* Original foreground 4-petal diamond prism centerpiece */}
      <g transform="translate(60 72)">
        {/* Shadow */}
        <polygon points="0,-24 24,0 0,24 -24,0" transform="translate(0 3)" fill="rgba(2,6,23,0.55)" />
        {/* Dark frame diamond */}
        <polygon points="0,-23 23,0 0,23 -23,0" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2.4" strokeLinejoin="round" />
        {/* Top petal: Amber */}
        <polygon points="0,-18.5 9,-9.5 0,0 -9,-9.5" fill="#FBBF24" />
        {/* Right petal: Cyan */}
        <polygon points="18.5,0 9.5,9 0,0 9.5,-9" fill="#22D3EE" />
        {/* Bottom petal: Emerald */}
        <polygon points="0,18.5 -9,9.5 0,0 9,9.5" fill="#34D399" />
        {/* Left petal: Coral */}
        <polygon points="-18.5,0 -9.5,-9 0,0 -9.5,9" fill="#FB7185" />
        {/* Crisp white center diamond */}
        <polygon points="0,-6.5 6.5,0 0,6.5 -6.5,0" fill="#FFFFFF" />
      </g>
    </svg>
  );
}
