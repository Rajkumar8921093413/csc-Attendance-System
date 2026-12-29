import React, { useId } from 'react';

export type MascotReaction =
  | 'idle'
  | 'wink'
  | 'happy_laugh'
  | 'scratch_head'
  | 'cover_mouth'
  | 'notify_point';

interface AiMascotAvatarProps {
  size?: number;
  animated?: boolean;
  isOffline?: boolean;
  reaction?: MascotReaction;
  variant?: 'character' | 'head';
  className?: string;
}

const AiMascotAvatar: React.FC<AiMascotAvatarProps> = ({
  size = 48,
  animated = true,
  isOffline = false,
  reaction = 'idle',
  variant = 'character',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const headGrad = `ai-head-${uid}`;
  const bodyGrad = `ai-body-${uid}`;
  const visorGrad = `ai-visor-${uid}`;
  const rimGrad = `ai-rim-${uid}`;

  const activeReaction: MascotReaction = isOffline ? 'idle' : reaction;
  const eyeColor = isOffline ? '#64748b' : '#38bdf8';
  const cheekOpacity = isOffline ? 0.15 : activeReaction === 'happy_laugh' || activeReaction === 'cover_mouth' ? 0.85 : 0.45;

  const headTransform =
    activeReaction === 'wink'
      ? 'rotate(-5deg) translateY(-1px)'
      : activeReaction === 'scratch_head'
      ? 'rotate(6deg) translateY(-1px)'
      : activeReaction === 'happy_laugh'
      ? 'translateY(-3px) scale(1.03)'
      : activeReaction === 'cover_mouth'
      ? 'rotate(-3deg) translateY(1px)'
      : activeReaction === 'notify_point'
      ? 'rotate(4deg) translateY(-2px)'
      : 'none';

  const leftArmTransform =
    activeReaction === 'cover_mouth'
      ? 'translate(14px, -17px) rotate(-38deg)'
      : activeReaction === 'happy_laugh'
      ? 'translate(-2px, -14px) rotate(42deg)'
      : activeReaction === 'notify_point'
      ? 'translate(0px, -2px) rotate(10deg)'
      : 'none';

  const rightArmTransform =
    activeReaction === 'scratch_head'
      ? 'translate(-8px, -34px) rotate(36deg)'
      : activeReaction === 'cover_mouth'
      ? 'translate(-14px, -17px) rotate(38deg)'
      : activeReaction === 'happy_laugh'
      ? 'translate(2px, -14px) rotate(-42deg)'
      : activeReaction === 'notify_point'
      ? 'translate(4px, -26px) rotate(-48deg)'
      : 'none';

  if (variant === 'head') {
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
        </defs>

        <path d="M32 14V9.5" stroke="#94a3b8" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="32" cy="7" r="4.2" fill="var(--primary)" />
        <circle cx="32" cy="7" r="2.2" fill="#fef9c3" />
        <circle cx="30.8" cy="5.8" r="0.9" fill="#ffffff" />

        <rect x="4" y="27" width="7.5" height="16" rx="3.75" fill="#475569" stroke="var(--primary)" strokeWidth="1.4" />
        <rect x="52.5" y="27" width="7.5" height="16" rx="3.75" fill="#475569" stroke="var(--primary)" strokeWidth="1.4" />

        <rect x="10" y="14" width="44" height="41" rx="17" fill={`url(#${headGrad})`} stroke={`url(#${rimGrad})`} strokeWidth="1.6" />
        <ellipse cx="32" cy="18.5" rx="13" ry="2.6" fill="#ffffff" opacity="0.88" />
        <rect x="15.5" y="22.5" width="33" height="25" rx="11" fill={`url(#${visorGrad})`} stroke="#334155" strokeWidth="1.2" />

        <g className={animated && !isOffline ? 'ai-mascot-eye' : undefined} style={{ transformOrigin: '25.5px 33.5px' }}>
          <rect x="22" y="29.5" width="7" height="8" rx="3.5" fill={eyeColor} />
          <circle cx="24.2" cy="31.5" r="1.4" fill="#ffffff" opacity="0.92" />
        </g>
        <g className={animated && !isOffline ? 'ai-mascot-eye' : undefined} style={{ transformOrigin: '38.5px 33.5px' }}>
          <rect x="35" y="29.5" width="7" height="8" rx="3.5" fill={eyeColor} />
          <circle cx="37.2" cy="31.5" r="1.4" fill="#ffffff" opacity="0.92" />
        </g>

        <ellipse cx="21" cy="40.2" rx="2.4" ry="1.2" fill="#f472b6" opacity={cheekOpacity} />
        <ellipse cx="43" cy="40.2" rx="2.4" ry="1.2" fill="#f472b6" opacity={cheekOpacity} />
        <path d="M27.5 40.5C29.3 42.8 34.7 42.8 36.5 40.5" stroke={eyeColor} strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 84 92"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`ai-mascot-svg ai-mascot-character ${animated ? 'is-animated' : ''} ${isOffline ? 'is-offline' : ''} ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={headGrad} x1="18" y1="12" x2="66" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id={bodyGrad} x1="24" y1="54" x2="60" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="60%" stopColor="#dbe4f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <linearGradient id={rimGrad} x1="18" y1="12" x2="66" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <linearGradient id={visorGrad} x1="24" y1="22" x2="60" y2="49" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="55%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
      </defs>

      {/* Soft Ground Shadow */}
      <ellipse cx="42" cy="86" rx="16" ry="3.5" fill="rgba(15, 23, 42, 0.25)" />

      {/* Cute Mini Rounded Porcelain Torso */}
      <g className="ai-mascot-torso">
        <rect
          x="26"
          y="53"
          width="32"
          height="26"
          rx="14"
          fill={`url(#${bodyGrad})`}
          stroke={`url(#${rimGrad})`}
          strokeWidth="1.5"
        />
        {/* Royal Chest Medallion */}
        <rect x="33.5" y="61" width="17" height="10" rx="5" fill="#0f172a" stroke="var(--primary)" strokeWidth="1.2" />
        <circle cx="42" cy="66" r="2.7" fill={isOffline ? '#64748b' : 'var(--primary)'} />
        <circle cx="41.2" cy="65.2" r="0.9" fill="#ffffff" opacity="0.9" />
      </g>

      {/* Head Group (Tilts & Hops Smoothly per Reaction) */}
      <g
        className="ai-mascot-part"
        style={{ transform: headTransform, transformOrigin: '42px 38px' }}
      >
        {/* Sparkle Antenna */}
        <path d="M42 15V9.5" stroke="#94a3b8" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="42" cy="6.8" r="4.3" fill="var(--primary)" />
        <circle cx="42" cy="6.8" r="2.1" fill="#fef9c3" />
        <circle cx="40.8" cy="5.6" r="0.9" fill="#ffffff" />

        {/* Ear Pods */}
        <rect x="13" y="27" width="7.2" height="15" rx="3.6" fill="#475569" stroke="var(--primary)" strokeWidth="1.4" />
        <rect x="63.8" y="27" width="7.2" height="15" rx="3.6" fill="#475569" stroke="var(--primary)" strokeWidth="1.4" />

        {/* 3D Porcelain Toy Head Shell */}
        <rect
          x="19"
          y="15"
          width="46"
          height="40"
          rx="18"
          fill={`url(#${headGrad})`}
          stroke={`url(#${rimGrad})`}
          strokeWidth="1.6"
        />
        <ellipse cx="42" cy="19.5" rx="14" ry="2.5" fill="#ffffff" opacity="0.9" />

        {/* Dark Visor */}
        <rect
          x="24.5"
          y="23"
          width="35"
          height="24.5"
          rx="11"
          fill={`url(#${visorGrad})`}
          stroke="#334155"
          strokeWidth="1.2"
        />
        <path d="M29 26.5C33.5 24.8 41.5 24.8 47 25.8" stroke="#ffffff" strokeOpacity="0.24" strokeWidth="1.6" strokeLinecap="round" />

        {/* Expressive Eyes per Reaction */}
        {activeReaction === 'happy_laugh' ? (
          <>
            <path d="M30 35C31.5 31.5 35.5 31.5 37 35" stroke={eyeColor} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M47 35C48.5 31.5 52.5 31.5 54 35" stroke={eyeColor} strokeWidth="2.6" strokeLinecap="round" />
          </>
        ) : activeReaction === 'cover_mouth' ? (
          <>
            <path d="M30.5 32.5L36.5 34.5L30.5 36.2" stroke={eyeColor} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M53.5 32.5L47.5 34.5L53.5 36.2" stroke={eyeColor} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          </>
        ) : activeReaction === 'wink' ? (
          <>
            <path d="M30 34.2C31.8 32.2 35.2 32.2 37 34.2" stroke={eyeColor} strokeWidth="2.6" strokeLinecap="round" />
            <g>
              <rect x="46.8" y="30" width="7.2" height="8" rx="3.6" fill={eyeColor} />
              <circle cx="49" cy="32" r="1.4" fill="#ffffff" opacity="0.92" />
            </g>
          </>
        ) : (
          <>
            <g className={animated && !isOffline ? 'ai-mascot-eye' : undefined} style={{ transformOrigin: '33.6px 34px' }}>
              <rect x="30" y="30" width="7.2" height="8" rx="3.6" fill={eyeColor} />
              <circle cx="32.2" cy="32" r="1.4" fill="#ffffff" opacity="0.92" />
            </g>
            <g className={animated && !isOffline ? 'ai-mascot-eye' : undefined} style={{ transformOrigin: '50.4px 34px' }}>
              <rect x="46.8" y="30" width="7.2" height="8" rx="3.6" fill={eyeColor} />
              <circle cx="49" cy="32" r="1.4" fill="#ffffff" opacity="0.92" />
            </g>
          </>
        )}

        {/* Rosy Cheeks */}
        <ellipse cx="29.5" cy="40.5" rx="2.7" ry="1.3" fill="#f472b6" opacity={cheekOpacity} />
        <ellipse cx="54.5" cy="40.5" rx="2.7" ry="1.3" fill="#f472b6" opacity={cheekOpacity} />

        {/* Expressive Mouth */}
        {activeReaction === 'happy_laugh' ? (
          <path d="M37 39.8C39 44.2 45 44.2 47 39.8Z" fill="#7dd3fc" stroke={eyeColor} strokeWidth="1.4" />
        ) : activeReaction === 'scratch_head' ? (
          <circle cx="42" cy="41.5" r="1.9" fill={eyeColor} />
        ) : (
          <path
            d="M37.5 40.5C39.5 42.8 44.5 42.8 46.5 40.5"
            stroke={eyeColor}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        )}
      </g>

      {/* Left Expressive Toy Arm & Hand */}
      <g
        className="ai-mascot-part"
        style={{ transform: leftArmTransform, transformOrigin: '24px 60px' }}
      >
        <rect
          x="14"
          y="57"
          width="9"
          height="16"
          rx="4.5"
          fill={`url(#${headGrad})`}
          stroke="#94a3b8"
          strokeWidth="1.3"
        />
        <circle cx="18.5" cy="72" r="4.2" fill="var(--primary)" stroke="#ffffff" strokeWidth="1.1" />
      </g>

      {/* Right Expressive Toy Arm & Hand */}
      <g
        className="ai-mascot-part"
        style={{ transform: rightArmTransform, transformOrigin: '60px 60px' }}
      >
        <rect
          x="61"
          y="57"
          width="9"
          height="16"
          rx="4.5"
          fill={`url(#${headGrad})`}
          stroke="#94a3b8"
          strokeWidth="1.3"
        />
        <circle cx="65.5" cy="72" r="4.2" fill="var(--primary)" stroke="#ffffff" strokeWidth="1.1" />
      </g>
    </svg>
  );
};

export default AiMascotAvatar;
