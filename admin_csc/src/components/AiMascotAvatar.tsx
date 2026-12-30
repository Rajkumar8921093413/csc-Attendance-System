import React, { useEffect, useState } from 'react';
import PANDA_STATIC_SRC from '../assets/mascot/csc-panda.png';
import PANDA_IDLE_WEBP from '../assets/mascot/panda-idle.webp';
import PANDA_HOVER_WEBP from '../assets/mascot/panda-hover.webp';

export type MascotReaction =
  | 'idle'
  | 'wave_hi'
  | 'happy_laugh'
  | 'flying_kiss'
  | 'blush_shy'
  | 'scratch_head'
  | 'notify_point';

interface AiMascotAvatarProps {
  size?: number;
  animated?: boolean;
  isOffline?: boolean;
  isHovered?: boolean;
  reaction?: MascotReaction;
  variant?: 'character' | 'head';
  className?: string;
  lookOffset?: { x: number; y: number };
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const AiMascotAvatar: React.FC<AiMascotAvatarProps> = ({
  size = 82,
  animated = true,
  isOffline = false,
  isHovered = false,
  reaction = 'idle',
  variant = 'character',
  className = '',
  lookOffset,
}) => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [idleFailed, setIdleFailed] = useState(false);
  const [hoverFailed, setHoverFailed] = useState(false);
  const [staticFailed, setStaticFailed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    setPrefersReducedMotion(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const activeReaction: MascotReaction = isOffline ? 'idle' : reaction;

  if (variant === 'head') {
    return (
      <span
        className={`ai-panda-head-wrap ${isOffline ? 'is-offline' : ''} ${className}`}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '50%',
          overflow: 'hidden',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'radial-gradient(circle at 35% 30%, rgba(255,255,255,0.95), var(--primary-muted))',
          flexShrink: 0,
        }}
        aria-hidden="true"
      >
        {staticFailed ? (
          <span
            style={{
              fontSize: Math.max(10, Math.round(size * 0.34)),
              fontWeight: 800,
              color: 'var(--primary)',
            }}
          >
            AI
          </span>
        ) : (
          <img
            src={PANDA_STATIC_SRC}
            alt=""
            draggable={false}
            onError={() => setStaticFailed(true)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: '54% 25%',
              transform: 'scale(1.45)',
              filter: isOffline ? 'grayscale(0.75) opacity(0.75)' : undefined,
              pointerEvents: 'none',
            }}
          />
        )}
      </span>
    );
  }

  const canAnimate = animated && !isOffline && !prefersReducedMotion;
  const useStaticFallback = !canAnimate || idleFailed;
  const showHoverLoop =
    !useStaticFallback &&
    !hoverFailed &&
    (Boolean(isHovered) || activeReaction === 'flying_kiss' || activeReaction === 'blush_shy');

  const dx = useStaticFallback || !lookOffset ? 0 : clamp(lookOffset.x, -1, 1);
  const dy = useStaticFallback || !lookOffset ? 0 : clamp(lookOffset.y, -1, 1);

  return (
    <span
      className={`ai-panda-pet-stage ${canAnimate ? 'is-animated' : ''} ${
        isOffline ? 'is-offline' : ''
      } ${className}`}
      style={{
        width: '100%',
        height: '100%',
        maxWidth: `${size}px`,
        maxHeight: `${size}px`,
        transform: `perspective(360px) translate3d(${(dx * 3).toFixed(1)}px, ${(dy * 2.5).toFixed(1)}px, 0) rotateY(${(dx * 8).toFixed(1)}deg) rotateX(${(-dy * 6).toFixed(1)}deg)`,
      }}
      aria-hidden="true"
    >
      {/* Ground shadow beneath the panda's feet */}
      <span className="ai-panda-ground-shadow" />

      {useStaticFallback ? (
        !staticFailed ? (
          <img
            src={PANDA_STATIC_SRC}
            alt=""
            width={size}
            height={size}
            draggable={false}
            loading="eager"
            onError={() => setStaticFailed(true)}
            className="ai-panda-webp is-visible"
          />
        ) : (
          <span className="ai-panda-fallback-badge">AI</span>
        )
      ) : (
        <>
          <img
            src={PANDA_IDLE_WEBP}
            alt=""
            width={size}
            height={size}
            draggable={false}
            loading="eager"
            onError={() => setIdleFailed(true)}
            className={`ai-panda-webp ${showHoverLoop ? 'is-hidden' : 'is-visible'}`}
          />
          {!hoverFailed && (
            <img
              src={PANDA_HOVER_WEBP}
              alt=""
              width={size}
              height={size}
              draggable={false}
              loading="eager"
              onError={() => setHoverFailed(true)}
              className={`ai-panda-webp ${showHoverLoop ? 'is-visible' : 'is-hidden'}`}
            />
          )}
        </>
      )}

      {canAnimate && activeReaction === 'notify_point' && (
        <span className="ai-panda-overlay ai-panda-badge-notify">!</span>
      )}
    </span>
  );
};

export default AiMascotAvatar;
