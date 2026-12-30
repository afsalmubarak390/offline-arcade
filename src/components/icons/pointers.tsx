import type { GameIconProps } from '@/core/types';

export default function IconPointers({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-pointers-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#06B6D4" />
          <stop offset="52%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
        <linearGradient id="oa-pointers-tile" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E0F2FE" />
        </linearGradient>
        <linearGradient id="oa-pointers-lime" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#84CC16" />
          <stop offset="100%" stopColor="#BEF264" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-pointers-bg)" />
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

      {/* Puzzle grid backing */}
      <rect x="16" y="20" width="76" height="80" rx="16" fill="rgba(12,74,110,0.42)" />
      <rect
        x="16"
        y="20"
        width="76"
        height="80"
        rx="16"
        fill="none"
        stroke="rgba(186,230,253,0.3)"
        strokeWidth="1.5"
      />

      {/* Row 0: Down capsule (left) & Up capsule (right) */}
      <g transform="translate(22 26)">
        <rect width="20" height="38" rx="8" fill="url(#oa-pointers-tile)" />
        <path d="M10 11 V26 M5 21 L10 27 L15 21" fill="none" stroke="#0284C7" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g transform="translate(47 26)">
        <rect width="38" height="20" rx="8" fill="#BAE6FD" />
        <path d="M27 10 H12 M17 5 L11 10 L17 15" fill="none" stroke="#0369A1" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Row 1 empty trail slot behind sliding lime capsule */}
      <rect x="47" y="51" width="38" height="20" rx="8" fill="rgba(163,230,53,0.18)" stroke="rgba(190,242,100,0.5)" strokeWidth="1.4" strokeDasharray="3 3" />

      {/* Row 2: Right capsule & Up capsule */}
      <g transform="translate(22 70)">
        <rect width="38" height="22" rx="8" fill="url(#oa-pointers-tile)" />
        <path d="M12 11 H26 M21 6 L27 11 L21 16" fill="none" stroke="#0284C7" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g transform="translate(65 76)">
        <rect width="20" height="16" rx="6" fill="#E0F2FE" />
        <path d="M10 12 V5 M6.5 8 L10 4.5 L13.5 8" fill="none" stroke="#0369A1" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Motion lines behind escaping lime arrow */}
      <g stroke="#D9F99D" strokeWidth="2.4" strokeLinecap="round" opacity="0.85">
        <line x1="49" y1="57" x2="58" y2="57" />
        <line x1="52" y1="62" x2="62" y2="62" />
        <line x1="49" y1="67" x2="56" y2="67" />
      </g>

      {/* HERO illuminated lime capsule sliding free past the right edge */}
      <g transform="translate(64 49)">
        <rect y="3" width="42" height="24" rx="10" fill="rgba(21,94,117,0.45)" />
        <rect width="42" height="24" rx="10" fill="url(#oa-pointers-lime)" stroke="#FFFFFF" strokeWidth="1.8" />
        <rect x="3" y="2.5" width="36" height="7" rx="3.5" fill="rgba(255,255,255,0.38)" />
        <path
          d="M11 12 H30 M24 6.5 L31 12 L24 17.5"
          fill="none"
          stroke="#1A2E05"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Tiny spark at escape tip */}
      <path d="M101 38 L102.5 41.5 L106 43 L102.5 44.5 L101 48 L99.5 44.5 L96 43 L99.5 41.5 Z" fill="#FEF08A" />
    </svg>
  );
}
