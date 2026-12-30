import type { GameIconProps } from '@/core/types';

export default function IconCheckers({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-checkers-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7C2D12" />
          <stop offset="52%" stopColor="#9A3412" />
          <stop offset="100%" stopColor="#431407" />
        </linearGradient>
        <linearGradient id="oa-checkers-red" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F87171" />
          <stop offset="50%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
        <linearGradient id="oa-checkers-cream" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="60%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <clipPath id="oa-checkers-clip">
          <rect x="16" y="16" width="88" height="88" rx="16" />
        </clipPath>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-checkers-bg)" />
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

      {/* Angled wooden checkerboard */}
      <g clipPath="url(#oa-checkers-clip)">
        <rect x="16" y="16" width="88" height="88" fill="#5C240E" />
        <g transform="rotate(-14 60 60)">
          <rect x="2" y="2" width="38" height="38" fill="#FDE68A" opacity="0.82" />
          <rect x="78" y="2" width="38" height="38" fill="#FDE68A" opacity="0.82" />
          <rect x="40" y="40" width="38" height="38" fill="#FDE68A" opacity="0.82" />
          <rect x="2" y="78" width="38" height="38" fill="#FDE68A" opacity="0.82" />
          <rect x="78" y="78" width="38" height="38" fill="#FDE68A" opacity="0.82" />
        </g>
      </g>
      <rect
        x="16"
        y="16"
        width="88"
        height="88"
        rx="16"
        fill="none"
        stroke="#451A03"
        strokeWidth="3"
      />

      {/* Stacked Cream Disc (lower right) */}
      <g transform="translate(76 76)">
        <ellipse cx="0" cy="10" rx="21" ry="11" fill="rgba(41,14,4,0.45)" />
        {/* Lower disc */}
        <path d="M-20 0 V7 A20 10 0 0 0 20 7 V0 Z" fill="#B45309" />
        <ellipse cx="0" cy="0" rx="20" ry="10" fill="url(#oa-checkers-cream)" stroke="#FFFBEB" strokeWidth="1" />
        {/* Upper stacked disc */}
        <path d="M-20 -9 V-2 A20 10 0 0 0 20 -2 V-9 Z" fill="#B45309" />
        <ellipse cx="0" cy="-9" rx="20" ry="10" fill="url(#oa-checkers-cream)" stroke="#FFFBEB" strokeWidth="1.2" />
        <ellipse cx="0" cy="-9" rx="14" ry="6.5" fill="none" stroke="#D97706" strokeWidth="1.4" opacity="0.7" />
        <ellipse cx="0" cy="-9" rx="7" ry="3.2" fill="none" stroke="#D97706" strokeWidth="1.2" opacity="0.6" />
      </g>

      {/* Stacked Crimson King Disc (upper left) */}
      <g transform="translate(42 54)">
        <ellipse cx="0" cy="11" rx="21" ry="11" fill="rgba(41,14,4,0.48)" />
        {/* Lower disc */}
        <path d="M-20 1 V8 A20 10 0 0 0 20 8 V1 Z" fill="#7F1D1D" />
        <ellipse cx="0" cy="1" rx="20" ry="10" fill="url(#oa-checkers-red)" />
        {/* Upper disc */}
        <path d="M-20 -8 V-1 A20 10 0 0 0 20 -1 V-8 Z" fill="#7F1D1D" />
        <ellipse cx="0" cy="-8" rx="20" ry="10" fill="url(#oa-checkers-red)" stroke="#FCA5A5" strokeWidth="1.2" />
        <ellipse cx="0" cy="-8" rx="14.5" ry="6.8" fill="none" stroke="#991B1B" strokeWidth="1.5" />
        {/* Gold King Crown emblem */}
        <path
          d="M-8 -5 L-9 -12 L-3 -8.5 L0 -14 L3 -8.5 L9 -12 L8 -5 Z"
          fill="#FEF08A"
          stroke="#B45309"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      </g>

      {/* Jump arc arrow arching over */}
      <path
        d="M46 33 Q71 14 88 48"
        fill="none"
        stroke="#FEF08A"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeDasharray="5 4"
      />
      <path
        d="M83 45 L89 51 L91 42"
        fill="none"
        stroke="#FEF08A"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
