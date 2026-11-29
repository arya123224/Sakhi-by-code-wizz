import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import type { FairyMood, SkyTheme, StardustPreset } from '../../types/chat';

export interface LiveFairyMotion {
  x: number;
  y: number;
  vx: number;
  vy: number;
  mood: FairyMood;
}

interface Star {
  x: number;
  y: number;
  radius: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
  warm: boolean;
}

interface NightCloudPuff {
  x: number;
  y: number;
  rx: number;
  ry: number;
  speed: number;
  alpha: number;
  tint: string;
}

interface DayLittleCloud {
  x: number;
  y: number;
  scale: number;
  speed: number;
  alpha: number;
  variant: 0 | 1 | 2;
}

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  twinklePhase: number;
}

interface StarrySkyCanvasProps {
  fairyMotionRef: RefObject<LiveFairyMotion>;
  stardust: StardustPreset;
  showClouds: boolean;
  theme: SkyTheme;
}

function createSeededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Draws a crisp, minimal 4K sculpted little evening cloud with a sunlit
 * pearl-white top edge, soft blossom-cream body, and subtle mauve underside.
 */
function drawLittleEveningCloud(
  ctx: CanvasRenderingContext2D,
  cloud: DayLittleCloud
) {
  ctx.save();
  ctx.translate(cloud.x, cloud.y);
  ctx.scale(cloud.scale, cloud.scale);
  ctx.globalAlpha = cloud.alpha;

  const puffs =
    cloud.variant === 0
      ? [
          { x: -34, y: 6, rx: 28, ry: 13 },
          { x: -10, y: -4, rx: 32, ry: 17 },
          { x: 18, y: 0, rx: 29, ry: 15 },
          { x: 40, y: 7, rx: 22, ry: 11 },
        ]
      : cloud.variant === 1
        ? [
            { x: -28, y: 5, rx: 24, ry: 11 },
            { x: 0, y: -3, rx: 30, ry: 15 },
            { x: 26, y: 5, rx: 24, ry: 11 },
          ]
        : [
            { x: -20, y: 4, rx: 22, ry: 10 },
            { x: 6, y: -2, rx: 25, ry: 12 },
            { x: 26, y: 5, rx: 18, ry: 9 },
          ];

  // Subtle dusky-rose underside shadow for crisp volumetric 4K depth
  const shadowGrad = ctx.createLinearGradient(0, -14, 0, 22);
  shadowGrad.addColorStop(0, 'rgba(255, 248, 250, 0)');
  shadowGrad.addColorStop(0.6, 'rgba(222, 178, 198, 0.22)');
  shadowGrad.addColorStop(1, 'rgba(202, 152, 176, 0.34)');

  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  for (const p of puffs) {
    ctx.moveTo(p.x + p.rx, p.y + 4);
    ctx.ellipse(p.x, p.y + 4, p.rx * 1.02, p.ry * 0.92, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  // Main velvety evening pearl-blush cloud body
  const bodyGrad = ctx.createLinearGradient(0, -20, 0, 18);
  bodyGrad.addColorStop(0, 'rgba(255, 253, 252, 0.96)');
  bodyGrad.addColorStop(0.58, 'rgba(255, 245, 247, 0.88)');
  bodyGrad.addColorStop(1, 'rgba(246, 218, 228, 0.72)');

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  for (const p of puffs) {
    ctx.moveTo(p.x + p.rx, p.y);
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  // Soft sunlit champagne rim along the crown
  const rimGrad = ctx.createLinearGradient(0, -20, 0, -2);
  rimGrad.addColorStop(0, 'rgba(255, 252, 242, 0.95)');
  rimGrad.addColorStop(1, 'rgba(255, 252, 242, 0)');

  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  for (const p of puffs) {
    ctx.moveTo(p.x + p.rx * 0.78, p.y - 2);
    ctx.ellipse(p.x, p.y - 2, p.rx * 0.78, p.ry * 0.65, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  ctx.restore();
}

export function StarrySkyCanvas({
  fairyMotionRef,
  stardust,
  showClouds,
  theme,
}: StarrySkyCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef({ stardust, showClouds, theme });
  configRef.current = { stardust, showClouds, theme };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rand = createSeededRandom(43716);

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const stars: Star[] = [];
    const nightClouds: NightCloudPuff[] = [];
    const dayClouds: DayLittleCloud[] = [];
    const dust: DustParticle[] = [];

    const buildScene = () => {
      stars.length = 0;
      const area = width * height;
      const starCount = Math.max(95, Math.min(230, Math.round(area / 6200)));

      for (let i = 0; i < starCount; i++) {
        const tier = rand();
        stars.push({
          x: rand() * width,
          y: rand() * height,
          radius: tier > 0.9 ? 1.55 : tier > 0.55 ? 1.05 : 0.65,
          baseAlpha: 0.18 + rand() * 0.65,
          twinkleSpeed: 0.45 + rand() * 1.45,
          phase: rand() * Math.PI * 2,
          warm: rand() > 0.68,
        });
      }

      // Nocturnal wispy twilight cloud pairs
      nightClouds.length = 0;
      const cloudClusters = [
        { cx: 0.14, cy: 0.14, speed: 2.8, tint: '164, 174, 204', alpha: 0.085, scale: 1.0 },
        { cx: 0.80, cy: 0.10, speed: 2.2, tint: '158, 168, 198', alpha: 0.09, scale: 1.1 },
        { cx: 0.90, cy: 0.72, speed: 2.0, tint: '148, 158, 192', alpha: 0.08, scale: 1.0 },
        { cx: 0.12, cy: 0.84, speed: 2.5, tint: '152, 162, 194', alpha: 0.075, scale: 0.95 },
      ];
      const lobeOffsets = [
        { ox: -36, oy: 4, rx: 96, ry: 28, a: 0.78 },
        { ox: 28, oy: -6, rx: 112, ry: 32, a: 1.0 },
      ];
      for (const cluster of cloudClusters) {
        const s = cluster.scale * (width < 640 ? 0.65 : 1);
        for (const lobe of lobeOffsets) {
          nightClouds.push({
            x: cluster.cx * width + lobe.ox * s,
            y: cluster.cy * height + lobe.oy * s,
            rx: lobe.rx * s,
            ry: lobe.ry * s,
            speed: cluster.speed,
            alpha: cluster.alpha * lobe.a,
            tint: cluster.tint,
          });
        }
      }

      // Minimal 4K light-pink evening little clouds spaced serenely across the horizon & corners
      dayClouds.length = 0;
      const isCompact = width < 640;
      const cloudScale = isCompact ? 0.72 : 1;
      const littleCloudSeeds: Array<{
        x: number;
        y: number;
        scale: number;
        speed: number;
        alpha: number;
        variant: 0 | 1 | 2;
      }> = [
        { x: 0.12, y: 0.17, scale: 1.12, speed: 4.2, alpha: 0.88, variant: 0 },
        { x: 0.82, y: 0.14, scale: 0.96, speed: 3.4, alpha: 0.82, variant: 1 },
        { x: 0.44, y: 0.24, scale: 0.66, speed: 2.5, alpha: 0.52, variant: 2 },
        { x: 0.90, y: 0.48, scale: 0.84, speed: 3.0, alpha: 0.72, variant: 1 },
        { x: 0.09, y: 0.66, scale: 0.92, speed: 3.6, alpha: 0.76, variant: 0 },
        { x: 0.74, y: 0.79, scale: 1.08, speed: 3.1, alpha: 0.80, variant: 0 },
        { x: 0.26, y: 0.86, scale: 0.74, speed: 2.7, alpha: 0.62, variant: 2 },
      ];

      for (const c of littleCloudSeeds) {
        dayClouds.push({
          x: c.x * width,
          y: c.y * height,
          scale: c.scale * cloudScale,
          speed: c.speed,
          alpha: c.alpha,
          variant: c.variant,
        });
      }
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildScene();
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();
    let dustAccumulator = 0;

    const spawnDust = (motion: LiveFairyMotion, speed: number) => {
      const spread = speed > 60 ? 10 : 15;
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * spread;
      dust.push({
        x: motion.x + Math.cos(angle) * dist - motion.vx * 0.016,
        y: motion.y + 4 + Math.sin(angle) * dist * 0.72,
        vx: -motion.vx * 0.075 + (Math.random() - 0.5) * 16,
        vy: 8 + Math.random() * 15 - motion.vy * 0.025,
        radius: 0.55 + Math.random() * 0.95,
        alpha: 0.52 + Math.random() * 0.42,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.85,
        twinklePhase: Math.random() * Math.PI * 2,
      });
      if (dust.length > 150) {
        dust.splice(0, dust.length - 150);
      }
    };

    const drawFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const t = now / 1000;
      const currentTheme = configRef.current.theme;
      const isDay = currentTheme === 'day';

      if (isDay) {
        // 1. Minimal 4K light-pink evening sky gradient
        const dayGrad = ctx.createLinearGradient(0, 0, 0, height);
        dayGrad.addColorStop(0, '#E8D3E4');
        dayGrad.addColorStop(0.32, '#F5DDE7');
        dayGrad.addColorStop(0.68, '#FDE9EA');
        dayGrad.addColorStop(1, '#FFF3EA');
        ctx.fillStyle = dayGrad;
        ctx.fillRect(0, 0, width, height);

        // Soft warm evening horizon glow bloom for photographic depth
        const sunBloom = ctx.createRadialGradient(
          width * 0.78,
          height * 0.76,
          width * 0.04,
          width * 0.78,
          height * 0.76,
          Math.max(width, height) * 0.62
        );
        sunBloom.addColorStop(0, 'rgba(255, 232, 212, 0.62)');
        sunBloom.addColorStop(0.45, 'rgba(255, 220, 224, 0.24)');
        sunBloom.addColorStop(1, 'rgba(255, 220, 224, 0)');
        ctx.fillStyle = sunBloom;
        ctx.fillRect(0, 0, width, height);

        // Subtle first-evening pinprick stars in the upper rose-lavender zenith
        for (const star of stars) {
          if (star.y > height * 0.42 || star.radius < 1.0) continue;
          const fadeY = 1 - star.y / (height * 0.42);
          const twinkle = prefersReducedMotion
            ? 1
            : 0.65 + 0.35 * Math.sin(t * star.twinkleSpeed + star.phase);
          const alpha = star.baseAlpha * fadeY * 0.42 * twinkle;
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(star.x, star.y, star.radius * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }

        // 2. Sculpted minimal little evening clouds drifting gently
        if (configRef.current.showClouds) {
          for (const cloud of dayClouds) {
            if (!prefersReducedMotion) {
              cloud.x += cloud.speed * dt;
              if (cloud.x > width + 110 * cloud.scale) {
                cloud.x = -110 * cloud.scale;
              }
            }
            drawLittleEveningCloud(ctx, cloud);
          }
        }
      } else {
        // 1. Deep nocturnal sky gradient inspired by the starry midnight reference
        const skyGrad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.32,
          width * 0.05,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.85
        );
        skyGrad.addColorStop(0, '#13162A');
        skyGrad.addColorStop(0.52, '#0C0E1B');
        skyGrad.addColorStop(1, '#06070F');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, height);

        // 2. Subtle drifting wispy nocturnal clouds
        if (configRef.current.showClouds) {
          for (const cloud of nightClouds) {
            if (!prefersReducedMotion) {
              cloud.x += cloud.speed * dt;
              if (cloud.x - cloud.rx > width + 80) {
                cloud.x = -cloud.rx - 80;
              }
            }
            ctx.save();
            ctx.translate(cloud.x, cloud.y);
            ctx.scale(1, cloud.ry / cloud.rx);
            const g = ctx.createRadialGradient(0, 0, 4, 0, 0, cloud.rx);
            g.addColorStop(0, `rgba(${cloud.tint}, ${cloud.alpha})`);
            g.addColorStop(0.5, `rgba(${cloud.tint}, ${cloud.alpha * 0.42})`);
            g.addColorStop(1, `rgba(${cloud.tint}, 0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 0, cloud.rx, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        // 3. Softly twinkling night stars
        for (const star of stars) {
          const twinkle = prefersReducedMotion
            ? 1
            : 0.62 + 0.38 * Math.sin(t * star.twinkleSpeed + star.phase);
          const alpha = star.baseAlpha * twinkle;
          ctx.fillStyle = star.warm
            ? `rgba(255, 244, 206, ${alpha.toFixed(3)})`
            : `rgba(226, 234, 255, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 4. Subtle ambient fairy proximity glow cast onto the sky behind her
      const motion = fairyMotionRef.current;
      if (motion) {
        const glowRadius = motion.mood === 'thinking' ? 92 : motion.mood === 'replying' ? 84 : 70;
        const fairyGlow = ctx.createRadialGradient(
          motion.x,
          motion.y,
          2,
          motion.x,
          motion.y,
          glowRadius
        );
        if (isDay) {
          fairyGlow.addColorStop(0, 'rgba(255, 212, 132, 0.34)');
          fairyGlow.addColorStop(0.45, 'rgba(235, 165, 92, 0.12)');
          fairyGlow.addColorStop(1, 'rgba(235, 165, 92, 0)');
        } else {
          fairyGlow.addColorStop(0, 'rgba(255, 232, 130, 0.21)');
          fairyGlow.addColorStop(0.42, 'rgba(245, 194, 72, 0.07)');
          fairyGlow.addColorStop(1, 'rgba(245, 194, 72, 0)');
        }
        ctx.fillStyle = fairyGlow;
        ctx.beginPath();
        ctx.arc(motion.x, motion.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        // 5. Fine pinpoint pixie stardust trail
        if (!prefersReducedMotion) {
          const speed = Math.hypot(motion.vx, motion.vy);
          const densityMultiplier = configRef.current.stardust === 'balanced' ? 1 : 0.45;
          const baseRate =
            motion.mood === 'thinking' ? 22 : motion.mood === 'replying' ? 14 : 8;
          const emitPerSec = (baseRate + Math.min(speed * 0.13, 38)) * densityMultiplier;

          dustAccumulator += emitPerSec * dt;
          while (dustAccumulator >= 1) {
            spawnDust(motion, speed);
            dustAccumulator -= 1;
          }
        }
      }

      // Render fine pinpoint stardust particles adapted for Day or Night sky contrast
      for (let i = dust.length - 1; i >= 0; i--) {
        const p = dust[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          dust.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;

        const progress = p.life / p.maxLife;
        const fade = Math.sin((1 - progress) * Math.PI * 0.5);
        const sparkle = 0.6 + 0.4 * Math.sin(t * 14 + p.twinklePhase);
        const alpha = p.alpha * fade * sparkle;

        if (isDay) {
          // Sunlit warm amber-rose sparkle core visible over pale pink sky
          ctx.fillStyle = `rgba(218, 134, 52, ${(alpha * 0.42).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 1.9, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(255, 248, 228, ${(alpha * 0.95).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 0.72, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(255, 224, 114, ${(alpha * 0.34).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 1.85, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(255, 252, 232, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [fairyMotionRef]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="starry-sky-canvas"
      data-sky-theme={theme}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
