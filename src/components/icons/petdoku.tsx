import type { GameIconProps } from '@/core/types';

export default function IconPetdoku({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-petdoku-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="52%" stopColor="#EC4899" />
          <stop offset="100%" stopColor="#BE185D" />
        </linearGradient>
        <linearGradient id="oa-petdoku-card" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#FCE7F3" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-petdoku-bg)" />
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

      {/* Board shadow */}
      <rect x="16" y="19" width="88" height="88" rx="18" fill="rgba(131,24,67,0.34)" />
      {/* Board frame */}
      <rect x="16" y="16" width="88" height="88" rx="18" fill="url(#oa-petdoku-card)" />

      {/* 2x2 pastel cells */}
      <rect x="21" y="21" width="37" height="37" rx="10" fill="#FEF3C7" />
      <rect x="62" y="21" width="37" height="37" rx="10" fill="#DBEAFE" />
      <rect x="21" y="62" width="37" height="37" rx="10" fill="#FCE7F3" />
      <rect x="62" y="62" width="37" height="37" rx="10" fill="#DCFCE7" />

      {/* TOP-LEFT: Cute Cat */}
      <g transform="translate(39.5 41)">
        {/* Ears */}
        <path d="M-11 -4 L-12 -15 L-3 -9 Z" fill="#F59E0B" />
        <path d="M11 -4 L12 -15 L3 -9 Z" fill="#F59E0B" />
        <path d="M-9.5 -6 L-10.2 -12 L-5 -8.5 Z" fill="#FDA4AF" />
        <path d="M9.5 -6 L10.2 -12 L5 -8.5 Z" fill="#FDA4AF" />
        {/* Head */}
        <ellipse cx="0" cy="1" rx="12.5" ry="10.5" fill="#FBBF24" />
        {/* Eyes */}
        <circle cx="-4.5" cy="0" r="2" fill="#451A03" />
        <circle cx="4.5" cy="0" r="2" fill="#451A03" />
        <circle cx="-5" cy="-0.7" r="0.7" fill="#FFFFFF" />
        <circle cx="4" cy="-0.7" r="0.7" fill="#FFFFFF" />
        {/* Nose & mouth */}
        <path d="M-2 3.2 L2 3.2 L0 5.4 Z" fill="#EC4899" />
        <path d="M-3 6.2 Q0 8 3 6.2" fill="none" stroke="#92400E" strokeWidth="1.2" strokeLinecap="round" />
        {/* Whiskers */}
        <path d="M-10 3 L-14.5 2 M-10 5.5 L-14.5 6.5" stroke="#B45309" strokeWidth="1.1" strokeLinecap="round" />
        <path d="M10 3 L14.5 2 M10 5.5 L14.5 6.5" stroke="#B45309" strokeWidth="1.1" strokeLinecap="round" />
      </g>

      {/* TOP-RIGHT: Cute Puppy */}
      <g transform="translate(80.5 41)">
        {/* Floppy ears */}
        <ellipse cx="-11.5" cy="2" rx="4.5" ry="9" transform="rotate(14 -11.5 2)" fill="#92400E" />
        <ellipse cx="11.5" cy="2" rx="4.5" ry="9" transform="rotate(-14 11.5 2)" fill="#92400E" />
        {/* Head */}
        <circle cx="0" cy="0" r="11" fill="#D97706" />
        {/* Snout */}
        <ellipse cx="0" cy="4.2" rx="6.2" ry="4.5" fill="#FEF3C7" />
        {/* Eyes */}
        <circle cx="-4.2" cy="-2" r="2" fill="#292524" />
        <circle cx="4.2" cy="-2" r="2" fill="#292524" />
        <circle cx="-4.7" cy="-2.7" r="0.7" fill="#FFFFFF" />
        <circle cx="3.7" cy="-2.7" r="0.7" fill="#FFFFFF" />
        {/* Nose & happy tongue */}
        <ellipse cx="0" cy="2.6" rx="2.6" ry="1.9" fill="#292524" />
        <path d="M-2.2 6.8 Q0 10 2.2 6.8 Z" fill="#FB7185" />
      </g>

      {/* BOTTOM-LEFT: Cute Bunny */}
      <g transform="translate(39.5 84)">
        {/* Upright ears */}
        <ellipse cx="-5.5" cy="-12.5" rx="3.8" ry="8.5" transform="rotate(-8 -5.5 -12.5)" fill="#FFFFFF" stroke="#F9A8D4" strokeWidth="1.2" />
        <ellipse cx="5.5" cy="-12.5" rx="3.8" ry="8.5" transform="rotate(8 5.5 -12.5)" fill="#FFFFFF" stroke="#F9A8D4" strokeWidth="1.2" />
        <ellipse cx="-5.5" cy="-12.5" rx="1.8" ry="5.5" transform="rotate(-8 -5.5 -12.5)" fill="#F9A8D4" />
        <ellipse cx="5.5" cy="-12.5" rx="1.8" ry="5.5" transform="rotate(8 5.5 -12.5)" fill="#F9A8D4" />
        {/* Head */}
        <ellipse cx="0" cy="-1" rx="11.5" ry="9.5" fill="#FFFFFF" />
        {/* Cheeks */}
        <circle cx="-6.5" cy="1.8" r="2.2" fill="#FBCFE8" />
        <circle cx="6.5" cy="1.8" r="2.2" fill="#FBCFE8" />
        {/* Eyes */}
        <circle cx="-4.2" cy="-1.5" r="1.9" fill="#4C1D95" />
        <circle cx="4.2" cy="-1.5" r="1.9" fill="#4C1D95" />
        {/* Nose */}
        <ellipse cx="0" cy="1.2" rx="2" ry="1.4" fill="#EC4899" />
      </g>

      {/* BOTTOM-RIGHT: Cute Paw Print */}
      <g transform="translate(80.5 80.5)" fill="#DB2777">
        {/* Main pad */}
        <path d="M-8 6 C-8 0 -4 -3 0 -3 C4 -3 8 0 8 6 C8 10 4 11 0 9.5 C-4 11 -8 10 -8 6 Z" />
        {/* 4 toes */}
        <ellipse cx="-9.5" cy="-3.5" rx="3.1" ry="4" transform="rotate(-24 -9.5 -3.5)" />
        <ellipse cx="-3.6" cy="-8.5" rx="3" ry="4.2" transform="rotate(-8 -3.6 -8.5)" />
        <ellipse cx="3.6" cy="-8.5" rx="3" ry="4.2" transform="rotate(8 3.6 -8.5)" />
        <ellipse cx="9.5" cy="-3.5" rx="3.1" ry="4" transform="rotate(24 9.5 -3.5)" />
      </g>
    </svg>
  );
}
