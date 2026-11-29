import { useCallback, useEffect, useState } from 'react';
import { PaletteId, SAKHI_PALETTES } from '../animation/palettes';
import { IntroPhase } from '../animation/timeline';
import { SakhiIntroCanvas, StageViewMode } from '../components/canvas/SakhiIntroCanvas';

interface IntroAnimationProps {
  onComplete: () => void;
}

export function IntroAnimation({ onComplete }: IntroAnimationProps) {
  const [paletteId] = useState<PaletteId>('rose-pearl');
  const [viewMode] = useState<StageViewMode>('splash');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [currentPhase, setCurrentPhase] = useState<IntroPhase>('seed');
  const [scrubTimeSec, setScrubTimeSec] = useState<number | null>(null);

  const pal = SAKHI_PALETTES[paletteId];

  // Respect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      setIsPlaying(false);
      setScrubTimeSec(4.2);
      setCurrentPhase('live');
      // Skip directly to chatbot if motion is reduced
      setTimeout(() => onComplete(), 500);
    }
  }, [onComplete]);

  // Keyboard shortcut Space to pause/resume
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      }
      // Press Enter or Click to skip to chatbot
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        onComplete();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onComplete]);

  const handleTimelineTick = useCallback(
    (timeSec: number, phase: IntroPhase) => {
      setCurrentPhase(phase);
      setScrubTimeSec(null);

      // Auto-complete after the animation finishes (around 6-7 seconds)
      if (phase === 'live' && timeSec > 6.5) {
        setTimeout(() => onComplete(), 1500);
      }
    },
    [onComplete]
  );

  return (
    <main
      className="relative w-full h-full overflow-hidden select-none cursor-pointer"
      style={{ background: pal.bgGradientCss, color: pal.uiText }}
      data-phase={currentPhase}
      data-view={viewMode}
      onClick={onComplete}
    >
      {/* Brand Wordmark */}
      <header className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between px-6 py-4 pointer-events-none">
        <div className="pointer-events-auto flex flex-col">
          <span
            className="font-display text-2xl sm:text-3xl font-semibold tracking-tight leading-none whitespace-nowrap"
            style={{ color: pal.letterFaceHex }}
          >
            Sia
          </span>
        </div>
      </header>

      {/* Skip instruction */}
      <div className="fixed bottom-8 left-0 right-0 z-20 flex justify-center pointer-events-none">
        <p
          className="text-sm sm:text-base opacity-60 animate-pulse"
          style={{ color: pal.uiText }}
        >
          Click anywhere to continue...
        </p>
      </div>

      {/* Full-Viewport 3D WebGL Stage */}
      <div className="w-full h-full">
        <SakhiIntroCanvas
          paletteId={paletteId}
          viewMode={viewMode}
          isPlaying={isPlaying}
          loopMode={false}
          speed={1}
          scrubTimeSec={scrubTimeSec}
          replayToken={0}
          onTimelineTick={handleTimelineTick}
        />
      </div>
    </main>
  );
}
