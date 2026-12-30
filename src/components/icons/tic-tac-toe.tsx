import type { GameIconProps } from '@/core/types';

export default function IconTicTacToe({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-tic-tac-toe-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="50%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#312E81" />
        </linearGradient>
        <radialGradient id="oa-tic-tac-toe-glow" cx="25%" cy="18%" r="70%">
          <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#312E81" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oa-tic-tac-toe-grid" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#C7D2FE" />
        </linearGradient>
        <linearGradient id="oa-tic-tac-toe-x" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="45%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
        <linearGradient id="oa-tic-tac-toe-o" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="55%" stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#0891B2" />
        </linearGradient>
        <linearGradient id="oa-tic-tac-toe-win" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-tic-tac-toe-bg)" />
      <rect width="120" height="120" rx="26" fill="url(#oa-tic-tac-toe-glow)" />

      {/* Subtle board panel */}
      <rect x="16" y="18" width="88" height="88" rx="18" fill="#1E1B4B" fillOpacity="0.34" />

      {/* Grid shadow */}
      <g stroke="#1E1B4B" strokeOpacity="0.45" strokeWidth="6" strokeLinecap="round" transform="translate(0, 2.5)">
        <line x1="46" y1="21" x2="46" y2="99" />
        <line x1="74" y1="21" x2="74" y2="99" />
        <line x1="21" y1="46" x2="99" y2="46" />
        <line x1="21" y1="74" x2="99" y2="74" />
      </g>

      {/* Bold rounded # grid */}
      <g stroke="url(#oa-tic-tac-toe-grid)" strokeWidth="5.5" strokeLinecap="round">
        <line x1="46" y1="21" x2="46" y2="99" />
        <line x1="74" y1="21" x2="74" y2="99" />
        <line x1="21" y1="46" x2="99" y2="46" />
        <line x1="21" y1="74" x2="99" y2="74" />
      </g>

      {/* Coral X crosses (diagonal winning trio + extra accents) */}
      {/* Top-left X */}
      <g stroke="#1E1B4B" strokeOpacity="0.35" strokeWidth="6.5" strokeLinecap="round" transform="translate(0, 2)">
        <line x1="24" y1="24" x2="38" y2="38" />
        <line x1="38" y1="24" x2="24" y2="38" />
      </g>
      <g stroke="url(#oa-tic-tac-toe-x)" strokeWidth="5.5" strokeLinecap="round">
        <line x1="24" y1="24" x2="38" y2="38" />
        <line x1="38" y1="24" x2="24" y2="38" />
      </g>

      {/* Center X */}
      <g stroke="#1E1B4B" strokeOpacity="0.35" strokeWidth="6.5" strokeLinecap="round" transform="translate(0, 2)">
        <line x1="53" y1="53" x2="67" y2="67" />
        <line x1="67" y1="53" x2="53" y2="67" />
      </g>
      <g stroke="url(#oa-tic-tac-toe-x)" strokeWidth="5.5" strokeLinecap="round">
        <line x1="53" y1="53" x2="67" y2="67" />
        <line x1="67" y1="53" x2="53" y2="67" />
      </g>

      {/* Bottom-right X */}
      <g stroke="#1E1B4B" strokeOpacity="0.35" strokeWidth="6.5" strokeLinecap="round" transform="translate(0, 2)">
        <line x1="82" y1="82" x2="96" y2="96" />
        <line x1="96" y1="82" x2="82" y2="96" />
      </g>
      <g stroke="url(#oa-tic-tac-toe-x)" strokeWidth="5.5" strokeLinecap="round">
        <line x1="82" y1="82" x2="96" y2="96" />
        <line x1="96" y1="82" x2="82" y2="96" />
      </g>

      {/* Cyan O rings */}
      {/* Top-right O */}
      <circle cx="89" cy="33" r="8.5" fill="none" stroke="#1E1B4B" strokeOpacity="0.35" strokeWidth="5.5" />
      <circle cx="89" cy="31" r="8.5" fill="none" stroke="url(#oa-tic-tac-toe-o)" strokeWidth="5" />
      <path d="M84 26.5 A7 7 0 0 1 92 25" fill="none" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.6" strokeLinecap="round" />

      {/* Bottom-left O */}
      <circle cx="31" cy="91" r="8.5" fill="none" stroke="#1E1B4B" strokeOpacity="0.35" strokeWidth="5.5" />
      <circle cx="31" cy="89" r="8.5" fill="none" stroke="url(#oa-tic-tac-toe-o)" strokeWidth="5" />
      <path d="M26 84.5 A7 7 0 0 1 34 83" fill="none" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.6" strokeLinecap="round" />

      {/* Mid-left O */}
      <circle cx="31" cy="62" r="7.5" fill="none" stroke="#1E1B4B" strokeOpacity="0.3" strokeWidth="5" />
      <circle cx="31" cy="60" r="7.5" fill="none" stroke="url(#oa-tic-tac-toe-o)" strokeWidth="4.6" />

      {/* Diagonal gold win line with glow halo */}
      <line x1="20" y1="20" x2="100" y2="100" stroke="#FBBF24" strokeOpacity="0.35" strokeWidth="12" strokeLinecap="round" />
      <line x1="20" y1="20" x2="100" y2="100" stroke="#78350F" strokeOpacity="0.35" strokeWidth="7" strokeLinecap="round" transform="translate(0, 1.5)" />
      <line x1="20" y1="20" x2="100" y2="100" stroke="url(#oa-tic-tac-toe-win)" strokeWidth="5.5" strokeLinecap="round" />
      <line x1="22" y1="20.5" x2="98" y2="96.5" stroke="#FEF9C3" strokeOpacity="0.85" strokeWidth="1.8" strokeLinecap="round" />

      {/* Win sparkle dots */}
      <circle cx="20" cy="20" r="3" fill="#FEF9C3" />
      <circle cx="100" cy="100" r="3" fill="#FEF9C3" />

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
