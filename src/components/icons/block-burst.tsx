import type { GameIconProps } from '@/core/types';

export default function IconBlockBurst({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-block-burst-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#D946EF" />
          <stop offset="52%" stopColor="#9333EA" />
          <stop offset="100%" stopColor="#581C87" />
        </linearGradient>
        <linearGradient id="oa-block-burst-cyan" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id="oa-block-burst-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="oa-block-burst-pink" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F9A8D4" />
          <stop offset="100%" stopColor="#DB2777" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-block-burst-bg)" />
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

      {/* Burst radial energy lines */}
      <g stroke="rgba(255,255,255,0.28)" strokeWidth="2.5" strokeLinecap="round">
        <line x1="60" y1="18" x2="60" y2="27" />
        <line x1="20" y1="30" x2="27" y2="35" />
        <line x1="100" y1="26" x2="92" y2="33" />
        <line x1="102" y1="88" x2="93" y2="83" />
        <line x1="24" y1="95" x2="31" y2="88" />
      </g>

      {/* Faceted L-shape gem block (top-left cluster, cyan) */}
      <g transform="translate(21 25) rotate(-8 22 22)">
        {/* Top block */}
        <rect x="0" y="2" width="21" height="21" rx="4" fill="#3B0764" opacity="0.45" />
        <rect x="0" y="0" width="21" height="21" rx="4" fill="url(#oa-block-burst-cyan)" />
        <polygon points="0,4 4,0 17,0 21,4 16,5 5,5" fill="rgba(255,255,255,0.5)" />
        <rect x="4" y="4" width="13" height="13" rx="2" fill="#22D3EE" opacity="0.85" />
        <polygon points="4,4 17,4 10.5,10.5" fill="rgba(255,255,255,0.45)" />

        {/* Middle block */}
        <rect x="0" y="24" width="21" height="21" rx="4" fill="#3B0764" opacity="0.45" />
        <rect x="0" y="22" width="21" height="21" rx="4" fill="url(#oa-block-burst-cyan)" />
        <rect x="4" y="26" width="13" height="13" rx="2" fill="#22D3EE" opacity="0.85" />
        <polygon points="4,26 17,26 10.5,32.5" fill="rgba(255,255,255,0.45)" />

        {/* Bottom-right foot of L */}
        <rect x="22" y="24" width="21" height="21" rx="4" fill="#3B0764" opacity="0.45" />
        <rect x="22" y="22" width="21" height="21" rx="4" fill="url(#oa-block-burst-cyan)" />
        <rect x="26" y="26" width="13" height="13" rx="2" fill="#22D3EE" opacity="0.85" />
        <polygon points="26,26 39,26 32.5,32.5" fill="rgba(255,255,255,0.45)" />
      </g>

      {/* Flying hero gem block (top-right, gold) */}
      <g transform="translate(70 23) rotate(14 13 13)">
        <rect x="0" y="2.5" width="26" height="26" rx="5" fill="#4C1D95" opacity="0.48" />
        <rect x="0" y="0" width="26" height="26" rx="5" fill="url(#oa-block-burst-gold)" />
        <rect x="5" y="5" width="16" height="16" rx="2.5" fill="#FDE047" />
        <polygon points="5,5 21,5 13,13" fill="rgba(255,255,255,0.58)" />
        <polygon points="5,21 21,21 21,5 13,13" fill="rgba(217,119,6,0.22)" />
      </g>

      {/* Bursting lower square gem pair (pink) */}
      <g transform="translate(46 70) rotate(5 22 14)">
        <rect x="0" y="2.5" width="23" height="23" rx="4.5" fill="#3B0764" opacity="0.5" />
        <rect x="0" y="0" width="23" height="23" rx="4.5" fill="url(#oa-block-burst-pink)" />
        <rect x="4" y="4" width="15" height="15" rx="2" fill="#F472B6" />
        <polygon points="4,4 19,4 11.5,11.5" fill="rgba(255,255,255,0.5)" />

        <rect x="25" y="2.5" width="23" height="23" rx="4.5" fill="#3B0764" opacity="0.5" />
        <rect x="25" y="0" width="23" height="23" rx="4.5" fill="url(#oa-block-burst-pink)" />
        <rect x="29" y="4" width="15" height="15" rx="2" fill="#F472B6" />
        <polygon points="29,4 44,4 36.5,11.5" fill="rgba(255,255,255,0.5)" />
      </g>

      {/* Crisp diamond sparks */}
      <path d="M58 26 L61 32 L67 35 L61 38 L58 44 L55 38 L49 35 L55 32 Z" fill="#FFFFFF" />
      <path d="M89 55 L91 59 L95 61 L91 63 L89 67 L87 63 L83 61 L87 59 Z" fill="#FEF08A" />
      <path d="M29 77 L31 81 L35 83 L31 85 L29 89 L27 85 L23 83 L27 81 Z" fill="#67E8F9" />
      <circle cx="72" cy="57" r="2.2" fill="#FFFFFF" opacity="0.9" />
      <circle cx="38" cy="95" r="2" fill="#FDE047" opacity="0.85" />
    </svg>
  );
}
