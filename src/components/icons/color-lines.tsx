import type { GameIconProps } from '@/core/types';

export default function IconColorLines({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-color-lines-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E1B4B" />
          <stop offset="52%" stopColor="#312E81" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id="oa-color-lines-board" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#171738" />
          <stop offset="100%" stopColor="#0B0F1F" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-color-lines-bg)" />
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

      {/* Dark recessed grid board */}
      <rect x="16" y="16" width="88" height="88" rx="16" fill="url(#oa-color-lines-board)" stroke="#3730A3" strokeWidth="1.5" />

      {/* Subtle 4x4 grid dots */}
      <g fill="#475569" opacity="0.55">
        <circle cx="30" cy="30" r="2.2" />
        <circle cx="50" cy="30" r="2.2" />
        <circle cx="70" cy="30" r="2.2" />
        <circle cx="90" cy="30" r="2.2" />
        <circle cx="30" cy="50" r="2.2" />
        <circle cx="50" cy="50" r="2.2" />
        <circle cx="70" cy="50" r="2.2" />
        <circle cx="90" cy="50" r="2.2" />
        <circle cx="30" cy="70" r="2.2" />
        <circle cx="50" cy="70" r="2.2" />
        <circle cx="70" cy="70" r="2.2" />
        <circle cx="90" cy="70" r="2.2" />
        <circle cx="30" cy="90" r="2.2" />
        <circle cx="50" cy="90" r="2.2" />
        <circle cx="70" cy="90" r="2.2" />
        <circle cx="90" cy="90" r="2.2" />
      </g>

      {/* Neon Cyan Pipe (outer L: (30,30) -> (30,90) -> (90,90)) */}
      <path
        d="M30 30 V82 Q30 90 38 90 H90"
        fill="none"
        stroke="#06B6D4"
        strokeWidth="16"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.26"
      />
      <path
        d="M30 30 V82 Q30 90 38 90 H90"
        fill="none"
        stroke="#22D3EE"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M30 30 V82 Q30 90 38 90 H90"
        fill="none"
        stroke="#CFFAFE"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.7"
      />

      {/* Neon Coral Pipe ((50,30) -> (50,70) -> (70,70)) */}
      <path
        d="M50 30 V62 Q50 70 58 70 H70"
        fill="none"
        stroke="#F43F5E"
        strokeWidth="16"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.26"
      />
      <path
        d="M50 30 V62 Q50 70 58 70 H70"
        fill="none"
        stroke="#FB7185"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M50 30 V62 Q50 70 58 70 H70"
        fill="none"
        stroke="#FFE4E6"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.7"
      />

      {/* Neon Lime Pipe ((70,30) -> (90,30) -> (90,70)) */}
      <path
        d="M70 30 H82 Q90 30 90 38 V70"
        fill="none"
        stroke="#84CC16"
        strokeWidth="16"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.26"
      />
      <path
        d="M70 30 H82 Q90 30 90 38 V70"
        fill="none"
        stroke="#A3E635"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M70 30 H82 Q90 30 90 38 V70"
        fill="none"
        stroke="#ECFCCB"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.7"
      />

      {/* Glowing endpoint spheres */}
      {/* Cyan endpoints */}
      <circle cx="30" cy="30" r="8.5" fill="#0891B2" />
      <circle cx="30" cy="30" r="6.8" fill="#22D3EE" />
      <circle cx="28" cy="28" r="2.2" fill="#FFFFFF" opacity="0.85" />
      <circle cx="90" cy="90" r="8.5" fill="#0891B2" />
      <circle cx="90" cy="90" r="6.8" fill="#22D3EE" />
      <circle cx="88" cy="88" r="2.2" fill="#FFFFFF" opacity="0.85" />

      {/* Coral endpoints */}
      <circle cx="50" cy="30" r="8.5" fill="#BE123C" />
      <circle cx="50" cy="30" r="6.8" fill="#FB7185" />
      <circle cx="48" cy="28" r="2.2" fill="#FFFFFF" opacity="0.85" />
      <circle cx="70" cy="70" r="8.5" fill="#BE123C" />
      <circle cx="70" cy="70" r="6.8" fill="#FB7185" />
      <circle cx="68" cy="68" r="2.2" fill="#FFFFFF" opacity="0.85" />

      {/* Lime endpoints */}
      <circle cx="70" cy="30" r="8.5" fill="#4D7C0F" />
      <circle cx="70" cy="30" r="6.8" fill="#A3E635" />
      <circle cx="68" cy="28" r="2.2" fill="#FFFFFF" opacity="0.85" />
      <circle cx="90" cy="70" r="8.5" fill="#4D7C0F" />
      <circle cx="90" cy="70" r="6.8" fill="#A3E635" />
      <circle cx="88" cy="68" r="2.2" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );
}
