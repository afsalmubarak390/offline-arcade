import type { GameIconProps } from '@/core/types';

export default function IconNumberMerge({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-number-merge-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#06B6D4" />
          <stop offset="52%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <radialGradient id="oa-number-merge-glow" cx="50%" cy="18%" r="65%">
          <stop offset="0%" stopColor="#A5F3FC" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oa-number-merge-16" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="oa-number-merge-32" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
        <linearGradient id="oa-number-merge-8" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-number-merge-bg)" />
      <rect width="120" height="120" rx="26" fill="url(#oa-number-merge-glow)" />

      {/* Drop column faint track */}
      <rect x="46" y="16" width="28" height="88" rx="6" fill="#0F172A" fillOpacity="0.22" />

      {/* Speed lines behind falling 16 block */}
      <g stroke="#E0F2FE" strokeOpacity="0.7" strokeWidth="2.5" strokeLinecap="round">
        <line x1="51" y1="16" x2="51" y2="27" />
        <line x1="60" y1="14" x2="60" y2="24" />
        <line x1="69" y1="17" x2="69" y2="26" />
      </g>

      {/* Stacked bottom row: 8 | 32 | 8 */}
      {/* Bottom-left: 8 */}
      <g transform="translate(18, 76)">
        <rect x="0" y="2" width="26" height="26" rx="6.5" fill="#0F172A" fillOpacity="0.35" />
        <rect x="0" y="0" width="26" height="26" rx="6.5" fill="url(#oa-number-merge-8)" stroke="#A7F3D0" strokeOpacity="0.5" strokeWidth="1" />
        <rect x="2" y="2" width="22" height="5" rx="2.5" fill="#FFFFFF" fillOpacity="0.25" />
        <text x="13" y="18.5" textAnchor="middle" fontFamily="system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="14.5" fill="#FFFFFF">8</text>
      </g>

      {/* Bottom-center: 32 */}
      <g transform="translate(47, 76)">
        <rect x="0" y="2" width="26" height="26" rx="6.5" fill="#0F172A" fillOpacity="0.35" />
        <rect x="0" y="0" width="26" height="26" rx="6.5" fill="url(#oa-number-merge-32)" stroke="#FECDD3" strokeOpacity="0.55" strokeWidth="1" />
        <rect x="2" y="2" width="22" height="5" rx="2.5" fill="#FFFFFF" fillOpacity="0.25" />
        <text x="13" y="18" textAnchor="middle" fontFamily="system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="12.5" fill="#FFFFFF">32</text>
      </g>

      {/* Bottom-right: 16 */}
      <g transform="translate(76, 76)">
        <rect x="0" y="2" width="26" height="26" rx="6.5" fill="#0F172A" fillOpacity="0.35" />
        <rect x="0" y="0" width="26" height="26" rx="6.5" fill="url(#oa-number-merge-16)" stroke="#FEF08A" strokeOpacity="0.55" strokeWidth="1" />
        <rect x="2" y="2" width="22" height="5" rx="2.5" fill="#FFFFFF" fillOpacity="0.25" />
        <text x="13" y="18" textAnchor="middle" fontFamily="system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="12.5" fill="#FFFFFF">16</text>
      </g>

      {/* Stacked middle-left: 16 */}
      <g transform="translate(18, 48)">
        <rect x="0" y="2" width="26" height="26" rx="6.5" fill="#0F172A" fillOpacity="0.35" />
        <rect x="0" y="0" width="26" height="26" rx="6.5" fill="url(#oa-number-merge-16)" stroke="#FEF08A" strokeOpacity="0.55" strokeWidth="1" />
        <rect x="2" y="2" width="22" height="5" rx="2.5" fill="#FFFFFF" fillOpacity="0.25" />
        <text x="13" y="18" textAnchor="middle" fontFamily="system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="12.5" fill="#FFFFFF">16</text>
      </g>

      {/* Falling hero square 16 block */}
      <g transform="translate(45, 29)">
        {/* Glow outline */}
        <rect x="-2" y="-2" width="34" height="34" rx="9" fill="#FEF08A" fillOpacity="0.28" />
        <rect x="0" y="2.5" width="30" height="30" rx="7.5" fill="#0F172A" fillOpacity="0.38" />
        <rect x="0" y="0" width="30" height="30" rx="7.5" fill="url(#oa-number-merge-16)" stroke="#FEF9C3" strokeWidth="1.6" />
        <rect x="2.5" y="2.5" width="25" height="6" rx="3" fill="#FFFFFF" fillOpacity="0.32" />
        <text x="15" y="20.5" textAnchor="middle" fontFamily="system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="15" fill="#FFFFFF">16</text>
      </g>

      {/* Downward chevron arrow cue */}
      <path d="M55 66 L60 71 L65 66" fill="none" stroke="#FEF08A" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
