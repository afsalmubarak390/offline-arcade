import type { GameIconProps } from '@/core/types';

export default function IconWordGuess({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-word-guess-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="52%" stopColor="#047857" />
          <stop offset="100%" stopColor="#064E3B" />
        </linearGradient>
        <radialGradient id="oa-word-guess-glow" cx="30%" cy="20%" r="68%">
          <stop offset="0%" stopColor="#A7F3D0" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#064E3B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oa-word-guess-green" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
        <linearGradient id="oa-word-guess-amber" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FCD34D" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="oa-word-guess-slate" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#64748B" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-word-guess-bg)" />
      <rect width="120" height="120" rx="26" fill="url(#oa-word-guess-glow)" />

      {/* Staggered rounded word-guess tiles: P (green), L (amber), A (slate), Y (green) */}
      {/* Top-left: P — exact green */}
      <g transform="translate(38, 39) rotate(-6)">
        <rect x="-17" y="-15" width="34" height="34" rx="8" fill="#022C22" fillOpacity="0.42" />
        <rect x="-17" y="-18" width="34" height="34" rx="8" fill="url(#oa-word-guess-green)" stroke="#DCFCE7" strokeOpacity="0.7" strokeWidth="1.4" />
        <rect x="-14" y="-15" width="28" height="7" rx="3.5" fill="#FFFFFF" fillOpacity="0.25" />
        <text x="0" y="6.5" textAnchor="middle" fontFamily="system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="22" fill="#FFFFFF">P</text>
      </g>

      {/* Top-right: L — present amber */}
      <g transform="translate(81, 41) rotate(5)">
        <rect x="-17" y="-15" width="34" height="34" rx="8" fill="#022C22" fillOpacity="0.42" />
        <rect x="-17" y="-18" width="34" height="34" rx="8" fill="url(#oa-word-guess-amber)" stroke="#FEF9C3" strokeOpacity="0.7" strokeWidth="1.4" />
        <rect x="-14" y="-15" width="28" height="7" rx="3.5" fill="#FFFFFF" fillOpacity="0.28" />
        <text x="0" y="6.5" textAnchor="middle" fontFamily="system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="22" fill="#FFFFFF">L</text>
      </g>

      {/* Bottom-left: A — absent slate */}
      <g transform="translate(40, 81) rotate(4)">
        <rect x="-17" y="-15" width="34" height="34" rx="8" fill="#022C22" fillOpacity="0.42" />
        <rect x="-17" y="-18" width="34" height="34" rx="8" fill="url(#oa-word-guess-slate)" stroke="#CBD5E1" strokeOpacity="0.45" strokeWidth="1.4" />
        <rect x="-14" y="-15" width="28" height="7" rx="3.5" fill="#FFFFFF" fillOpacity="0.18" />
        <text x="0" y="6.5" textAnchor="middle" fontFamily="system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="22" fill="#F8FAFC">A</text>
      </g>

      {/* Bottom-right: Y — exact green */}
      <g transform="translate(82, 79) rotate(-5)">
        <rect x="-17" y="-15" width="34" height="34" rx="8" fill="#022C22" fillOpacity="0.42" />
        <rect x="-17" y="-18" width="34" height="34" rx="8" fill="url(#oa-word-guess-green)" stroke="#DCFCE7" strokeOpacity="0.7" strokeWidth="1.4" />
        <rect x="-14" y="-15" width="28" height="7" rx="3.5" fill="#FFFFFF" fillOpacity="0.25" />
        <text x="0" y="6.5" textAnchor="middle" fontFamily="system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="22" fill="#FFFFFF">Y</text>
      </g>

      {/* Tiny sparkle accents */}
      <circle cx="60" cy="20" r="2" fill="#FEF08A" />
      <circle cx="60" cy="100" r="1.8" fill="#A7F3D0" fillOpacity="0.8" />

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
