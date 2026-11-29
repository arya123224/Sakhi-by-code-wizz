import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

interface SakhiWordmarkRevealProps {
  instant?: boolean;
  replayKey?: number;
  size?: 'hero' | 'compact';
}

const TOKENS = [
  { char: 'S', isDot: false, delay: 0.24 },
  { char: '.', isDot: true, delay: 0.36 },
  { char: 'A', isDot: false, delay: 0.44 },
  { char: '.', isDot: true, delay: 0.56 },
  { char: 'K', isDot: false, delay: 0.64 },
  { char: '.', isDot: true, delay: 0.76 },
  { char: 'H', isDot: false, delay: 0.84 },
  { char: '.', isDot: true, delay: 0.96 },
  { char: 'I', isDot: false, delay: 1.04 },
] as const;

export function SakhiWordmarkReveal({
  instant = false,
  replayKey = 0,
  size = 'hero',
}: SakhiWordmarkRevealProps) {
  const prefersReducedMotion = useReducedMotion();
  const skipAnimation = instant || Boolean(prefersReducedMotion);
  const [sweepActive, setSweepActive] = useState(skipAnimation);

  useEffect(() => {
    if (skipAnimation) {
      setSweepActive(true);
      return;
    }
    setSweepActive(false);
    const timer = window.setTimeout(() => {
      setSweepActive(true);
    }, 1250);
    return () => window.clearTimeout(timer);
  }, [replayKey, skipAnimation]);

  const textSizeClass =
    size === 'hero'
      ? 'text-[clamp(2.75rem,5.2vw,4.5rem)] tracking-[0.18em]'
      : 'text-[2.25rem] sm:text-[2.75rem] tracking-[0.16em]';

  return (
    <div
      className="relative inline-flex flex-col items-start"
      data-testid="sakhi-wordmark-reveal"
      data-settled={sweepActive ? 'true' : 'false'}
    >
      {/* Initial Soft Reflective Light Beam Across Empty Stage */}
      {!skipAnimation && (
        <div
          key={`beam-${replayKey}`}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-y-4 -inset-x-6 overflow-hidden"
        >
          <div
            className="sakhi-beam-sweep h-full w-24"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.72) 45%, rgba(242,213,223,0.45) 60%, transparent 100%)',
            }}
          />
        </div>
      )}

      <h1
        aria-label="S.A.K.H.I"
        className={`relative font-display font-semibold leading-none select-none flex items-baseline ${textSizeClass}`}
        style={{
          textShadow: '0 8px 24px rgba(143, 56, 88, 0.18)',
        }}
      >
        {TOKENS.map((token, idx) => {
          if (skipAnimation) {
            return (
              <span
                key={`static-${idx}`}
                className={`inline-block sakhi-platinum-text ${
                  token.isDot ? 'mx-[0.04em] text-[#9e4263]' : ''
                }`}
                style={
                  token.isDot
                    ? {
                        color: '#9e4263',
                        WebkitTextFillColor: '#9e4263',
                        background: 'none',
                      }
                    : undefined
                }
              >
                {token.char}
              </span>
            );
          }

          return (
            <motion.span
              key={`${replayKey}-${idx}`}
              initial={{
                opacity: 0,
                y: token.isDot ? 6 : 16,
                scale: token.isDot ? 0.6 : 0.9,
                filter: 'blur(8px)',
              }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                filter: 'blur(0px)',
              }}
              transition={{
                duration: token.isDot ? 0.35 : 0.62,
                delay: token.delay,
                ease: [0.16, 1, 0.3, 1],
              }}
              className={`inline-block ${
                token.isDot
                  ? 'mx-[0.04em] text-[#9e4263]'
                  : `sakhi-platinum-text ${sweepActive ? 'sakhi-platinum-text-sweep' : ''}`
              }`}
            >
              {token.char}
            </motion.span>
          );
        })}
      </h1>
    </div>
  );
}
