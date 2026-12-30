import type { GameIconProps } from '@/core/types';

export default function IconNumberMatch({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-number-match-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="52%" stopColor="#059669" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id="oa-number-match-gold" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="oa-number-match-white" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#D1FAE5" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-number-match-bg)" />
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

      {/* Glowing pairing arc TOP (4 + 6 = 10) */}
      <path
        d="M36 33 Q60 11 84 33"
        fill="none"
        stroke="#FEF08A"
        strokeWidth="8"
        strokeLinecap="round"
        opacity="0.3"
      />
      <path
        d="M36 33 Q60 11 84 33"
        fill="none"
        stroke="#FEF08A"
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Glowing pairing arc BOTTOM (5 = 5) */}
      <path
        d="M36 88 Q60 109 84 88"
        fill="none"
        stroke="#A7F3D0"
        strokeWidth="8"
        strokeLinecap="round"
        opacity="0.3"
      />
      <path
        d="M36 88 Q60 109 84 88"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Top Pair: 4 + 6 */}
      <g transform="translate(20 31)">
        <rect y="3" width="33" height="29" rx="9" fill="rgba(6,78,59,0.38)" />
        <rect width="33" height="29" rx="9" fill="url(#oa-number-match-gold)" stroke="#FEF9C3" strokeWidth="1.5" />
        <text
          x="16.5"
          y="22"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="21"
          fontWeight="900"
          fill="#78350F"
        >
          4
        </text>
      </g>
      <circle cx="60" cy="45.5" r="7" fill="#065F46" />
      <path d="M56.5 45.5 H63.5 M60 42 V49" stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round" />
      <g transform="translate(67 31)">
        <rect y="3" width="33" height="29" rx="9" fill="rgba(6,78,59,0.38)" />
        <rect width="33" height="29" rx="9" fill="url(#oa-number-match-gold)" stroke="#FEF9C3" strokeWidth="1.5" />
        <text
          x="16.5"
          y="22"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="21"
          fontWeight="900"
          fill="#78350F"
        >
          6
        </text>
      </g>

      {/* Bottom Pair: 5 + 5 */}
      <g transform="translate(20 65)">
        <rect y="3" width="33" height="29" rx="9" fill="rgba(6,78,59,0.38)" />
        <rect width="33" height="29" rx="9" fill="url(#oa-number-match-white)" stroke="#A7F3D0" strokeWidth="1.5" />
        <text
          x="16.5"
          y="22"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="21"
          fontWeight="900"
          fill="#065F46"
        >
          5
        </text>
      </g>
      <circle cx="60" cy="79.5" r="7" fill="#065F46" />
      <path d="M56.5 79.5 H63.5 M60 76 V83" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      <g transform="translate(67 65)">
        <rect y="3" width="33" height="29" rx="9" fill="rgba(6,78,59,0.38)" />
        <rect width="33" height="29" rx="9" fill="url(#oa-number-match-white)" stroke="#A7F3D0" strokeWidth="1.5" />
        <text
          x="16.5"
          y="22"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="21"
          fontWeight="900"
          fill="#065F46"
        >
          5
        </text>
      </g>

      {/* Crisp spark diamonds at arc peaks */}
      <path d="M60 15 L62 20 L67 22 L62 24 L60 29 L58 24 L53 22 L58 20 Z" fill="#FFFFFF" />
      <path d="M60 93 L61.8 97 L66 99 L61.8 101 L60 105 L58.2 101 L54 99 L58.2 97 Z" fill="#FEF08A" />
    </svg>
  );
}
