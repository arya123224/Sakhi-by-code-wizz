export type IntroPhase = 'seed' | 'burst' | 'reveal' | 'live' | 'collapse';

export interface ChoreographyFrame {
  normalizedTime: number;
  elapsedSec: number;
  phase: IntroPhase;
  phaseProgress: number;
  /** Radiant central pearl seed scale (0..1+) */
  seedScale: number;
  /** Y offset of the seed/emblem during entry drop */
  seedDropY: number;
  /** Particle burst outward expansion (0..1) */
  burstSpread: number;
  /** Particle burst opacity (0..1) */
  burstOpacity: number;
  /** Particle swirl spin angle in radians */
  burstSpin: number;
  /** 3D Fairy character scale (0..1+) */
  emblemScale: number;
  /** 3D Fairy wing spread & poise factor (0 = tucked, 1 = graceful spread) */
  emblemBloom: number;
  /** 3D Fairy Y-axis spin in radians */
  emblemSpinY: number;
  /** 3D Fairy gentle tilt Z in radians */
  emblemTiltZ: number;
  /** Live butterfly wing flutter angle in radians */
  wingFlutter: number;
  /** Per-letter reveal progress [S, i, a] (0..1+) */
  letterProgress: [number, number, number];
  /** Floating diamond dot above 'i' progress (0..1+) */
  dotProgress: number;
  /** Orbiting pearl halo scale & opacity (0..1) */
  haloOpacity: number;
  /** Subtle tagline opacity on phone/splash screen (0..1) */
  taglineOpacity: number;
  /** Contact shadow scale (0..1) */
  shadowScale: number;
  /** Contact shadow opacity (0..1) */
  shadowOpacity: number;
  /** Reference-matched 3D phone rig rotation (x, y, z) in radians */
  phoneRotX: number;
  phoneRotY: number;
  phoneRotZ: number;
  /** Reference-matched camera zoom factor (0 = wide diagonal, 1 = close upright hero) */
  cameraZoom: number;
  /** Continuous subtle living breath value (-1..1) */
  breathWave: number;
}

export const INTRO_DURATION_SEC = 6.6;

export const PHASE_WINDOWS: Record<IntroPhase, { start: number; end: number; label: string }> = {
  seed: { start: 0.0, end: 0.75, label: 'Seed' },
  burst: { start: 0.75, end: 1.65, label: 'Sparkle' },
  reveal: { start: 1.65, end: 3.55, label: 'Sia Reveal' },
  live: { start: 3.55, end: 5.75, label: 'Living Glow' },
  collapse: { start: 5.75, end: 6.6, label: 'Loop Reset' },
};

export function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutBack(t: number, overshoot = 1.70158): number {
  const x = clamp01(t);
  if (x === 0) return 0;
  if (x === 1) return 1;
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + overshoot * Math.pow(x - 1, 2);
}

export function easeInBack(t: number, overshoot = 1.5): number {
  const x = clamp01(t);
  if (x === 0) return 0;
  if (x === 1) return 1;
  const c3 = overshoot + 1;
  return c3 * x * x * x - overshoot * x * x;
}

export function getPhaseAtTime(timeSec: number): { phase: IntroPhase; phaseProgress: number } {
  const t = ((timeSec % INTRO_DURATION_SEC) + INTRO_DURATION_SEC) % INTRO_DURATION_SEC;
  const phases: IntroPhase[] = ['seed', 'burst', 'reveal', 'live', 'collapse'];
  for (const phase of phases) {
    const win = PHASE_WINDOWS[phase];
    if (t >= win.start && (t < win.end || phase === 'collapse')) {
      const span = Math.max(0.0001, win.end - win.start);
      return {
        phase,
        phaseProgress: clamp01((t - win.start) / span),
      };
    }
  }
  return { phase: 'seed', phaseProgress: 0 };
}

/**
 * Computes deterministic 3D choreography parameters for any elapsed time.
 * When `loopMode` is false, time past `live` holds cleanly in the living breathing state
 * instead of collapsing back to seed.
 */
