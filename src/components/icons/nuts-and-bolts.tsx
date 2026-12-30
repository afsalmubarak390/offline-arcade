import type { GameIconProps } from '@/core/types';

export default function IconNutsAndBolts({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-nuts-and-bolts-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#64748B" />
          <stop offset="52%" stopColor="#475569" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient id="oa-nuts-and-bolts-steel" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#94A3B8" />
          <stop offset="32%" stopColor="#E2E8F0" />
          <stop offset="70%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <linearGradient id="oa-nuts-and-bolts-base" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <linearGradient id="oa-nuts-and-bolts-amber" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="32%" stopColor="#FCD34D" />
          <stop offset="75%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient id="oa-nuts-and-bolts-cyan" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0284C7" />
          <stop offset="32%" stopColor="#67E8F9" />
          <stop offset="75%" stopColor="#06B6D4" />
          <stop offset="100%" stopColor="#155E75" />
        </linearGradient>
        <linearGradient id="oa-nuts-and-bolts-rose" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#BE123C" />
          <stop offset="32%" stopColor="#FDA4AF" />
          <stop offset="75%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
        <linearGradient id="oa-nuts-and-bolts-lime" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#4D7C0F" />
          <stop offset="32%" stopColor="#D9F99D" />
          <stop offset="75%" stopColor="#84CC16" />
          <stop offset="100%" stopColor="#365314" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-nuts-and-bolts-bg)" />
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

      {/* Ambient workshop highlight */}
      <circle cx="60" cy="24" r="28" fill="rgba(226,232,240,0.08)" />

      {/* Ground shadow */}
      <ellipse cx="60" cy="100" rx="40" ry="5" fill="rgba(15,23,42,0.34)" />

      {/* LEFT BOLT (x center 39) */}
      <g>
        {/* Threaded shaft */}
        <rect x="31" y="25" width="16" height="68" rx="4" fill="url(#oa-nuts-and-bolts-steel)" />
        {/* Diagonal thread grooves */}
        <g stroke="#475569" strokeWidth="1.6" opacity="0.55">
          <line x1="31" y1="30" x2="47" y2="33" />
          <line x1="31" y1="36" x2="47" y2="39" />
          <line x1="31" y1="42" x2="47" y2="45" />
          <line x1="31" y1="48" x2="47" y2="51" />
        </g>
        {/* Rounded flange base */}
        <rect x="20" y="90" width="38" height="9" rx="4.5" fill="url(#oa-nuts-and-bolts-base)" stroke="#475569" strokeWidth="1.2" />

        {/* Bottom Nut: Rose */}
        <g transform="translate(21 74)">
          <rect width="36" height="15" rx="4" fill="url(#oa-nuts-and-bolts-rose)" />
          <line x1="10" y1="1.5" x2="10" y2="13.5" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
          <line x1="26" y1="1.5" x2="26" y2="13.5" stroke="rgba(0,0,0,0.22)" strokeWidth="1.5" />
        </g>
        {/* Middle Nut: Cyan */}
        <g transform="translate(21 57)">
          <rect width="36" height="15" rx="4" fill="url(#oa-nuts-and-bolts-cyan)" />
          <line x1="10" y1="1.5" x2="10" y2="13.5" stroke="rgba(255,255,255,0.38)" strokeWidth="1.5" />
          <line x1="26" y1="1.5" x2="26" y2="13.5" stroke="rgba(0,0,0,0.22)" strokeWidth="1.5" />
        </g>
        {/* Top Nut: Amber */}
        <g transform="translate(21 40)">
          <rect width="36" height="15" rx="4" fill="url(#oa-nuts-and-bolts-amber)" />
          <line x1="10" y1="1.5" x2="10" y2="13.5" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
          <line x1="26" y1="1.5" x2="26" y2="13.5" stroke="rgba(0,0,0,0.22)" strokeWidth="1.5" />
        </g>
      </g>

      {/* RIGHT BOLT (x center 81) */}
      <g>
        {/* Threaded shaft */}
        <rect x="73" y="29" width="16" height="64" rx="4" fill="url(#oa-nuts-and-bolts-steel)" />
        {/* Thread grooves */}
        <g stroke="#475569" strokeWidth="1.6" opacity="0.55">
          <line x1="73" y1="34" x2="89" y2="37" />
          <line x1="73" y1="40" x2="89" y2="43" />
          <line x1="73" y1="46" x2="89" y2="49" />
          <line x1="73" y1="52" x2="89" y2="55" />
          <line x1="73" y1="58" x2="89" y2="61" />
        </g>
        {/* Rounded flange base */}
        <rect x="62" y="90" width="38" height="9" rx="4.5" fill="url(#oa-nuts-and-bolts-base)" stroke="#475569" strokeWidth="1.2" />

        {/* Bottom Nut: Lime */}
        <g transform="translate(63 74)">
          <rect width="36" height="15" rx="4" fill="url(#oa-nuts-and-bolts-lime)" />
          <line x1="10" y1="1.5" x2="10" y2="13.5" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
          <line x1="26" y1="1.5" x2="26" y2="13.5" stroke="rgba(0,0,0,0.22)" strokeWidth="1.5" />
        </g>
        {/* Second Nut: Rose */}
        <g transform="translate(63 57)">
          <rect width="36" height="15" rx="4" fill="url(#oa-nuts-and-bolts-rose)" />
          <line x1="10" y1="1.5" x2="10" y2="13.5" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
          <line x1="26" y1="1.5" x2="26" y2="13.5" stroke="rgba(0,0,0,0.22)" strokeWidth="1.5" />
        </g>
      </g>

      {/* Floating hexagonal amber nut lifting cleanly between bolts */}
      <g transform="translate(63 14) rotate(8 18 11)">
        <rect x="2" y="4" width="32" height="13" rx="3.5" fill="url(#oa-nuts-and-bolts-amber)" stroke="#FEF08A" strokeWidth="1.2" />
        <ellipse cx="18" cy="4" rx="16" ry="3.5" fill="#FDE68A" />
        <ellipse cx="18" cy="4" rx="7" ry="1.8" fill="#78350F" opacity="0.65" />
      </g>
      {/* Curved motion arrow arc */}
      <path
        d="M44 26 Q56 15 64 20"
        fill="none"
        stroke="#FEF08A"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray="3 3"
      />
    </svg>
  );
}
