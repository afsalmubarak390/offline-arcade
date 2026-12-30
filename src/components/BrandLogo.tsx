import { useId } from 'react';

interface BrandLogoProps {
  compact?: boolean;
  showTagline?: boolean;
  className?: string;
}

export function BrandLogo({ compact = false, showTagline = true, className = '' }: BrandLogoProps) {
  const iconSize = compact ? 36 : 44;
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const bgId = `oa-brand-bg-${uid}`;
  const shineId = `oa-brand-shine-${uid}`;
  const clipId = `oa-brand-clip-${uid}`;

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        width={iconSize}
        height={iconSize}
        className="shrink-0 drop-shadow-[0_6px_16px_rgba(118,87,255,0.35)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7657FF" />
            <stop offset="55%" stopColor="#5B4EFF" />
            <stop offset="100%" stopColor="#00C8FF" />
          </linearGradient>
          <linearGradient id={shineId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <clipPath id={clipId}>
            <rect width="64" height="64" rx="16" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <rect width="64" height="64" rx="16" fill={`url(#${bgId})`} />
          <ellipse cx="32" cy="8" rx="34" ry="20" fill={`url(#${shineId})`} />
          {/* Gamepad body */}
          <path
            d="M19 24h26c5.8 0 10.2 4.9 9.5 10.7l-1.4 10.2c-.4 3.1-3.1 5.3-6.2 5.1-2-.1-3.7-1.1-4.8-2.7l-2.8-4.1c-.7-1-1.8-1.6-3-1.6h-8.6c-1.2 0-2.3.6-3 1.6l-2.8 4.1c-1.1 1.6-2.8 2.6-4.8 2.7-3.1.2-5.8-2-6.2-5.1L9.5 34.7C8.8 28.9 13.2 24 19 24Z"
            fill="#101114"
            fillOpacity="0.92"
          />
          {/* D-pad */}
          <rect x="17" y="31.5" width="11" height="4" rx="1.6" fill="#FFFFFF" />
          <rect x="20.5" y="28" width="4" height="11" rx="1.6" fill="#FFFFFF" />
          {/* Action buttons */}
          <circle cx="42" cy="30.5" r="2.4" fill="#00C8FF" />
          <circle cx="47" cy="34.5" r="2.4" fill="#22C55E" />
          <circle cx="37" cy="34.5" r="2.4" fill="#F59E0B" />
          <circle cx="42" cy="38.5" r="2.4" fill="#EC4899" />
          {/* Subtle signal arc accent */}
          <path
            d="M27 16.5a8.5 8.5 0 0 1 10 0"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.88"
          />
        </g>
        <rect
          x="1"
          y="1"
          width="62"
          height="62"
          rx="15"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.2"
          strokeWidth="1.5"
        />
      </svg>

      <div className="min-w-0 leading-tight">
        <div
          className={`font-black tracking-tight text-ink ${
            compact ? 'text-base' : 'text-lg sm:text-xl'
          }`}
        >
          <span>OFFLINE </span>
          <span className="bg-gradient-to-r from-accent to-accent-cyan bg-clip-text text-transparent">
            ARCADE
          </span>
        </div>
        {showTagline && (
          <p className="truncate text-[11px] font-medium text-muted sm:text-xs">
            Play Anywhere. No Wi-Fi Needed.
          </p>
        )}
      </div>
    </div>
  );
}