export function computeChoreographyFrame(
  rawTimeSec: number,
  loopMode = true,
  continuousClockSec = rawTimeSec,
): ChoreographyFrame {
  const safeClock = Math.max(0, continuousClockSec);
  const breathWave = Math.sin(safeClock * 2.2);

  let elapsedSec: number;
  if (loopMode) {
    elapsedSec = ((rawTimeSec % INTRO_DURATION_SEC) + INTRO_DURATION_SEC) % INTRO_DURATION_SEC;
  } else {
    elapsedSec = Math.min(Math.max(0, rawTimeSec), 4.6);
  }

  const { phase, phaseProgress } = getPhaseAtTime(elapsedSec);
  const normalizedTime = clamp01(elapsedSec / INTRO_DURATION_SEC);

  // 1. Seed pearl (0.0 -> 0.85) & re-formation in collapse (6.05 -> 6.6)
  let seedScale = 0;
  let seedDropY = 0;
  if (elapsedSec < 0.85) {
    const inT = clamp01(elapsedSec / 0.45);
    const outT = smoothstep(0.65, 0.88, elapsedSec);
    seedScale = easeOutBack(inT, 1.4) * (1 - outT) * (1 + 0.08 * Math.sin(elapsedSec * 14));
    seedDropY = (1 - easeOutCubic(inT)) * 0.45;
  } else if (loopMode && elapsedSec > 6.0) {
    const reT = smoothstep(6.0, 6.45, elapsedSec);
    seedScale = easeOutBack(reT, 1.3);
    seedDropY = 0;
  }

  // 2. Burst particles (0.68 -> 1.80) and secondary implode sparkle (5.75 -> 6.35)
  let burstSpread = 0;
  let burstOpacity = 0;
  let burstSpin = 0;
  if (elapsedSec >= 0.68 && elapsedSec <= 1.85) {
    const bT = clamp01((elapsedSec - 0.68) / 1.17);
    // Outward splash then graceful spiral draw-in
    burstSpread = Math.sin(bT * Math.PI);
    burstOpacity = smoothstep(0.0, 0.18, bT) * (1 - smoothstep(0.72, 1.0, bT));
    burstSpin = easeInOutCubic(bT) * Math.PI * 1.9;
  } else if (loopMode && elapsedSec >= 5.75 && elapsedSec <= 6.45) {
    const cT = clamp01((elapsedSec - 5.75) / 0.7);
    burstSpread = Math.sin(cT * Math.PI) * 0.65;
    burstOpacity = smoothstep(0.0, 0.25, cT) * (1 - smoothstep(0.75, 1.0, cT)) * 0.85;
    burstSpin = cT * Math.PI * 1.4;
  }

  // 3. Emblem scale, bloom, spin
  let emblemScale = 0;
  let emblemBloom = 0;
  let emblemSpinY = 0;
  let emblemTiltZ = 0;

  if (elapsedSec >= 1.42 && elapsedSec <= 5.75) {
    const appearT = clamp01((elapsedSec - 1.42) / 0.78);
    emblemScale = easeOutBack(appearT, 1.45);
    emblemBloom = easeOutCubic(clamp01((elapsedSec - 1.55) / 0.95));
    // Energetic 360-degree introductory flourish spin settling into gentle 3D sway
    const spinIntro = (1 - easeOutCubic(clamp01((elapsedSec - 1.42) / 1.35))) * Math.PI * 2.0;
    const liveSway = Math.sin(safeClock * 1.4) * 0.14;
    emblemSpinY = -spinIntro + liveSway;
    emblemTiltZ = Math.sin(safeClock * 1.1) * 0.045;
  } else if (loopMode && elapsedSec > 5.75) {
    const exitT = clamp01((elapsedSec - 5.75) / 0.48);
    emblemScale = Math.max(0, 1 - easeInBack(exitT, 1.2));
    emblemBloom = Math.max(0, 1 - exitT);
    emblemSpinY = easeInOutCubic(exitT) * Math.PI * 1.8;
    emblemTiltZ = exitT * 0.18;
  }

  // 4. Staggered 3D "Sia" letter reveal (1.92s .. 2.95s)
  const letterStarts = [1.92, 2.16, 2.40];
  const letterProgress = letterStarts.map((start) => {
    if (elapsedSec < start) return 0;
    if (!loopMode || elapsedSec <= 5.65) {
      return easeOutBack(clamp01((elapsedSec - start) / 0.62), 1.35);
    }
    const collapseT = clamp01((elapsedSec - 5.65) / 0.42);
    return Math.max(0, 1 - easeInBack(collapseT, 1.1));
  }) as [number, number, number];

  // Continuous gentle butterfly-fairy wing flutter
  const wingFlutter = Math.sin(safeClock * 8.2) * 0.34 + Math.sin(safeClock * 3.1) * 0.08;

  // Floating diamond dot on 'i' drops in right after 'i' stem
  let dotProgress = 0;
  if (elapsedSec >= 2.38 && (!loopMode || elapsedSec <= 5.65)) {
    dotProgress = easeOutBack(clamp01((elapsedSec - 2.38) / 0.52), 1.8);
  } else if (loopMode && elapsedSec > 5.65) {
    dotProgress = Math.max(0, 1 - easeInBack(clamp01((elapsedSec - 5.65) / 0.36), 1.2));
  }

  // 5. Orbiting pearl halo & tagline
  let haloOpacity = 0;
  let taglineOpacity = 0;
  if (elapsedSec >= 2.2 && (!loopMode || elapsedSec <= 5.65)) {
    haloOpacity = smoothstep(2.2, 2.95, elapsedSec);
    taglineOpacity = smoothstep(2.85, 3.55, elapsedSec);
  } else if (loopMode && elapsedSec > 5.65) {
    const fadeOut = 1 - smoothstep(5.65, 6.02, elapsedSec);
    haloOpacity = fadeOut;
    taglineOpacity = fadeOut;
  }

  // 6. Contact shadow grounding
  const activePresence = Math.max(seedScale * 0.45, emblemScale * 0.95);
  const shadowScale = clamp01(0.28 + activePresence * 0.72);
  const shadowOpacity = clamp01(activePresence * 0.42);

  // 7. Reference-video-inspired phone rig choreography:
  // Starts tilted diagonally (-26deg Z, -18deg Y) and smoothly sweeps toward front-facing hero zoom
  let phoneRotX: number;
  let phoneRotY: number;
  let phoneRotZ: number;
  let cameraZoom: number;

  if (loopMode) {
    // Matches the reference video's smooth arc across the cycle while returning seamlessly
    const sweep = Math.sin(normalizedTime * Math.PI); // 0 -> 1 -> 0
    phoneRotX = -0.14 + sweep * 0.08;
    phoneRotY = -0.34 + sweep * 0.44;
    phoneRotZ = 0.24 - sweep * 0.24;
    cameraZoom = easeInOutCubic(sweep);
  } else {
    // Smoothly settles into upright hero framing
    const settle = easeInOutCubic(clamp01(elapsedSec / 2.6));
    phoneRotX = -0.12 + settle * 0.08;
    phoneRotY = -0.32 + settle * 0.32 + Math.sin(safeClock * 0.7) * 0.03;
    phoneRotZ = 0.22 - settle * 0.22;
    cameraZoom = settle;
  }

  return {
    normalizedTime,
    elapsedSec,
    phase,
    phaseProgress,
    seedScale,
    seedDropY,
    burstSpread,
    burstOpacity,
    burstSpin,
    emblemScale,
    emblemBloom,
    emblemSpinY,
    emblemTiltZ,
    wingFlutter,
    letterProgress,
    dotProgress,
    haloOpacity,
    taglineOpacity,
    shadowScale,
    shadowOpacity,
    phoneRotX,
    phoneRotY,
    phoneRotZ,
    cameraZoom,
    breathWave,
  };
}
