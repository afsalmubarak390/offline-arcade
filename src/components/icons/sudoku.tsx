import type { GameIconProps } from '@/core/types';

export default function IconSudoku({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-sudoku-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="52%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#3730A3" />
        </linearGradient>
        <linearGradient id="oa-sudoku-board" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#EDE9FE" />
        </linearGradient>
        <linearGradient id="oa-sudoku-active" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-sudoku-bg)" />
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

      {/* Soft backdrop sheen */}
      <circle cx="28" cy="24" r="24" fill="rgba(196,181,253,0.18)" />

      {/* Board drop shadow */}
      <rect x="18" y="21" width="84" height="84" rx="14" fill="rgba(30,27,75,0.42)" />

      {/* Board surface */}
      <rect x="18" y="18" width="84" height="84" rx="14" fill="url(#oa-sudoku-board)" />

      {/* Subtle tinted cells for row/column focus */}
      <rect x="46" y="18" width="28" height="84" fill="#DDD6FE" opacity="0.48" />
      <rect x="18" y="46" width="84" height="28" fill="#DDD6FE" opacity="0.48" />

      {/* Highlighted active cell (center) */}
      <rect x="47.5" y="47.5" width="25" height="25" rx="5" fill="url(#oa-sudoku-active)" />
      <rect
        x="47.5"
        y="47.5"
        width="25"
        height="25"
        rx="5"
        fill="none"
        stroke="#E0F2FE"
        strokeWidth="1.5"
      />

      {/* Bold 3x3 grid dividers */}
      <line x1="46" y1="18" x2="46" y2="102" stroke="#3730A3" strokeWidth="3" />
      <line x1="74" y1="18" x2="74" y2="102" stroke="#3730A3" strokeWidth="3" />
      <line x1="18" y1="46" x2="102" y2="46" stroke="#3730A3" strokeWidth="3" />
      <line x1="18" y1="74" x2="102" y2="74" stroke="#3730A3" strokeWidth="3" />

      {/* Subtle inner pencil marks inside empty top-right cell */}
      <circle cx="81" cy="25" r="1.4" fill="#8B5CF6" opacity="0.55" />
      <circle cx="88" cy="25" r="1.4" fill="#8B5CF6" opacity="0.55" />
      <circle cx="95" cy="32" r="1.4" fill="#8B5CF6" opacity="0.55" />

      {/* Subtle inner pencil marks inside empty bottom-left cell */}
      <circle cx="25" cy="81" r="1.4" fill="#8B5CF6" opacity="0.55" />
      <circle cx="32" cy="88" r="1.4" fill="#8B5CF6" opacity="0.55" />

      {/* Outer crisp frame */}
      <rect
        x="18"
        y="18"
        width="84"
        height="84"
        rx="14"
        fill="none"
        stroke="#312E81"
        strokeWidth="3"
      />

      {/* Digits: 9, 4, 7, 2 */}
      <text
        x="32"
        y="39"
        textAnchor="middle"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontSize="20"
        fontWeight="800"
        fill="#312E81"
      >
        9
      </text>
      <text
        x="60"
        y="39"
        textAnchor="middle"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontSize="20"
        fontWeight="800"
        fill="#6D28D9"
      >
        4
      </text>
      <text
        x="60"
        y="67"
        textAnchor="middle"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontSize="21"
        fontWeight="900"
        fill="#FFFFFF"
      >
        7
      </text>
      <text
        x="88"
        y="95"
        textAnchor="middle"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontSize="20"
        fontWeight="800"
        fill="#312E81"
      >
        2
      </text>
      <text
        x="32"
        y="67"
        textAnchor="middle"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontSize="19"
        fontWeight="700"
        fill="#4F46E5"
        opacity="0.7"
      >
        3
      </text>
    </svg>
  );
}
