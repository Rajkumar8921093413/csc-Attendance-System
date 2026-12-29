import React, { useId } from 'react';

interface AiMascotAvatarProps {
  size?: number;
  animated?: boolean;
  isOffline?: boolean;
  className?: string;
}

const AiMascotAvatar: React.FC<AiMascotAvatarProps> = ({
  size = 36,
  animated = true,
  isOffline = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const headGrad = `ai-head-${uid}`;
  const visorGrad = `ai-visor-${uid}`;
  const rimGrad = `ai-rim-${uid}`;
  const glowGrad = `ai-glow-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`ai-mascot-svg ${animated ? 'is-animated' : ''} ${isOffline ? 'is-offline' : ''} ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={headGrad} x1="12" y1="10" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id={rimGrad} x1="10" y1="14" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <linearGradient id={visorGrad} x1="16" y1="22" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="55%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
        <radialGradient id={glowGrad} cx="50%" cy="35%" r="50%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#6366f1" stopOpacity="0.2" />
        </radialGradient>
      </defs>

      {/* Floating Antenna Stem + Sparkle Orb */}
      <path d="M32 14V9.5" stroke="#94a3b8" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="32" cy="7" r="4.2" fill="var(--primary)" />
      <circle cx="32" cy="7" r="2.2" fill="#fef9c3" />
      <circle cx="30.8" cy="5.8" r="0.9" fill="#ffffff" />

      {/* Left & Right 3D Ear Pods */}
      <rect x="4" y="27" width="7.5" height="16" rx="3.75" fill="#475569" stroke="var(--primary)" strokeWidth="1.4" />
      <rect x="5.4" y="30" width="2.2" height="10" rx="1.1" fill="var(--primary)" opacity="0.85" />
      <rect x="52.5" y="27" width="7.5" height="16" rx="3.75" fill="#475569" stroke="var(--primary)" strokeWidth="1.4" />
      <rect x="56.4" y="30" width="2.2" height="10" rx="1.1" fill="var(--primary)" opacity="0.85" />

      {/* Glossy 3D Toy Head Shell */}
      <rect
        x="10"
        y="14"
        width="44"
        height="41"
        rx="17"
        fill={`url(#${headGrad})`}
        stroke={`url(#${rimGrad})`}
        strokeWidth="1.6"
      />
      {/* Top Specular Porcelain Sheen */}
      <ellipse cx="32" cy="18.5" rx="13" ry="2.6" fill="#ffffff" opacity="0.85" />

      {/* Dark Glossy Visor Screen */}
      <rect
        x="15.5"
        y="22.5"
        width="33"
        height="25"
        rx="11"
        fill={`url(#${visorGrad})`}
        stroke="#334155"
        strokeWidth="1.2"
      />
      {/* Subtle Visor Glass Reflection */}
      <path d="M20 26.2C24 24.4 31 24.4 36 25.4" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="1.6" strokeLinecap="round" />

      {/* Cute Animated Blinking Eyes */}
      <g className={animated && !isOffline ? 'ai-mascot-eye' : undefined} style={{ transformOrigin: '25.5px 33.5px' }}>
        <rect x="22" y="29.5" width="7" height="8" rx="3.5" fill={isOffline ? '#64748b' : '#38bdf8'} />
        <circle cx="24.2" cy="31.5" r="1.4" fill="#ffffff" opacity="0.92" />
      </g>
      <g className={animated && !isOffline ? 'ai-mascot-eye' : undefined} style={{ transformOrigin: '38.5px 33.5px' }}>
        <rect x="35" y="29.5" width="7" height="8" rx="3.5" fill={isOffline ? '#64748b' : '#38bdf8'} />
        <circle cx="37.2" cy="31.5" r="1.4" fill="#ffffff" opacity="0.92" />
      </g>

      {/* Cute Warm Cheeks + Happy Micro-Smile */}
      <ellipse cx="21" cy="40.2" rx="2.4" ry="1.2" fill="#f472b6" opacity={isOffline ? 0.15 : 0.45} />
      <ellipse cx="43" cy="40.2" rx="2.4" ry="1.2" fill="#f472b6" opacity={isOffline ? 0.15 : 0.45} />
      <path
        d="M27.5 40.5C29.3 42.8 34.7 42.8 36.5 40.5"
        stroke={isOffline ? '#64748b' : '#7dd3fc'}
        strokeWidth="2.1"
        strokeLinecap="round"
      />

      {/* Tiny Collar / Neck Accent */}
      <rect x="25" y="54.2" width="14" height="3.2" rx="1.6" fill="var(--primary)" opacity="0.85" />
    </svg>
  );
};

export default AiMascotAvatar;
