import type { GameIconProps } from '@/core/types';

export default function IconSoundMemory({ className, size }: GameIconProps) {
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
        <linearGradient id="oa-sound-memory-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#312E81" />
          <stop offset="52%" stopColor="#1E1B4B" />
          <stop offset="100%" stopColor="#090D16" />
        </linearGradient>
        <radialGradient id="oa-sound-memory-glow" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#818CF8" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#090D16" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oa-sound-memory-emerald" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="55%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id="oa-sound-memory-crimson" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="55%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#BE123C" />
        </linearGradient>
        <linearGradient id="oa-sound-memory-amber" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="oa-sound-memory-cyan" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#A5F3FC" />
          <stop offset="55%" stopColor="#06B6D4" />
          <stop offset="100%" stopColor="#0E7490" />
        </linearGradient>
      </defs>

      <rect width="120" height="120" rx="26" fill="url(#oa-sound-memory-bg)" />
      <rect width="120" height="120" rx="26" fill="url(#oa-sound-memory-glow)" />

      {/* Outer dark synth bezel */}
      <circle cx="60" cy="62" r="44" fill="#020617" fillOpacity="0.6" />
      <circle cx="60" cy="60" r="44" fill="#0F172A" stroke="#334155" strokeWidth="1.5" />

      {/* 4-quadrant neon synth ring (stroke-based thick rounded arcs with clean gaps) */}
      {/* Top-left: Emerald */}
      <path d="M26 55 A34 34 0 0 1 55 26" fill="none" stroke="url(#oa-sound-memory-emerald)" strokeWidth="16" strokeLinecap="butt" />
      {/* Active bright highlight on emerald */}
      <path d="M30 50 A31 31 0 0 1 50 30" fill="none" stroke="#D1FAE5" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />

      {/* Top-right: Crimson */}
      <path d="M65 26 A34 34 0 0 1 94 55" fill="none" stroke="url(#oa-sound-memory-crimson)" strokeWidth="16" strokeLinecap="butt" />
      <path d="M70 30 A31 31 0 0 1 90 50" fill="none" stroke="#FFE4E6" strokeOpacity="0.4" strokeWidth="3" strokeLinecap="round" />

      {/* Bottom-left: Amber */}
      <path d="M55 94 A34 34 0 0 1 26 65" fill="none" stroke="url(#oa-sound-memory-amber)" strokeWidth="16" strokeLinecap="butt" />
      <path d="M50 90 A31 31 0 0 1 30 70" fill="none" stroke="#FEF9C3" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />

      {/* Bottom-right: Cyan */}
      <path d="M94 65 A34 34 0 0 1 65 94" fill="none" stroke="url(#oa-sound-memory-cyan)" strokeWidth="16" strokeLinecap="butt" />
      <path d="M90 70 A31 31 0 0 1 70 90" fill="none" stroke="#CFFAFE" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />

      {/* Subtle glow ring halo on emerald active pad */}
      <path d="M23 55 A37 37 0 0 1 55 23" fill="none" stroke="#34D399" strokeOpacity="0.32" strokeWidth="4" strokeLinecap="round" />

      {/* Center dark speaker hub */}
      <circle cx="60" cy="60" r="22" fill="#0F172A" stroke="#334155" strokeWidth="1.5" />
      <circle cx="60" cy="60" r="19" fill="#1E293B" />

      {/* Center audio wave arcs */}
      <g fill="none" strokeLinecap="round">
        {/* Core dot */}
        <circle cx="60" cy="60" r="3" fill="#FFFFFF" />
        {/* Inner wave arcs */}
        <path d="M52.5 52.5 A10.5 10.5 0 0 0 52.5 67.5" stroke="#67E8F9" strokeWidth="2.4" />
        <path d="M67.5 52.5 A10.5 10.5 0 0 1 67.5 67.5" stroke="#67E8F9" strokeWidth="2.4" />
        {/* Outer wave arcs */}
        <path d="M47.5 47.5 A17 17 0 0 0 47.5 72.5" stroke="#A5F3FC" strokeOpacity="0.72" strokeWidth="2.1" />
        <path d="M72.5 47.5 A17 17 0 0 1 72.5 72.5" stroke="#A5F3FC" strokeOpacity="0.72" strokeWidth="2.1" />
      </g>

      <rect x="1.5" y="1.5" width="117" height="117" rx="25" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
    </svg>
  );
}
