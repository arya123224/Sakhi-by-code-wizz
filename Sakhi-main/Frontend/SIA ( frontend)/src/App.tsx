import { useCallback, useEffect, useState } from 'react';
import { PaletteId, SAKHI_PALETTES } from './animation/palettes';
import { IntroPhase } from './animation/timeline';
import { SakhiIntroCanvas, StageViewMode } from './components/SakhiIntroCanvas';

function getInitialQueryConfig(): { autostart: boolean } {
  if (typeof window === 'undefined') return { autostart: false };
  const params = new URLSearchParams(window.location.search);
  return {
    autostart: params.get('autostart') === '1',
  };
}

export default function App() {
  const initialQuery = getInitialQueryConfig();

  const [paletteId] = useState<PaletteId>('rose-pearl');
  const [viewMode] = useState<StageViewMode>(
    initialQuery.autostart ? 'splash' : 'phone',
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [loopMode] = useState<boolean>(!initialQuery.autostart);

  const [currentPhase, setCurrentPhase] = useState<IntroPhase>('seed');
  const [scrubTimeSec, setScrubTimeSec] = useState<number | null>(null);

  const pal = SAKHI_PALETTES[paletteId];

  // Respect prefers-reduced-motion on initial load
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      setIsPlaying(false);
      setScrubTimeSec(4.2);
      setCurrentPhase('live');
    }
  }, []);

  // Keyboard shortcut Space to pause/resume
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleTimelineTick = useCallback((_timeSec: number, phase: IntroPhase) => {
    setCurrentPhase(phase);
    setScrubTimeSec(null);
  }, []);

  return (
    <main
      className="relative w-full h-full overflow-hidden select-none"
      style={{ background: pal.bgGradientCss, color: pal.uiText }}
      data-phase={currentPhase}
      data-view={viewMode}
    >
      {/* Minimal Top-Left Brand Wordmark only */}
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

      {/* Full-Viewport 3D WebGL Stage */}
      <div className="w-full h-full">
        <SakhiIntroCanvas
          paletteId={paletteId}
          viewMode={viewMode}
          isPlaying={isPlaying}
          loopMode={loopMode}
          speed={1}
          scrubTimeSec={scrubTimeSec}
          replayToken={0}
          onTimelineTick={handleTimelineTick}
        />
      </div>
    </main>
  );
}
