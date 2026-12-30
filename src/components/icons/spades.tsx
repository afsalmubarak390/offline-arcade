import type { GameIconProps } from '@/core/types';

export default function IconSpades({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-spades-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E3A8A" />
          <stop offset="52%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id="oa-spades-edge" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="50%" stopColor="#7DD3FC" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
        <linearGradient id="oa-spades-obsidian" x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="48%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-spades-bg)" />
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

      {/* Subtle radial glow behind emblem */}
      <circle cx="60" cy="58" r="34" fill="rgba(56,189,248,0.16)" />

      {/* Left tilted trick card */}
      <g transform="translate(18 33) rotate(-20 18 26)">
        <rect x="0" y="3" width="32" height="46" rx="5" fill="rgba(2,6,23,0.42)" />
        <rect width="32" height="46" rx="5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
        <path d="M16 14 L21 22 L16 30 L11 22 Z" fill="#EF4444" />
        <circle cx="7" cy="9" r="2.2" fill="#EF4444" />
      </g>

      {/* Right tilted trick card */}
      <g transform="translate(70 33) rotate(20 18 26)">
        <rect x="0" y="3" width="32" height="46" rx="5" fill="rgba(2,6,23,0.42)" />
        <rect width="32" height="46" rx="5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
        <path d="M16 14 C10 21 10 26 14 27 L13 32 H19 L18 27 C22 26 22 21 16 14 Z" fill="#1E293B" />
        <circle cx="25" cy="9" r="2.2" fill="#1E293B" />
      </g>

      {/* Center hero obsidian spade emblem */}
      <g transform="translate(60 58)">
        {/* Drop shadow */}
        <path
          d="M0 -34 C-22 -12 -33 3 -31 15 C-29 26 -17 30 -7 23 L-11 38 H11 L7 23 C17 30 29 26 31 15 C33 3 22 -12 0 -34 Z"
          transform="translate(0 3)"
          fill="rgba(2,6,23,0.52)"
        />
        {/* Outer metallic silver-cyan rim */}
        <path
          d="M0 -34 C-22 -12 -33 3 -31 15 C-29 26 -17 30 -7 23 L-11 38 H11 L7 23 C17 30 29 26 31 15 C33 3 22 -12 0 -34 Z"
          fill="url(#oa-spades-obsidian)"
          stroke="url(#oa-spades-edge)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Sculpted left specular highlight facet */}
        <path
          d="M0 -29 C-18 -9 -26 4 -24 14 C-23 20 -15 22 -9 18 C-14 6 -10 -12 0 -29 Z"
          fill="rgba(186,230,253,0.22)"
        />
        {/* Crisp star glint */}
        <path d="M-12 -2 L-10.5 2 L-6.5 3.5 L-10.5 5 L-12 9 L-13.5 5 L-17.5 3.5 L-13.5 2 Z" fill="#E0F2FE" />
      </g>
    </svg>
  );
}
