import type { GameIconProps } from '@/core/types';

function Pip({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="2.6" fill="#0F172A" />
      <circle cx={cx - 0.6} cy={cy + 0.7} r="1.4" fill="#334155" fillOpacity="0.45" />
    </g>
  );
}

export default function IconDominoes({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-dominoes-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#115E59" />
          <stop offset="55%" stopColor="#134E4A" />
          <stop offset="100%" stopColor="#042F2E" />
        </linearGradient>
        <radialGradient id="oa-dominoes-glow" cx="30%" cy="22%" r="68%">
          <stop offset="0%" stopColor="#5EEAD4" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#042F2E" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oa-dominoes-ivory" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="55%" stopColor="#FEF3C7" />
          <stop offset="100%" stopColor="#E7E5E4" />
        </linearGradient>
        <linearGradient id="oa-dominoes-edge" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#D6D3D1" />
          <stop offset="100%" stopColor="#A8A29E" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-dominoes-bg)" />
      <rect width="120" height="120" rx="26" fill="url(#oa-dominoes-glow)" />

      {/* Back horizontal domino tile: 4 | 2 */}
      <g transform="translate(65, 76) rotate(-14)">
        <rect x="-35" y="-16" width="70" height="36" rx="7" fill="#022C22" fillOpacity="0.48" transform="translate(1, 3.5)" />
        <rect x="-35" y="-15" width="70" height="34" rx="7" fill="url(#oa-dominoes-edge)" />
        <rect x="-35" y="-18" width="70" height="34" rx="7" fill="url(#oa-dominoes-ivory)" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="1" />
        {/* Center divider bar */}
        <line x1="0" y1="-13" x2="0" y2="11" stroke="#0F766E" strokeWidth="2.2" strokeLinecap="round" />
        {/* Brass spinner pin */}
        <circle cx="0" cy="-1" r="2.2" fill="#D97706" />
        <circle cx="-0.6" cy="-1.6" r="0.8" fill="#FEF3C7" />
        {/* Left half: 4 pips */}
        <Pip cx={-24} cy={-8} />
        <Pip cx={-11} cy={-8} />
        <Pip cx={-24} cy={6} />
        <Pip cx={-11} cy={6} />
        {/* Right half: 2 pips */}
        <Pip cx={11} cy={-8} />
        <Pip cx={24} cy={6} />
      </g>

      {/* Front vertical domino tile: 6 | 4 */}
      <g transform="translate(46, 51) rotate(-20)">
        <rect x="-18" y="-36" width="36" height="72" rx="7.5" fill="#022C22" fillOpacity="0.52" transform="translate(2, 4)" />
        <rect x="-18" y="-34" width="36" height="71" rx="7.5" fill="url(#oa-dominoes-edge)" />
        <rect x="-18" y="-37" width="36" height="71" rx="7.5" fill="url(#oa-dominoes-ivory)" stroke="#FFFFFF" strokeWidth="1.2" />
        {/* Subtle gloss highlight */}
        <rect x="-15" y="-34" width="10" height="64" rx="4" fill="#FFFFFF" fillOpacity="0.35" />
        {/* Center divider bar */}
        <line x1="-13" y1="-1.5" x2="13" y2="-1.5" stroke="#0F766E" strokeWidth="2.4" strokeLinecap="round" />
        {/* Brass spinner pin */}
        <circle cx="0" cy="-1.5" r="2.4" fill="#D97706" />
        <circle cx="-0.7" cy="-2.2" r="0.8" fill="#FEF3C7" />
        {/* Top half: 6 pips */}
        <Pip cx={-8.5} cy={-26.5} />
        <Pip cx={8.5} cy={-26.5} />
        <Pip cx={-8.5} cy={-18.5} />
        <Pip cx={8.5} cy={-18.5} />
        <Pip cx={-8.5} cy={-10.5} />
        <Pip cx={8.5} cy={-10.5} />
        {/* Bottom half: 4 pips */}
        <Pip cx={-8} cy={8.5} />
        <Pip cx={8} cy={8.5} />
        <Pip cx={-8} cy={22.5} />
        <Pip cx={8} cy={22.5} />
      </g>

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
