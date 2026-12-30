import type { GameIconProps } from '@/core/types';

const GRID_LETTERS = [
  ['P', 'S', 'T', 'R'],
  ['M', 'L', 'O', 'K'],
  ['B', 'N', 'A', 'E'],
  ['C', 'U', 'D', 'Y'],
];

export default function IconWordSearch({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-word-search-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="52%" stopColor="#0891B2" />
          <stop offset="100%" stopColor="#0E7490" />
        </linearGradient>
        <radialGradient id="oa-word-search-glow" cx="25%" cy="18%" r="70%">
          <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#0E7490" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oa-word-search-pill" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.88" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-word-search-bg)" />
      <rect width="120" height="120" rx="26" fill="url(#oa-word-search-glow)" />

      {/* Clean rounded letter-grid card */}
      <rect x="16" y="18" width="82" height="82" rx="14" fill="#082F49" fillOpacity="0.38" />
      <rect x="16" y="16" width="82" height="82" rx="14" fill="#FFFFFF" fillOpacity="0.96" />

      {/* Diagonal translucent highlight pill across P - L - A - Y */}
      <line
        x1="28"
        y1="28"
        x2="86"
        y2="86"
        stroke="url(#oa-word-search-pill)"
        strokeWidth="17"
        strokeLinecap="round"
        strokeOpacity="0.72"
      />
      <line
        x1="28"
        y1="28"
        x2="86"
        y2="86"
        stroke="#FEF9C3"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeOpacity="0.65"
        transform="translate(-1.5, -2.5)"
      />

      {/* 4x4 letter grid */}
      <g
        textAnchor="middle"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontWeight="800"
        fontSize="13.5"
      >
        {GRID_LETTERS.map((row, r) =>
          row.map((ch, c) => {
            const x = 28 + c * 19.3;
            const y = 32.5 + r * 19.3;
            const isHighlighted = r === c;
            return (
              <text
                key={`${r}-${c}`}
                x={x}
                y={y}
                fill={isHighlighted ? '#0F172A' : '#334155'}
                fillOpacity={isHighlighted ? 1 : 0.72}
                fontWeight={isHighlighted ? 900 : 700}
              >
                {ch}
              </text>
            );
          })
        )}
      </g>

      {/* Minimal magnifying glass overlapping bottom-right */}
      <g transform="translate(81, 80)">
        {/* Drop shadow */}
        <circle cx="0" cy="2.5" r="18" fill="#082F49" fillOpacity="0.35" />
        {/* Handle */}
        <line x1="12" y1="12" x2="23" y2="23" stroke="#0F172A" strokeOpacity="0.38" strokeWidth="9" strokeLinecap="round" transform="translate(0, 2)" />
        <line x1="12" y1="12" x2="23" y2="23" stroke="#F59E0B" strokeWidth="8" strokeLinecap="round" />
        <line x1="13" y1="11.5" x2="22" y2="20.5" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" />
        {/* Glass lens tint */}
        <circle cx="0" cy="0" r="17" fill="#38BDF8" fillOpacity="0.24" />
        {/* Lens specular arc */}
        <path d="M-9.5 -7.5 A12 12 0 0 1 5 -11" fill="none" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="2.6" strokeLinecap="round" />
        {/* Metallic rim */}
        <circle cx="0" cy="0" r="17" fill="none" stroke="#FFFFFF" strokeWidth="4.2" />
        <circle cx="0" cy="0" r="19" fill="none" stroke="#0E7490" strokeOpacity="0.45" strokeWidth="1.2" />
      </g>

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
