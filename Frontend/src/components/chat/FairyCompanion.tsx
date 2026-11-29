import { useEffect, useRef } from 'react';
import type { MutableRefObject } from 'react';
import type { FairyAnchorTarget, FairyMood, FairyScalePreset, SkyTheme } from '../../types/chat';
import {
  getFairyPixelSize,
  getWingCycleSeconds,
  stepFairyPhysics,
  type FairyPhysicsState,
} from '../../utils/fairyFlight';
import { getFairyPalette } from '../../utils/theme';
import type { LiveFairyMotion } from './StarrySkyCanvas';

interface FairyCompanionProps {
  target: FairyAnchorTarget;
  mood: FairyMood;
  scalePreset: FairyScalePreset;
  theme: SkyTheme;
  fairyMotionRef: MutableRefObject<LiveFairyMotion>;
}

export function FairyCompanion({
  target,
  mood,
  scalePreset,
  theme,
  fairyMotionRef,
}: FairyCompanionProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef<FairyAnchorTarget>(target);
  const moodRef = useRef<FairyMood>(mood);

  targetRef.current = target;
  moodRef.current = mood;

  const pixelSize = getFairyPixelSize(scalePreset);
  const sizeRef = useRef(pixelSize);
  sizeRef.current = pixelSize;
  const palette = getFairyPalette(theme);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let state: FairyPhysicsState = {
      x: targetRef.current.x,
      y: targetRef.current.y,
      vx: 0,
      vy: 0,
      tiltDeg: 0,
    };

    fairyMotionRef.current = {
      x: state.x,
      y: state.y,
      vx: 0,
      vy: 0,
      mood: moodRef.current,
    };

    let rafId = 0;
    let lastTime = performance.now();

    const applyTransform = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const t = now / 1000;
      const currentTarget = targetRef.current;
      const currentMood = moodRef.current;

      if (prefersReducedMotion) {
        state = {
          x: currentTarget.x,
          y: currentTarget.y,
          vx: 0,
          vy: 0,
          tiltDeg: 0,
        };
      } else {
        state = stepFairyPhysics(state, currentTarget, dt, currentMood);
      }

      // Delicate sinusoidal hovering bob + subtle figure-eight sway
      const bobAmp = currentMood === 'thinking' ? 5.2 : currentMood === 'replying' ? 3.8 : 4.4;
      const bobFreq = currentMood === 'thinking' ? 4.4 : 2.3;
      const bobY = prefersReducedMotion ? 0 : Math.sin(t * bobFreq) * bobAmp;
      const bobX = prefersReducedMotion ? 0 : Math.cos(t * bobFreq * 0.5) * 1.8;

      const renderX = state.x + bobX;
      const renderY = state.y + bobY;

      fairyMotionRef.current = {
        x: renderX,
        y: renderY,
        vx: state.vx,
        vy: state.vy,
        mood: currentMood,
      };

      const el = containerRef.current;
      const inner = innerRef.current;
      if (el && inner) {
        const half = sizeRef.current / 2;
        el.style.transform = `translate3d(${(renderX - half).toFixed(2)}px, ${(renderY - half).toFixed(2)}px, 0)`;

        const speed = Math.hypot(state.vx, state.vy);
        const wingSpeed = getWingCycleSeconds(currentMood, speed);
        inner.style.setProperty('--wing-speed', `${wingSpeed}s`);

        const faceSign =
          Math.abs(state.vx) > 35
            ? state.vx > 0
              ? 1
              : -1
            : currentTarget.facing === 'right'
              ? 1
              : -1;

        const tilt = state.tiltDeg * faceSign;
        inner.style.transform = `scaleX(${faceSign}) rotate(${tilt.toFixed(2)}deg)`;
      }

      rafId = requestAnimationFrame(applyTransform);
    };

    rafId = requestAnimationFrame(applyTransform);
    return () => cancelAnimationFrame(rafId);
  }, [fairyMotionRef]);

  return (
    <div
      ref={containerRef}
      data-testid="fairy-companion"
      data-fairy-state={mood}
      data-fairy-theme={theme}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-20 will-change-transform"
      style={{
        width: `${pixelSize}px`,
        height: `${pixelSize}px`,
      }}
    >
      <div
        ref={innerRef}
        className="relative h-full w-full will-change-transform"
      >
        <svg
          viewBox="0 0 100 100"
          className="h-full w-full overflow-visible"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Theme-tuned luminous fairy aura */}
            <radialGradient id="fairyAuraGrad" cx="50%" cy="48%" r="50%">
              <stop offset="0%" stopColor={palette.auraStops[0]} />
              <stop offset="38%" stopColor={palette.auraStops[1]} />
              <stop offset="100%" stopColor={palette.auraStops[2]} />
            </radialGradient>

            <linearGradient id="fairyCoreGrad" x1="50%" y1="16%" x2="50%" y2="88%">
              <stop offset="0%" stopColor={palette.coreStops[0]} />
              <stop offset="45%" stopColor={palette.coreStops[1]} />
              <stop offset="100%" stopColor={palette.coreStops[2]} />
            </linearGradient>

            <linearGradient id="fairyWingGrad" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor={palette.wingStops[0]} />
              <stop offset="55%" stopColor={palette.wingStops[1]} />
              <stop offset="100%" stopColor={palette.wingStops[2]} />
            </linearGradient>

            <filter id="fairySoftGlow" x="-45%" y="-45%" width="190%" height="190%">
              <feGaussianBlur stdDeviation={theme === 'day' ? '1.6' : '2.4'} result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Soft breathing aura */}
          <circle
            cx="50"
            cy="49"
            r="42"
            fill="url(#fairyAuraGrad)"
            className="fairy-halo"
          />

          {/* Delicate wing-beat motion arcs */}
          <g className="fairy-motion-arcs" stroke={palette.arcStroke} strokeLinecap="round" fill="none">
            <path d="M 17 29 C 10.5 39, 10.5 53, 18 63" strokeWidth="1.25" strokeOpacity="0.68" />
            <path d="M 11.5 35 C 7.5 42, 7.5 51, 12 58" strokeWidth="0.95" strokeOpacity="0.42" />
            <path d="M 83 29 C 89.5 39, 89.5 53, 82 63" strokeWidth="1.25" strokeOpacity="0.68" />
            <path d="M 88.5 35 C 92.5 42, 92.5 51, 88 58" strokeWidth="0.95" strokeOpacity="0.42" />
          </g>

          {/* Four slender pointed luminous fairy wings */}
          <g filter="url(#fairySoftGlow)">
            <path
              className="fairy-wing-ul"
              d="M 47 45.5 C 35 35, 19 27, 4 30.5 C 16 40.5, 32 48, 47 49 Z"
              fill="url(#fairyWingGrad)"
              stroke={palette.wingStroke}
              strokeWidth="0.85"
              strokeOpacity="0.92"
            />
            <path
              className="fairy-wing-ur"
              d="M 53 45.5 C 65 35, 81 27, 96 30.5 C 84 40.5, 68 48, 53 49 Z"
              fill="url(#fairyWingGrad)"
              stroke={palette.wingStroke}
              strokeWidth="0.85"
              strokeOpacity="0.92"
            />
            <path
              className="fairy-wing-ll"
              d="M 47 50 C 36 51.5, 22 57.5, 13 66.5 C 26 65, 38 59, 47 54.5 Z"
              fill="url(#fairyWingGrad)"
              stroke={palette.wingStroke}
              strokeWidth="0.7"
              strokeOpacity="0.8"
            />
            <path
              className="fairy-wing-lr"
              d="M 53 50 C 64 51.5, 78 57.5, 87 66.5 C 74 65, 62 59, 53 54.5 Z"
              fill="url(#fairyWingGrad)"
              stroke={palette.wingStroke}
              strokeWidth="0.7"
              strokeOpacity="0.8"
            />
          </g>

          {/* Minimal Luminous Fairy Girl Silhouette */}
          <g filter="url(#fairySoftGlow)">
            {/* Hair crown + playful top tuft & gentle side wisps */}
            <path
              d="M 43 32 C 41 25, 45 20, 50 20 C 55 20, 59 25, 57 32 C 59 35, 60 39, 57.5 41 C 56 38, 55 36, 54 35 L 46 35 C 45 36, 44 38, 42.5 41 C 40 39, 41 35, 43 32 Z"
              fill={palette.hairFill}
              stroke={palette.bodyStroke}
              strokeWidth={theme === 'day' ? '0.65' : '0'}
            />
            {/* Tiny fairy hair sprout on crown */}
            <path
              d="M 50 21 C 49.5 16.5, 53 14.5, 55.5 16.5 C 53.5 17.5, 52 19, 51.5 21 Z"
              fill={palette.sproutFill}
            />

            {/* Head */}
            <circle
              cx="50"
              cy="31.5"
              r="6.8"
              fill="url(#fairyCoreGrad)"
              stroke={palette.bodyStroke}
              strokeWidth={theme === 'day' ? '0.6' : '0'}
            />

            {/* Subtle minimal eyes */}
            <circle cx="48.1" cy="32.2" r="0.75" fill={palette.eyeFill} opacity="0.72" />
            <circle cx="52.3" cy="32.2" r="0.75" fill={palette.eyeFill} opacity="0.72" />

            {/* Graceful poised arms */}
            <path
              d="M 46.5 43 C 41.5 45.5, 37.5 49.5, 34 52"
              stroke={palette.limbStroke}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              d="M 53.5 43 C 58.5 45.5, 62.5 49.5, 66 52"
              stroke={palette.limbStroke}
              strokeWidth="2.1"
              strokeLinecap="round"
            />

            {/* Slender torso & petal fairy dress */}
            <path
              d="M 47.5 39.5 L 52.5 39.5 L 53.8 49.5 C 57.5 55.5, 60.5 63.5, 58.5 68.5 C 55.5 67, 53.2 68.5, 50 67.5 C 46.8 68.5, 44.5 67, 41.5 68.5 C 39.5 63.5, 42.5 55.5, 46.2 49.5 Z"
              fill="url(#fairyCoreGrad)"
              stroke={palette.bodyStroke}
              strokeWidth={theme === 'day' ? '0.7' : '0'}
            />

            {/* Delicate tapered fairy legs */}
            <path
              d="M 47.5 67.5 C 46.5 74, 46 79, 47.5 84.5"
              stroke={palette.limbStroke}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              d="M 52.5 67.5 C 53.2 74.5, 52.5 79.5, 51 86"
              stroke={palette.limbStroke}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}
