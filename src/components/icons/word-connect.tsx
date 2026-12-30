import type { GameIconProps } from '@/core/types';

const LETTERS = [
  { ch: 'W', x: 60, y: 31 },
  { ch: 'O', x: 87.5, y: 51 },
  { ch: 'R', x: 77, y: 83.5 },
  { ch: 'D', x: 43, y: 83.5 },
  { ch: 'S', x: 32.5, y: 51 },
];

export default function IconWordConnect({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-word-connect-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="52%" stopColor="#6D28D9" />
          <stop offset="100%" stopColor="#4C1D95" />
        </linearGradient>
        <radialGradient id="oa-word-connect-glow" cx="50%" cy="22%" r="68%">
          <stop offset="0%" stopColor="#DDD6FE" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#4C1D95" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oa-word-connect-ribbon" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
        <radialGradient id="oa-word-connect-wheel" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#2E1065" stopOpacity="0.45" />
        </radialGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-word-connect-bg)" />
      <rect width="120" height="120" rx="26" fill="url(#oa-word-connect-glow)" />

      {/* Circular letter wheel disc */}
      <circle cx="60" cy="62" r="43" fill="#1E1B4B" fillOpacity="0.4" />
      <circle cx="60" cy="60" r="43" fill="url(#oa-word-connect-wheel)" stroke="#DDD6FE" strokeOpacity="0.45" strokeWidth="2" />
      <circle cx="60" cy="60" r="29" fill="none" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="1.5" strokeDasharray="3 5" />

      {/* Glowing amber swipe ribbon connecting W -> O -> R -> D -> S */}
      <polyline
        points="60,31 87.5,51 77,83.5 43,83.5"
        fill="none"
        stroke="#FBBF24"
        strokeOpacity="0.34"
        strokeWidth="15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points="60,31 87.5,51 77,83.5 43,83.5"
        fill="none"
        stroke="url(#oa-word-connect-ribbon)"
        strokeWidth="8.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points="60,31 87.5,51 77,83.5 43,83.5"
        fill="none"
        stroke="#FEF9C3"
        strokeOpacity="0.75"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Five letter nodes */}
      {LETTERS.map(({ ch, x, y }, idx) => {
        const isActive = idx < 4;
        return (
          <g key={ch}>
            <circle cx={x} cy={y + 2} r="12.5" fill="#1E1B4B" fillOpacity="0.42" />
            <circle
              cx={x}
              cy={y}
              r="12.5"
              fill={isActive ? '#FFFFFF' : '#EDE9FE'}
              stroke={isActive ? '#FBBF24' : '#C4B5FD'}
              strokeWidth={isActive ? '2.4' : '1.4'}
            />
            <text
              x={x}
              y={y + 5.5}
              textAnchor="middle"
              fontFamily="system-ui, -apple-system, sans-serif"
              fontWeight="900"
              fontSize="14.5"
              fill={isActive ? '#5B21B6' : '#6D28D9'}
            >
              {ch}
            </text>
          </g>
        );
      })}

      {/* Small sparkle at active tail */}
      <circle cx="43" cy="67" r="2" fill="#FEF08A" />

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
