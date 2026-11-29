import type { FairyAnchorTarget, FairyMood, FairyScalePreset, RectBox } from '../types/chat';

export interface FairyPhysicsState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tiltDeg: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

const SCALE_TO_SIZE: Record<FairyScalePreset, number> = {
  tiny: 42,
  minimal: 52,
  expressive: 66,
};

export function getFairyPixelSize(preset: FairyScalePreset): number {
  return SCALE_TO_SIZE[preset];
}

/**
 * Wing beat cycle duration in seconds for CSS animation variable.
 * Faster when darting/thinking, calm and airy when idle or perched.
 */
export function getWingCycleSeconds(mood: FairyMood, speedPxPerSec: number): number {
  const speedBoost = Math.min(speedPxPerSec / 650, 1);
  const baseByMood: Record<FairyMood, number> = {
    idle: 0.44,
    perched: 0.42,
    listening: 0.34,
    replying: 0.30,
    thinking: 0.22,
  };
  const base = baseByMood[mood];
  return Number(Math.max(0.16, base - speedBoost * 0.1).toFixed(3));
}

/**
 * Computes the ideal hovering anchor near a target DOM rectangle
 * (user bubble, assistant bubble, composer, or empty-state welcome heading)
 * while guaranteeing the fairy never clips outside the viewport or covers text.
 */
export function computeFairyAnchor(params: {
  mood: FairyMood;
  anchorRole: 'user' | 'assistant' | 'composer' | 'welcome';
  rect: RectBox | null;
  viewport: ViewportSize;
  fairySize: number;
  safeTop?: number;
  safeBottom?: number;
}): FairyAnchorTarget {
  const {
    mood,
    anchorRole,
    rect,
    viewport,
    fairySize,
    safeTop = 64,
    safeBottom = 108,
  } = params;

  const half = fairySize / 2;
  const edgeMargin = half + 10;
  const isCompact = viewport.width < 640;

  // Fallback center-right nocturnal perch if no rect is measured yet
  if (!rect) {
    return {
      x: clamp(viewport.width * 0.5 + (isCompact ? 96 : 168), edgeMargin, viewport.width - edgeMargin),
      y: clamp(viewport.height * 0.34, safeTop + half, viewport.height - safeBottom),
      facing: 'left',
    };
  }

  let rawX: number;
  let rawY: number;
  let facing: 'left' | 'right' = 'left';

  if (anchorRole === 'welcome') {
    // Hover gently above-right of the welcome greeting
    rawX = isCompact ? rect.right - half * 0.5 : rect.right + half + 14;
    rawY = rect.top - (isCompact ? half + 6 : 6);
    facing = 'left';
  } else if (anchorRole === 'composer') {
    // Hover attentively near the top-right edge of the text composer
    rawX = rect.right - (isCompact ? half + 8 : half + 16);
    rawY = rect.top - half - 10;
    facing = 'left';
  } else if (anchorRole === 'user') {
    // User bubbles are right-aligned; hover just outside the left edge in open sky
    const spaceOnLeft = rect.left - edgeMargin;
    if (!isCompact || spaceOnLeft >= fairySize * 0.55) {
      rawX = rect.left - half - (isCompact ? 6 : 14);
      rawY = rect.top + Math.min(20, rect.height * 0.35);
      facing = 'right';
    } else {
      rawX = rect.left + half;
      rawY = rect.top - half - 8;
      facing = 'right';
    }
  } else {
    // Assistant replies are left-aligned; perch outside left edge on desktop,
    // or in the open sky beside the right edge on compact mobile screens
    const spaceOnLeft = rect.left - edgeMargin;
    const spaceOnRight = viewport.width - rect.right - edgeMargin;
    if (!isCompact && spaceOnLeft >= fairySize * 0.85) {
      rawX = rect.left - half - 14;
      rawY = rect.top + Math.min(20, rect.height * 0.3);
      facing = 'right';
    } else if (isCompact && spaceOnRight >= fairySize * 0.45) {
      rawX = rect.right + half + 6;
      rawY = rect.top + Math.min(22, rect.height * 0.25);
      facing = 'left';
    } else {
      rawX = rect.right - half;
      rawY = rect.top - half - 10;
      facing = 'left';
    }
  }

  // Subtle upward lift when thinking eagerly
  if (mood === 'thinking') {
    rawY -= 8;
  }

  const maxY = Math.max(safeTop + half, viewport.height - (anchorRole === 'composer' ? 76 : safeBottom));
  return {
    x: clamp(rawX, edgeMargin, Math.max(edgeMargin, viewport.width - edgeMargin)),
    y: clamp(rawY, safeTop + half, maxY),
    facing,
  };
}

/**
 * Critically-damped spring integration step for silky, organic fairy flight.
 * Produces natural curved anticipation and soft bank tilt proportional to horizontal velocity.
 */
export function stepFairyPhysics(
  state: FairyPhysicsState,
  target: FairyAnchorTarget,
  dtSeconds: number,
  mood: FairyMood
): FairyPhysicsState {
  const dt = Math.min(Math.max(dtSeconds, 0.001), 0.05);
  const stiffness = mood === 'thinking' ? 54 : mood === 'replying' ? 42 : 34;
  const damping = mood === 'thinking' ? 11.2 : 10.4;

  const dx = target.x - state.x;
  const dy = target.y - state.y;

  const ax = dx * stiffness - state.vx * damping;
  const ay = dy * stiffness - state.vy * damping;

  const vx = state.vx + ax * dt;
  const vy = state.vy + ay * dt;

  const x = state.x + vx * dt;
  const y = state.y + vy * dt;

  // Bank angle into flight direction, softly clamped to ±18 deg
  const targetTilt = clamp(vx * 0.042, -18, 18);
  const tiltDeg = state.tiltDeg + (targetTilt - state.tiltDeg) * Math.min(1, dt * 10);

  return { x, y, vx, vy, tiltDeg };
}

export function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}
